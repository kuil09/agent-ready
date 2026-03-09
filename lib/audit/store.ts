import { HISTORY_LIMIT } from "@/lib/audit/config";
import { emptyCategoryScores } from "@/lib/audit/scoring";
import type {
  FindingRecord,
  PageResult,
  ScanPayload,
  ScanRecord,
  SiteRecord
} from "@/lib/audit/types";

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export class InMemoryAuditStore {
  private sites = new Map<string, SiteRecord>();
  private scans = new Map<string, ScanRecord>();
  private pages = new Map<string, PageResult[]>();
  private findings = new Map<string, FindingRecord[]>();

  upsertSite(rootUrl: string, normalizedHost: string): SiteRecord {
    const current = this.sites.get(normalizedHost);
    if (current) {
      return current;
    }

    const record: SiteRecord = {
      id: id("site"),
      normalizedHost,
      rootUrl,
      createdAt: new Date().toISOString()
    };
    this.sites.set(normalizedHost, record);
    return record;
  }

  createScan(site: SiteRecord): ScanRecord {
    const scan: ScanRecord = {
      id: id("scan"),
      siteId: site.id,
      normalizedHost: site.normalizedHost,
      rootUrl: site.rootUrl,
      status: "queued",
      startedAt: null,
      finishedAt: null,
      overallScore: null,
      categoryScores: null,
      crawlStats: {
        pagesDiscovered: 0,
        pagesScanned: 0,
        pagesBlocked: 0,
        pagesFailed: 0,
        queueSize: 0,
        elapsedMs: 0,
        estimatedRemainingMs: 0
      },
      errorMessage: null
    };
    this.scans.set(scan.id, scan);
    this.pages.set(scan.id, []);
    this.findings.set(scan.id, []);
    return scan;
  }

  updateScan(scanId: string, patch: Partial<ScanRecord>): ScanRecord {
    const current = this.requireScan(scanId);
    const next = {
      ...current,
      ...patch,
      crawlStats: {
        ...current.crawlStats,
        ...(patch.crawlStats ?? {})
      }
    };
    this.scans.set(scanId, next);
    return next;
  }

  addPageResult(scanId: string, page: PageResult): void {
    const current = this.pages.get(scanId) ?? [];
    current.push(page);
    this.pages.set(scanId, current);
  }

  setFindings(scanId: string, findings: FindingRecord[]): void {
    this.findings.set(scanId, findings);
  }

  getScanPayload(scanId: string): ScanPayload | null {
    const scan = this.scans.get(scanId);
    if (!scan) {
      return null;
    }

    return {
      scan,
      pages: this.pages.get(scanId) ?? [],
      findings: this.findings.get(scanId) ?? [],
      history: this.getHistory(scan.normalizedHost)
    };
  }

  getHistory(normalizedHost: string): Array<Pick<ScanRecord, "id" | "status" | "overallScore" | "finishedAt">> {
    return [...this.scans.values()]
      .filter((scan) => scan.normalizedHost === normalizedHost)
      .sort((left, right) => (right.finishedAt ?? "").localeCompare(left.finishedAt ?? ""))
      .slice(0, HISTORY_LIMIT)
      .map((scan) => ({
        id: scan.id,
        status: scan.status,
        overallScore: scan.overallScore,
        finishedAt: scan.finishedAt
      }));
  }

  private requireScan(scanId: string): ScanRecord {
    const scan = this.scans.get(scanId);
    if (!scan) {
      throw new Error(`Unknown scan: ${scanId}`);
    }
    return scan;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __auditStore: InMemoryAuditStore | undefined;
}

export function getAuditStore(): InMemoryAuditStore {
  if (!globalThis.__auditStore) {
    globalThis.__auditStore = new InMemoryAuditStore();
  }
  return globalThis.__auditStore;
}

export function createPendingPage(scanId: string, url: string, depth: number): PageResult {
  return {
    id: `${scanId}_${Math.random().toString(36).slice(2, 9)}`,
    scanId,
    url,
    depth,
    fetchStatus: "failed",
    statusCode: null,
    redirectedTo: null,
    renderedTitle: "",
    extractedSignals: {
      title: "",
      metaDescription: "",
      lang: "",
      canonical: "",
      metaRobots: "",
      noindex: false,
      headings: [],
      landmarks: [],
      jsonLdCount: 0,
      imageCount: 0,
      imageAltCount: 0,
      paragraphCount: 0,
      listCount: 0,
      tableCount: 0,
      faqLike: false,
      summaryLike: false,
      authorSignals: [],
      dateSignals: [],
      aboutLink: false,
      contactLink: false,
      citationsCount: 0,
      anchorableSections: 0,
      quoteFriendlyBlocks: 0,
      bodyText: "",
      bodyWordCount: 0,
      uniqueWordRatio: 0,
      topicSentence: "",
      headingHierarchyOk: false,
      stableUrl: true,
      jsOnlyShell: false,
      soft404: false
    },
    pageScore: 0,
    categoryScores: emptyCategoryScores(),
    discoveredLinks: []
  };
}
