# AI Friendly Site Audit

Next.js application that audits how readable and citable a public website is for AI systems.

## Project status

This repository is open source and usable locally today. It is currently a development-first version of the service:

- the web UI, scan engine, and scoring model work locally
- scan state is stored in memory for development
- Redis/Postgres adapters are still future work for production deployment

If you want to self-host it, you need a server runtime. This is not a static-only app.

## Features

- Public URL submission and async scan flow
- Same-host crawl with a 100-page / depth-4 budget
- Playwright-backed rendering with HTML fallback
- 100-point scoring across crawlability, semantics, clarity, trust, and citation readiness
- In-memory storage and local queue suitable for development
- Sample report and recent host history

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## API

- `POST /api/scans` with `{ "url": "https://example.com" }`
- `GET /api/scans/:id`
- `GET /api/sites/:host/history`

## How the score works

The report is meant to answer one question in plain language: "If an AI system reads this website, how likely is it to access the right page, understand it correctly, and cite it with confidence?"

- `90-100` Strong: The site is easy for AI systems to access, summarize, and cite.
- `70-89` Usable: The main content is understandable, but some signals are weak or missing.
- `50-69` Needs work: Important content exists, but structure or trust signals are inconsistent.
- `0-49` Hard for AI: AI systems are likely to miss, misread, or avoid citing important pages.

## Judging criteria

### 1. AI Crawlability (`30 points`)

This checks whether AI crawlers can actually reach the content and understand which URL is the main version.

High score:
- Public pages are not blocked by `robots.txt` or `noindex`
- Pages return healthy responses instead of broken pages or soft 404s
- Canonical URLs are clear
- The site exposes discovery hints such as `sitemap.xml` or `llms.txt`
- Important copy is present without depending entirely on client-side rendering

Low score:
- Public content is blocked from crawlers
- The page is an empty JS shell before hydration
- Canonical signals are missing or confusing
- The site offers no sitemap or llms hint for discovery

### 2. Semantic Structure (`20 points`)

This checks whether the page clearly tells an AI system what it is and how the content is organized.

High score:
- Clear title and meta description
- `html lang` and semantic landmarks such as `main` or `article`
- A sensible heading hierarchy
- Structured data such as JSON-LD where relevant
- Informative alt text on images

Low score:
- Missing metadata
- No language declaration
- Broken heading order or no headings at all
- No structured data or poor accessibility signals

### 3. Content Clarity (`25 points`)

This checks whether the main idea is obvious and whether the page can be split into useful chunks for retrieval and citation.

High score:
- Enough original text to summarize
- A clear opening sentence or overview
- Distinct sections, lists, tables, or FAQ blocks
- Boilerplate does not drown out the main content
- The page contains summary-like cues

Low score:
- Thin or repetitive copy
- No summary or clear opening explanation
- Weak sectioning that makes the page hard to chunk
- Navigation and template text dominate the page

### 4. Grounding & Trust (`15 points`)

This checks whether a person or model can tell who is behind the content and why it should be trusted.

High score:
- Author or organization is visible
- About or Contact paths exist
- Publish or update dates are exposed
- External references support key claims

Low score:
- Anonymous content
- No freshness signals
- No supporting references
- No obvious ownership or contact path

### 5. Citation Readiness (`10 points`)

This checks whether an AI system can point a user back to the exact place where an answer came from.

High score:
- Stable URLs with little or no parameter noise
- Canonical points to the preferred public URL
- Section headings are descriptive
- Key sections can be linked directly with anchors
- Paragraphs are concise enough to quote

Low score:
- Vague headings like "Overview" or "More"
- No section anchors
- Noisy, unstable URLs
- Content blocks are too long or too hard to cite precisely

## Notes

- The current implementation keeps scan state in memory for local development.
- Queue and persistence are isolated behind modules so Redis/Postgres adapters can replace them later.
- Playwright is used when available; if Chromium is unavailable, the fetcher falls back to server HTML.

## Open source

- License: MIT
- Contributing guide: [CONTRIBUTING.md](/Users/al03140583/Developer/agent-ready/CONTRIBUTING.md)
- Code of conduct: [CODE_OF_CONDUCT.md](/Users/al03140583/Developer/agent-ready/CODE_OF_CONDUCT.md)
- Security policy: [SECURITY.md](/Users/al03140583/Developer/agent-ready/SECURITY.md)
