import { AUDIT_BUDGET } from "@/lib/audit/config";
import { PlaywrightAuditFetcher, type AuditFetcher } from "@/lib/audit/fetcher";
import { extractSignals } from "@/lib/audit/html";
import { fetchText, isBlockedByRobots, parseRobotsPolicy } from "@/lib/audit/robots";
import { aggregateScanFindings, evaluatePage, summarizeScan } from "@/lib/audit/scoring";
import { createPendingPage, type InMemoryAuditStore } from "@/lib/audit/store";
import type {
  CrawlStats,
  FindingRecord,
  PageResult,
  RenderedPage,
  ScanRecord,
  SiteResources
} from "@/lib/audit/types";
import { isSameHost, normalizeUrl, shouldVisitUrl } from "@/lib/audit/url";

interface CrawlQueueItem {
  url: string;
  depth: number;
}

async function loadSiteResources(rootUrl: string): Promise<SiteResources> {
  const root = new URL(rootUrl);
  const robotsTxtUrl = `${root.origin}/robots.txt`;
  const llmsTxtUrl = `${root.origin}/llms.txt`;
  const sitemapUrl = `${root.origin}/sitemap.xml`;

  const [robotsContent, llmsContent, sitemapContent] = await Promise.all([
    fetchText(robotsTxtUrl),
    fetchText(llmsTxtUrl),
    fetchText(sitemapUrl)
  ]);

  return {
    robotsTxtUrl,
    llmsTxtUrl,
    sitemapUrl,
    robotsPolicy: parseRobotsPolicy(robotsContent),
    llmsTxtPresent: Boolean(llmsContent),
    sitemapPresent: Boolean(sitemapContent)
  };
}

function estimateRemaining(stats: CrawlStats): number {
  if (stats.pagesScanned === 0) {
    return AUDIT_BUDGET.totalTimeoutMs;
  }

  const averagePerPage = stats.elapsedMs / stats.pagesScanned;
  return Math.max(0, Math.round(stats.queueSize * averagePerPage));
}

function updateStats(scan: ScanRecord, patch: Partial<CrawlStats>): CrawlStats {
  const next = {
    ...scan.crawlStats,
    ...patch
  };
  next.estimatedRemainingMs = estimateRemaining(next);
  return next;
}

function pageFromRendered(scanId: string, rendered: RenderedPage, url: string, depth: number): PageResult {
  const page = createPendingPage(scanId, url, depth);
  const signals = extractSignals(rendered.renderedHtml, rendered.finalUrl);
  return {
    ...page,
    url: normalizeUrl(url),
    fetchStatus: rendered.statusCode && rendered.statusCode < 400 ? "ok" : "failed",
    statusCode: rendered.statusCode,
    redirectedTo: rendered.finalUrl !== url ? rendered.finalUrl : null,
    renderedTitle: signals.title,
    extractedSignals: signals,
    discoveredLinks: rendered.links
  };
}

export async function runAuditScan(
  store: InMemoryAuditStore,
  scanId: string,
  fetcher: AuditFetcher = new PlaywrightAuditFetcher()
): Promise<void> {
  const payload = store.getScanPayload(scanId);
  if (!payload) {
    throw new Error(`Scan not found: ${scanId}`);
  }

  const startedAt = new Date().toISOString();
  const rootUrl = normalizeUrl(payload.scan.rootUrl);
  const siteResources = await loadSiteResources(rootUrl);
  const queue: CrawlQueueItem[] = [{ url: rootUrl, depth: 0 }];
  const visited = new Set<string>();
  const pageFindings: FindingRecord[] = [];
  const pageEvaluations: Array<{ pageScore: number; categoryScores: PageResult["categoryScores"] }> = [];
  const startTime = Date.now();

  store.updateScan(scanId, {
    status: "running",
    startedAt,
    crawlStats: updateStats(payload.scan, {
      pagesDiscovered: 1,
      queueSize: 1,
      elapsedMs: 0
    })
  });

  while (queue.length > 0 && visited.size < AUDIT_BUDGET.maxPages) {
    if (Date.now() - startTime > AUDIT_BUDGET.totalTimeoutMs) {
      break;
    }

    const currentScan = store.getScanPayload(scanId)?.scan;
    if (!currentScan) {
      break;
    }

    const current = queue.shift();
    if (!current) {
      break;
    }

    const normalized = normalizeUrl(current.url);
    if (visited.has(normalized)) {
      continue;
    }
    visited.add(normalized);

    if (isBlockedByRobots(normalized, siteResources.robotsPolicy)) {
      const blockedPage = createPendingPage(scanId, normalized, current.depth);
      blockedPage.fetchStatus = "blocked";
      store.addPageResult(scanId, blockedPage);
      pageFindings.push({
        id: `${blockedPage.id}:robots`,
        scanId,
        pageResultId: blockedPage.id,
        category: "crawlability",
        severity: "high",
        message: "AI access is blocked: robots.txt disallows this page.",
        fixGuide: "Review robots.txt rules if the page should be available for AI-driven discovery.",
        impact: 0.98,
        confidence: 0.95,
        whyItMatters: "Blocked pages are unlikely to be crawled, embedded, or cited.",
        howToFix: "Loosen the disallow rule for public pages that should be discoverable.",
        affectedPages: [normalized]
      });

      store.updateScan(scanId, {
        crawlStats: updateStats(currentScan, {
          pagesBlocked: currentScan.crawlStats.pagesBlocked + 1,
          queueSize: queue.length,
          elapsedMs: Date.now() - startTime
        })
      });
      continue;
    }

    try {
      const rendered = await fetcher.fetchRenderedPage(normalized, AUDIT_BUDGET.perPageTimeoutMs);
      const page = pageFromRendered(scanId, rendered, normalized, current.depth);
      const evaluation = evaluatePage(page, siteResources);
      page.pageScore = evaluation.pageScore;
      page.categoryScores = evaluation.categoryScores;

      for (const finding of evaluation.findings) {
        finding.scanId = scanId;
      }

      pageFindings.push(...evaluation.findings);
      pageEvaluations.push({
        pageScore: evaluation.pageScore,
        categoryScores: evaluation.categoryScores
      });
      store.addPageResult(scanId, page);

      for (const link of page.discoveredLinks) {
        const candidate = normalizeUrl(link);
        if (
          shouldVisitUrl(rootUrl, candidate, current.depth + 1) &&
          isSameHost(rootUrl, candidate) &&
          !visited.has(candidate) &&
          !queue.some((item) => normalizeUrl(item.url) === candidate)
        ) {
          queue.push({
            url: candidate,
            depth: current.depth + 1
          });
        }
      }

      const latestScan = store.getScanPayload(scanId)?.scan;
      if (latestScan) {
        store.updateScan(scanId, {
          crawlStats: updateStats(latestScan, {
            pagesDiscovered: visited.size + queue.length,
            pagesScanned: latestScan.crawlStats.pagesScanned + 1,
            queueSize: queue.length,
            elapsedMs: Date.now() - startTime
          })
        });
      }
    } catch (error) {
      const failedPage = createPendingPage(scanId, normalized, current.depth);
      failedPage.fetchStatus = "failed";
      store.addPageResult(scanId, failedPage);

      const latestScan = store.getScanPayload(scanId)?.scan;
      if (latestScan) {
        store.updateScan(scanId, {
          crawlStats: updateStats(latestScan, {
            pagesFailed: latestScan.crawlStats.pagesFailed + 1,
            queueSize: queue.length,
            elapsedMs: Date.now() - startTime
          }),
          errorMessage: error instanceof Error ? error.message : "Page fetch failed."
        });
      }
    }
  }

  const summary = summarizeScan(pageEvaluations);
  const findings = aggregateScanFindings(scanId, pageFindings);
  store.setFindings(scanId, findings);

  const currentScan = store.getScanPayload(scanId)?.scan;
  if (!currentScan) {
    return;
  }

  store.updateScan(scanId, {
    status: "completed",
    finishedAt: new Date().toISOString(),
    overallScore: summary.overallScore,
    categoryScores: summary.categoryScores,
    crawlStats: updateStats(currentScan, {
      elapsedMs: Date.now() - startTime,
      queueSize: 0
    })
  });
}
