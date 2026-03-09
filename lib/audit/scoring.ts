import { SCORE_WEIGHTS } from "@/lib/audit/config";
import type {
  CategoryEvaluation,
  CategoryKey,
  CategoryScores,
  FindingRecord,
  FindingSeverity,
  PageResult,
  PageSignals,
  RuleStatus,
  SiteResources
} from "@/lib/audit/types";

interface RuleContext {
  page: Pick<PageResult, "id" | "url" | "statusCode" | "fetchStatus" | "renderedTitle">;
  signals: PageSignals;
  siteResources: SiteResources;
}

interface RuleDefinition {
  id: string;
  category: CategoryKey;
  weight: number;
  title: string;
  whyItMatters: string;
  howToFix: string;
  evaluate(context: RuleContext): { status: RuleStatus; detail: string };
}

const STATUS_VALUE: Record<Exclude<RuleStatus, "not_applicable">, number> = {
  pass: 1,
  warn: 0.55,
  fail: 0
};

function severityFromStatus(status: RuleStatus): FindingSeverity {
  if (status === "fail") {
    return "high";
  }
  if (status === "warn") {
    return "medium";
  }
  return "low";
}

function makeFinding(
  context: RuleContext,
  rule: RuleDefinition,
  status: Exclude<RuleStatus, "pass" | "not_applicable">,
  detail: string
): FindingRecord {
  return {
    id: `${context.page.id}:${rule.id}`,
    scanId: "",
    pageResultId: context.page.id,
    category: rule.category,
    severity: severityFromStatus(status),
    message: `${rule.title}: ${detail}`,
    fixGuide: rule.howToFix,
    impact: status === "fail" ? 0.95 : 0.6,
    confidence: status === "fail" ? 0.92 : 0.74,
    whyItMatters: rule.whyItMatters,
    howToFix: rule.howToFix,
    affectedPages: [context.page.url]
  };
}

const RULES: RuleDefinition[] = [
  {
    id: "robots-indexability",
    category: "crawlability",
    weight: 5,
    title: "AI access is blocked",
    whyItMatters: "AI systems cannot ground answers on pages they are told not to access or index.",
    howToFix: "Remove broad robots or noindex directives from content you expect AI systems to read.",
    evaluate: ({ signals, siteResources }) => {
      if (siteResources.robotsPolicy.disallowAll || signals.noindex) {
        return { status: "fail", detail: "robots.txt or meta robots prevents indexing." };
      }
      return { status: "pass", detail: "Page is indexable." };
    }
  },
  {
    id: "status-health",
    category: "crawlability",
    weight: 4,
    title: "Page fetch health is weak",
    whyItMatters: "Unstable response chains reduce how reliably agents can ingest and revisit content.",
    howToFix: "Serve a direct 200 response for canonical content and avoid redirect chains or soft 404 pages.",
    evaluate: ({ page, signals }) => {
      if (page.fetchStatus !== "ok" || !page.statusCode || page.statusCode >= 400 || signals.soft404) {
        return { status: "fail", detail: "Page failed, returned an error, or looks like a soft 404." };
      }
      if (page.statusCode >= 300) {
        return { status: "warn", detail: "Page depends on redirects before reaching content." };
      }
      return { status: "pass", detail: "Page responds cleanly." };
    }
  },
  {
    id: "canonical-consistency",
    category: "crawlability",
    weight: 3,
    title: "Canonical signals are incomplete",
    whyItMatters: "Canonical ambiguity makes citations and deduplication less reliable.",
    howToFix: "Add a canonical tag that points to the preferred public URL for the page.",
    evaluate: ({ page, signals }) => {
      if (!signals.canonical) {
        return { status: "warn", detail: "No canonical URL found." };
      }
      if (signals.canonical !== page.url) {
        return { status: "warn", detail: "Canonical points somewhere else than the scanned URL." };
      }
      return { status: "pass", detail: "Canonical matches the current page." };
    }
  },
  {
    id: "site-discovery",
    category: "crawlability",
    weight: 2,
    title: "Discovery hints are thin",
    whyItMatters: "Sitemaps and llms.txt improve crawl discovery and make site intent easier to interpret.",
    howToFix: "Publish a sitemap.xml and optionally an llms.txt that explains the site's high-value content.",
    evaluate: ({ siteResources }) => {
      if (siteResources.sitemapPresent && siteResources.llmsTxtPresent) {
        return { status: "pass", detail: "Sitemap and llms.txt are present." };
      }
      if (siteResources.sitemapPresent || siteResources.llmsTxtPresent) {
        return { status: "warn", detail: "Only one discovery hint is present." };
      }
      return { status: "fail", detail: "Neither sitemap.xml nor llms.txt was found." };
    }
  },
  {
    id: "js-shell",
    category: "crawlability",
    weight: 4,
    title: "Content depends too heavily on client-side rendering",
    whyItMatters: "Pages that ship mostly an empty shell are harder for crawlers and retrieval systems to interpret consistently.",
    howToFix: "Render the core content server-side or include meaningful text in the initial response.",
    evaluate: ({ signals }) => {
      if (signals.jsOnlyShell) {
        return { status: "fail", detail: "Initial HTML looks like a JS shell with very little content." };
      }
      return { status: "pass", detail: "Initial HTML already exposes meaningful content." };
    }
  },
  {
    id: "title-description",
    category: "semantics",
    weight: 4,
    title: "Title or description is missing",
    whyItMatters: "Clear document metadata helps AI systems summarize the page accurately.",
    howToFix: "Add a descriptive title and meta description that match the page content.",
    evaluate: ({ signals }) => {
      if (!signals.title) {
        return { status: "fail", detail: "Missing <title> tag." };
      }
      if (!signals.metaDescription) {
        return { status: "warn", detail: "Missing meta description." };
      }
      return { status: "pass", detail: "Title and description are present." };
    }
  },
  {
    id: "lang-landmarks",
    category: "semantics",
    weight: 3,
    title: "Language or landmark structure is weak",
    whyItMatters: "Language and semantic landmarks help parsers split content and interpret it correctly.",
    howToFix: "Set html[lang] and use semantic landmarks such as main, article, nav, and footer.",
    evaluate: ({ signals }) => {
      if (!signals.lang) {
        return { status: "fail", detail: "Missing language declaration on the html element." };
      }
      if (signals.landmarks.length < 2) {
        return { status: "warn", detail: "Few semantic landmarks were detected." };
      }
      return { status: "pass", detail: "Language and landmarks are present." };
    }
  },
  {
    id: "heading-hierarchy",
    category: "semantics",
    weight: 4,
    title: "Heading hierarchy is unclear",
    whyItMatters: "Hierarchical headings let AI systems chunk the document into coherent sections.",
    howToFix: "Use a single H1 and avoid skipping heading levels.",
    evaluate: ({ signals }) => {
      if (signals.headings.length === 0) {
        return { status: "fail", detail: "No headings were detected." };
      }
      if (!signals.headingHierarchyOk) {
        return { status: "warn", detail: "Heading levels are missing or jump too aggressively." };
      }
      return { status: "pass", detail: "Heading hierarchy is coherent." };
    }
  },
  {
    id: "structured-data",
    category: "semantics",
    weight: 3,
    title: "Structured data is missing",
    whyItMatters: "Schema markup gives AI systems explicit entities, dates, and relationships.",
    howToFix: "Add JSON-LD for relevant schema.org types such as Article, FAQPage, Product, or Organization.",
    evaluate: ({ signals }) => {
      if (signals.jsonLdCount === 0) {
        return { status: "warn", detail: "No JSON-LD blocks found." };
      }
      return { status: "pass", detail: "Structured data is present." };
    }
  },
  {
    id: "image-alt",
    category: "semantics",
    weight: 2,
    title: "Images lack alt text",
    whyItMatters: "Alt text gives retrieval systems a text grounding for visual content.",
    howToFix: "Provide non-empty alt text for informative images.",
    evaluate: ({ signals }) => {
      if (signals.imageCount === 0) {
        return { status: "not_applicable", detail: "No images detected." };
      }
      const coverage = signals.imageAltCount / signals.imageCount;
      if (coverage < 0.5) {
        return { status: "fail", detail: "Less than half of images have alt text." };
      }
      if (coverage < 0.9) {
        return { status: "warn", detail: "Some images are missing alt text." };
      }
      return { status: "pass", detail: "Most images include alt text." };
    }
  },
  {
    id: "content-depth",
    category: "clarity",
    weight: 5,
    title: "Content is too thin",
    whyItMatters: "Thin pages give AI systems little material to summarize or cite.",
    howToFix: "Expand the page with concrete explanations, examples, and complete sections.",
    evaluate: ({ signals }) => {
      if (signals.bodyWordCount < 180) {
        return { status: "fail", detail: "Body content is very short." };
      }
      if (signals.bodyWordCount < 350) {
        return { status: "warn", detail: "Body content is light for a citation-friendly page." };
      }
      return { status: "pass", detail: "Content length is healthy." };
    }
  },
  {
    id: "topic-sentence",
    category: "clarity",
    weight: 4,
    title: "Opening summary is weak",
    whyItMatters: "An explicit topic sentence helps AI quickly understand what the page is about.",
    howToFix: "Start the main content with a concise summary sentence or paragraph.",
    evaluate: ({ signals }) => {
      if (signals.topicSentence.length < 60) {
        return { status: "warn", detail: "No strong opening summary sentence was detected." };
      }
      return { status: "pass", detail: "Page opens with a readable summary sentence." };
    }
  },
  {
    id: "sectioning",
    category: "clarity",
    weight: 4,
    title: "Section chunking is weak",
    whyItMatters: "Chunked content is easier to embed, retrieve, and cite precisely.",
    howToFix: "Break content into sections with headings, lists, tables, or FAQ blocks where appropriate.",
    evaluate: ({ signals }) => {
      if (signals.headings.length < 2 && signals.listCount + signals.tableCount === 0) {
        return { status: "fail", detail: "Page has little structural chunking." };
      }
      if (signals.listCount + signals.tableCount === 0 && !signals.faqLike) {
        return { status: "warn", detail: "Few retrieval-friendly blocks such as lists, tables, or FAQs were found." };
      }
      return { status: "pass", detail: "The page has usable section structure." };
    }
  },
  {
    id: "summary-signals",
    category: "clarity",
    weight: 3,
    title: "Summary cues are missing",
    whyItMatters: "Explicit summaries give models a reliable short-form explanation of the page.",
    howToFix: "Add an overview, TL;DR, key takeaways, or stronger meta description.",
    evaluate: ({ signals }) => {
      if (!signals.summaryLike) {
        return { status: "warn", detail: "No summary-like section or snippet was found." };
      }
      return { status: "pass", detail: "Summary cues are present." };
    }
  },
  {
    id: "boilerplate-ratio",
    category: "clarity",
    weight: 3,
    title: "Boilerplate dominates the page",
    whyItMatters: "Low-information boilerplate weakens embedding quality and confuses summaries.",
    howToFix: "Reduce repeated boilerplate and keep the main article body prominent.",
    evaluate: ({ signals }) => {
      if (signals.uniqueWordRatio < 0.22) {
        return { status: "fail", detail: "Text appears repetitive or boilerplate-heavy." };
      }
      if (signals.uniqueWordRatio < 0.32) {
        return { status: "warn", detail: "Text uniqueness is modest." };
      }
      return { status: "pass", detail: "Text uniqueness looks healthy." };
    }
  },
  {
    id: "author-identity",
    category: "trust",
    weight: 4,
    title: "Author or organization identity is unclear",
    whyItMatters: "Clear authorship improves trust and answer grounding.",
    howToFix: "Expose the author, organization, or editorial owner in metadata and visible page content.",
    evaluate: ({ signals }) => {
      if (signals.authorSignals.length === 0) {
        return { status: "warn", detail: "No explicit author or owner signal detected." };
      }
      return { status: "pass", detail: "Author or organization signals are present." };
    }
  },
  {
    id: "contact-about",
    category: "trust",
    weight: 3,
    title: "About or contact paths are missing",
    whyItMatters: "Transparent ownership and contact paths make content more trustworthy.",
    howToFix: "Link to About and Contact pages from the scanned page or site template.",
    evaluate: ({ signals }) => {
      if (!signals.aboutLink && !signals.contactLink) {
        return { status: "fail", detail: "Neither About nor Contact links were found." };
      }
      if (!signals.aboutLink || !signals.contactLink) {
        return { status: "warn", detail: "Only one of About or Contact links was found." };
      }
      return { status: "pass", detail: "About and Contact links are present." };
    }
  },
  {
    id: "date-signals",
    category: "trust",
    weight: 4,
    title: "Freshness signals are missing",
    whyItMatters: "Published or updated dates help agents reason about timeliness.",
    howToFix: "Expose publish and update timestamps with <time datetime> or article metadata.",
    evaluate: ({ signals }) => {
      if (signals.dateSignals.length === 0) {
        return { status: "warn", detail: "No publication or update dates were detected." };
      }
      return { status: "pass", detail: "Page exposes date metadata." };
    }
  },
  {
    id: "citations",
    category: "trust",
    weight: 4,
    title: "External references are sparse",
    whyItMatters: "Citations and references improve factual grounding.",
    howToFix: "Link to supporting sources, documentation, or primary references where claims need backing.",
    evaluate: ({ signals }) => {
      if (signals.citationsCount === 0) {
        return { status: "warn", detail: "No external references were detected." };
      }
      return { status: "pass", detail: "The page includes external references." };
    }
  },
  {
    id: "stable-url",
    category: "citation",
    weight: 3,
    title: "URL is not citation-friendly",
    whyItMatters: "Stable, parameter-free URLs are easier to cite and revisit.",
    howToFix: "Prefer stable canonical URLs without tracking or session parameters.",
    evaluate: ({ signals }) => {
      if (!signals.stableUrl) {
        return { status: "warn", detail: "URL contains query parameters." };
      }
      return { status: "pass", detail: "URL is stable and clean." };
    }
  },
  {
    id: "anchorable-sections",
    category: "citation",
    weight: 3,
    title: "Sections are hard to cite directly",
    whyItMatters: "Anchored headings let AI systems point users to the exact section being cited.",
    howToFix: "Add stable ids to key headings and sections.",
    evaluate: ({ signals }) => {
      if (signals.headings.length > 2 && signals.anchorableSections === 0) {
        return { status: "warn", detail: "Headings were found but none are anchorable." };
      }
      return { status: "pass", detail: "Section anchors are available or not needed." };
    }
  },
  {
    id: "descriptive-headings",
    category: "citation",
    weight: 2,
    title: "Headings are not descriptive enough",
    whyItMatters: "Descriptive headings improve chunk retrieval and citation snippets.",
    howToFix: "Rename generic headings like Intro or More to describe the topic of the section.",
    evaluate: ({ signals }) => {
      const genericHeading = signals.headings.some((heading) =>
        /^(intro|overview|more|details|section)$/i.test(heading.text)
      );
      if (genericHeading) {
        return { status: "warn", detail: "At least one heading is too generic for good citation." };
      }
      return { status: "pass", detail: "Headings look descriptive." };
    }
  },
  {
    id: "quote-blocks",
    category: "citation",
    weight: 2,
    title: "Quote-friendly blocks are limited",
    whyItMatters: "Short paragraphs and blockquotes are easier to quote accurately.",
    howToFix: "Use concise paragraphs or blockquote elements for high-value statements.",
    evaluate: ({ signals }) => {
      if (signals.quoteFriendlyBlocks < 3) {
        return { status: "warn", detail: "Few concise blocks were detected for quoting." };
      }
      return { status: "pass", detail: "The page has enough quote-friendly blocks." };
    }
  }
];

export function emptyCategoryScores(): CategoryScores {
  return {
    crawlability: 0,
    semantics: 0,
    clarity: 0,
    trust: 0,
    citation: 0
  };
}

export function evaluatePage(
  page: PageResult,
  siteResources: SiteResources
): { categoryScores: CategoryScores; pageScore: number; findings: FindingRecord[] } {
  const byCategory = new Map<CategoryKey, Array<{ weight: number; value: number }>>();
  const findings: FindingRecord[] = [];

  const context: RuleContext = {
    page: {
      id: page.id,
      url: page.url,
      statusCode: page.statusCode,
      fetchStatus: page.fetchStatus,
      renderedTitle: page.renderedTitle
    },
    signals: page.extractedSignals,
    siteResources
  };

  for (const rule of RULES) {
    const result = rule.evaluate(context);
    if (result.status === "not_applicable") {
      continue;
    }

    const categoryEntries = byCategory.get(rule.category) ?? [];
    categoryEntries.push({
      weight: rule.weight,
      value: STATUS_VALUE[result.status]
    });
    byCategory.set(rule.category, categoryEntries);

    if (result.status === "warn" || result.status === "fail") {
      findings.push(makeFinding(context, rule, result.status, result.detail));
    }
  }

  const categoryScores = emptyCategoryScores();
  for (const [category, points] of byCategory.entries()) {
    const totalWeight = points.reduce((sum, point) => sum + point.weight, 0);
    const achieved = points.reduce((sum, point) => sum + point.weight * point.value, 0);
    const weight = SCORE_WEIGHTS[category];
    categoryScores[category] = Math.round((achieved / totalWeight) * weight);
  }

  const pageScore = Object.values(categoryScores).reduce((sum, value) => sum + value, 0);
  return { categoryScores, pageScore, findings };
}

export function aggregateScanFindings(
  scanId: string,
  findings: FindingRecord[]
): FindingRecord[] {
  const grouped = new Map<string, FindingRecord>();

  for (const finding of findings) {
    const key = `${finding.category}:${finding.message}:${finding.fixGuide}`;
    const current = grouped.get(key);
    if (!current) {
      grouped.set(key, {
        ...finding,
        scanId
      });
      continue;
    }

    grouped.set(key, {
      ...current,
      impact: Math.max(current.impact, finding.impact),
      confidence: Math.max(current.confidence, finding.confidence),
      affectedPages: [...new Set([...current.affectedPages, ...finding.affectedPages])]
    });
  }

  return [...grouped.values()]
    .sort((left, right) => right.impact - left.impact || right.affectedPages.length - left.affectedPages.length)
    .slice(0, 10);
}

export function summarizeScan(
  evaluations: Array<{ pageScore: number; categoryScores: CategoryScores }>
): CategoryEvaluation & { categoryScores: CategoryScores; overallScore: number } {
  const categoryScores = emptyCategoryScores();

  if (evaluations.length === 0) {
    return { score: 0, categoryScores, overallScore: 0, findings: [] };
  }

  for (const evaluation of evaluations) {
    for (const category of Object.keys(categoryScores) as CategoryKey[]) {
      categoryScores[category] += evaluation.categoryScores[category];
    }
  }

  for (const category of Object.keys(categoryScores) as CategoryKey[]) {
    categoryScores[category] = Math.round(categoryScores[category] / evaluations.length);
  }

  return {
    score: Object.values(categoryScores).reduce((sum, value) => sum + value, 0),
    categoryScores,
    overallScore: Object.values(categoryScores).reduce((sum, value) => sum + value, 0),
    findings: []
  };
}
