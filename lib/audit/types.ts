export type RuleStatus = "pass" | "warn" | "fail" | "not_applicable";
export type ScanStatus = "queued" | "running" | "completed" | "failed";
export type FindingSeverity = "low" | "medium" | "high";
export type CategoryKey =
  | "crawlability"
  | "semantics"
  | "clarity"
  | "trust"
  | "citation";

export type CategoryScores = Record<CategoryKey, number>;

export interface SiteRecord {
  id: string;
  normalizedHost: string;
  rootUrl: string;
  createdAt: string;
}

export interface CrawlStats {
  pagesDiscovered: number;
  pagesScanned: number;
  pagesBlocked: number;
  pagesFailed: number;
  queueSize: number;
  elapsedMs: number;
  estimatedRemainingMs: number;
}

export interface ScanRecord {
  id: string;
  siteId: string;
  normalizedHost: string;
  rootUrl: string;
  status: ScanStatus;
  startedAt: string | null;
  finishedAt: string | null;
  overallScore: number | null;
  categoryScores: CategoryScores | null;
  crawlStats: CrawlStats;
  errorMessage: string | null;
}

export interface PageSignals {
  title: string;
  metaDescription: string;
  lang: string;
  canonical: string;
  metaRobots: string;
  noindex: boolean;
  headings: Array<{ level: number; text: string; id?: string }>;
  landmarks: string[];
  jsonLdCount: number;
  imageCount: number;
  imageAltCount: number;
  paragraphCount: number;
  listCount: number;
  tableCount: number;
  faqLike: boolean;
  summaryLike: boolean;
  authorSignals: string[];
  dateSignals: string[];
  aboutLink: boolean;
  contactLink: boolean;
  citationsCount: number;
  anchorableSections: number;
  quoteFriendlyBlocks: number;
  bodyText: string;
  bodyWordCount: number;
  uniqueWordRatio: number;
  topicSentence: string;
  headingHierarchyOk: boolean;
  stableUrl: boolean;
  jsOnlyShell: boolean;
  soft404: boolean;
}

export interface PageResult {
  id: string;
  scanId: string;
  url: string;
  depth: number;
  fetchStatus: "ok" | "blocked" | "failed";
  statusCode: number | null;
  redirectedTo: string | null;
  renderedTitle: string;
  extractedSignals: PageSignals;
  pageScore: number;
  categoryScores: CategoryScores;
  discoveredLinks: string[];
}

export interface FindingRecord {
  id: string;
  scanId: string;
  pageResultId: string | null;
  category: CategoryKey;
  severity: FindingSeverity;
  message: string;
  fixGuide: string;
  impact: number;
  confidence: number;
  whyItMatters: string;
  howToFix: string;
  affectedPages: string[];
}

export interface SiteResources {
  robotsTxtUrl: string;
  llmsTxtUrl: string;
  sitemapUrl: string;
  robotsPolicy: RobotsPolicy;
  llmsTxtPresent: boolean;
  sitemapPresent: boolean;
}

export interface RobotsPolicy {
  allowAll: boolean;
  disallowAll: boolean;
  disallowPatterns: string[];
}

export interface RenderedPage {
  url: string;
  finalUrl: string;
  statusCode: number | null;
  initialHtml: string;
  renderedHtml: string;
  links: string[];
  timedOut: boolean;
}

export interface CategoryEvaluation {
  score: number;
  findings: FindingRecord[];
}

export interface ScanPayload {
  scan: ScanRecord;
  pages: PageResult[];
  findings: FindingRecord[];
  history: Array<Pick<ScanRecord, "id" | "status" | "overallScore" | "finishedAt">>;
}
