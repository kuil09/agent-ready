export const SCORE_BANDS = [
  {
    range: "90-100",
    label: "Strong",
    description: "AI systems can usually access, understand, and cite the site without much ambiguity."
  },
  {
    range: "70-89",
    label: "Usable",
    description: "The site is mostly readable, but some missing signals reduce confidence or citation quality."
  },
  {
    range: "50-69",
    label: "Needs work",
    description: "Important content exists, but structure, trust signals, or crawl hints are inconsistent."
  },
  {
    range: "0-49",
    label: "Hard for AI",
    description: "AI systems are likely to miss, misread, or avoid citing key parts of the site."
  }
] as const;

export const AUDIT_RUBRIC = [
  {
    key: "crawlability",
    title: "AI Crawlability",
    weightLabel: "30 points",
    summary: "Can an AI crawler reach the page and understand which URL is the main version?",
    checks: [
      "robots.txt or meta robots does not block public content",
      "page returns a healthy response instead of an error or soft 404",
      "canonical URL is clear and consistent",
      "sitemap.xml or llms.txt helps discovery",
      "important text is present without relying only on client-side JS"
    ],
    strong: "High scores mean public pages are easy to fetch, index, and revisit.",
    weak: "Low scores usually mean blocking directives, broken responses, or a JS-only shell."
  },
  {
    key: "semantics",
    title: "Semantic Structure",
    weightLabel: "20 points",
    summary: "Can an AI system tell what the page is about and how the content is organized?",
    checks: [
      "title and meta description explain the page",
      "html lang and semantic landmarks are present",
      "headings follow a clear hierarchy",
      "structured data such as JSON-LD exists where relevant",
      "images include alt text"
    ],
    strong: "High scores mean the page has explicit metadata and a clean document outline.",
    weak: "Low scores usually mean missing metadata, messy headings, or no structure hints."
  },
  {
    key: "clarity",
    title: "Content Clarity",
    weightLabel: "25 points",
    summary: "Can the main idea be summarized quickly, and is the content chunked in a useful way?",
    checks: [
      "page has enough original text to summarize",
      "opening sentences explain the topic clearly",
      "content is split into sections, lists, tables, or FAQ blocks",
      "summary or overview cues exist",
      "boilerplate does not overwhelm the main content"
    ],
    strong: "High scores mean the page is easy to summarize and quote in pieces.",
    weak: "Low scores usually mean thin copy, repetitive text, or weak sectioning."
  },
  {
    key: "trust",
    title: "Grounding & Trust",
    weightLabel: "15 points",
    summary: "Does the page show who wrote it, when it was updated, and why the reader should trust it?",
    checks: [
      "author or organization identity is visible",
      "About or Contact paths exist",
      "published or updated dates are exposed",
      "external references or supporting links are present"
    ],
    strong: "High scores mean answers grounded on the page are easier to trust.",
    weak: "Low scores usually mean anonymous content, no freshness signals, or weak sourcing."
  },
  {
    key: "citation",
    title: "Citation Readiness",
    weightLabel: "10 points",
    summary: "Can an AI system point users to the exact place where an answer came from?",
    checks: [
      "URL is stable and free of noisy parameters",
      "canonical points to the preferred public URL",
      "headings are descriptive instead of generic",
      "sections can be linked directly with anchors",
      "paragraphs or blockquotes are concise enough to quote"
    ],
    strong: "High scores mean people can trace an answer back to a specific section.",
    weak: "Low scores usually mean vague headings, unstable URLs, or no anchorable sections."
  }
] as const;
