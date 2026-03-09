import type { ScanPayload } from "@/lib/audit/types";

export const SAMPLE_SCAN_ID = "sample";

export function createSamplePayload(): ScanPayload {
  return {
    scan: {
      id: SAMPLE_SCAN_ID,
      siteId: "site_sample",
      normalizedHost: "docs.example.com",
      rootUrl: "https://docs.example.com",
      status: "completed",
      startedAt: "2026-03-09T09:00:00.000Z",
      finishedAt: "2026-03-09T09:02:30.000Z",
      overallScore: 78,
      categoryScores: {
        crawlability: 24,
        semantics: 17,
        clarity: 18,
        trust: 11,
        citation: 8
      },
      crawlStats: {
        pagesDiscovered: 12,
        pagesScanned: 12,
        pagesBlocked: 0,
        pagesFailed: 0,
        queueSize: 0,
        elapsedMs: 150000,
        estimatedRemainingMs: 0
      },
      errorMessage: null
    },
    pages: [
      {
        id: "page_sample_home",
        scanId: SAMPLE_SCAN_ID,
        url: "https://docs.example.com",
        depth: 0,
        fetchStatus: "ok",
        statusCode: 200,
        redirectedTo: null,
        renderedTitle: "Product Docs",
        extractedSignals: {
          title: "Product Docs",
          metaDescription: "API and integration documentation.",
          lang: "en",
          canonical: "https://docs.example.com",
          metaRobots: "index,follow",
          noindex: false,
          headings: [
            { level: 1, text: "Product Docs", id: "product-docs" },
            { level: 2, text: "Getting Started", id: "getting-started" }
          ],
          landmarks: ["main", "nav", "footer"],
          jsonLdCount: 0,
          imageCount: 1,
          imageAltCount: 1,
          paragraphCount: 9,
          listCount: 2,
          tableCount: 1,
          faqLike: false,
          summaryLike: true,
          authorSignals: ["Example Inc."],
          dateSignals: ["2026-03-01"],
          aboutLink: true,
          contactLink: true,
          citationsCount: 3,
          anchorableSections: 2,
          quoteFriendlyBlocks: 9,
          bodyText: "",
          bodyWordCount: 810,
          uniqueWordRatio: 0.42,
          topicSentence: "Product Docs explains how to integrate the API.",
          headingHierarchyOk: true,
          stableUrl: true,
          jsOnlyShell: false,
          soft404: false
        },
        pageScore: 84,
        categoryScores: {
          crawlability: 26,
          semantics: 16,
          clarity: 21,
          trust: 13,
          citation: 8
        },
        discoveredLinks: []
      }
    ],
    findings: [
      {
        id: "finding_sample_1",
        scanId: SAMPLE_SCAN_ID,
        pageResultId: "page_sample_home",
        category: "semantics",
        severity: "medium",
        message: "Structured data is missing: No JSON-LD blocks found.",
        fixGuide: "Add JSON-LD for relevant schema.org types such as Article, FAQPage, Product, or Organization.",
        impact: 0.68,
        confidence: 0.82,
        whyItMatters: "Schema markup gives AI systems explicit entities, dates, and relationships.",
        howToFix: "Add JSON-LD for relevant schema.org types such as Article, FAQPage, Product, or Organization.",
        affectedPages: ["https://docs.example.com"]
      },
      {
        id: "finding_sample_2",
        scanId: SAMPLE_SCAN_ID,
        pageResultId: "page_sample_home",
        category: "trust",
        severity: "medium",
        message: "External references are sparse: No external references were detected.",
        fixGuide: "Link to supporting sources, documentation, or primary references where claims need backing.",
        impact: 0.6,
        confidence: 0.72,
        whyItMatters: "Citations and references improve factual grounding.",
        howToFix: "Link to supporting sources, documentation, or primary references where claims need backing.",
        affectedPages: ["https://docs.example.com/guides/auth", "https://docs.example.com/reference/errors"]
      }
    ],
    history: [
      {
        id: SAMPLE_SCAN_ID,
        status: "completed",
        overallScore: 78,
        finishedAt: "2026-03-09T09:02:30.000Z"
      },
      {
        id: "sample_prev",
        status: "completed",
        overallScore: 71,
        finishedAt: "2026-02-28T09:02:30.000Z"
      }
    ]
  };
}
