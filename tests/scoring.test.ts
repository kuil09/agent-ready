import { describe, expect, it } from "vitest";
import { extractSignals } from "@/lib/audit/html";
import { evaluatePage } from "@/lib/audit/scoring";
import { createPendingPage } from "@/lib/audit/store";
import type { SiteResources } from "@/lib/audit/types";

const siteResources: SiteResources = {
  robotsTxtUrl: "https://example.com/robots.txt",
  llmsTxtUrl: "https://example.com/llms.txt",
  sitemapUrl: "https://example.com/sitemap.xml",
  robotsPolicy: {
    allowAll: true,
    disallowAll: false,
    disallowPatterns: []
  },
  llmsTxtPresent: true,
  sitemapPresent: true
};

describe("evaluatePage", () => {
  it("scores a well-structured page highly", () => {
    const html = `
      <html lang="en">
        <head>
          <title>Guide to AI Readiness</title>
          <meta name="description" content="A complete guide to AI readiness for websites." />
          <meta name="author" content="Example Editorial" />
          <meta property="article:published_time" content="2026-03-01" />
          <link rel="canonical" href="https://example.com/guide" />
          <script type="application/ld+json">{"@type":"Article"}</script>
        </head>
        <body>
          <main>
            <article>
              <h1 id="guide">Guide to AI Readiness</h1>
              <p>This guide explains how to make a website easy for AI systems to read and cite with confidence.</p>
              <h2 id="metadata">Metadata</h2>
              <p>Provide clear titles, descriptions, and headings on every key page.</p>
              <ul><li>Title</li><li>Description</li></ul>
              <blockquote>Use structured data where possible.</blockquote>
              <a href="/about">About</a>
              <a href="/contact">Contact</a>
              <a href="https://schema.org">Schema.org</a>
              <img src="/cover.png" alt="AI readiness illustration" />
            </article>
          </main>
        </body>
      </html>
    `;

    const page = createPendingPage("scan_test", "https://example.com/guide", 0);
    page.fetchStatus = "ok";
    page.statusCode = 200;
    page.extractedSignals = extractSignals(html, page.url);
    page.renderedTitle = page.extractedSignals.title;

    const result = evaluatePage(page, siteResources);
    expect(result.pageScore).toBeGreaterThanOrEqual(75);
    expect(result.findings.length).toBeLessThanOrEqual(5);
  });

  it("flags thin and blocked content aggressively", () => {
    const html = `
      <html>
        <head>
          <title>App</title>
          <meta name="robots" content="noindex" />
        </head>
        <body>
          <div id="root"></div>
          <script src="/app.js"></script>
          <script src="/vendor.js"></script>
          <script src="/chunk.js"></script>
          <script src="/runtime.js"></script>
        </body>
      </html>
    `;

    const blockedResources: SiteResources = {
      ...siteResources,
      robotsPolicy: {
        allowAll: false,
        disallowAll: true,
        disallowPatterns: ["/"]
      },
      llmsTxtPresent: false,
      sitemapPresent: false
    };

    const page = createPendingPage("scan_test", "https://example.com/app", 0);
    page.fetchStatus = "ok";
    page.statusCode = 200;
    page.extractedSignals = extractSignals(html, page.url);
    page.renderedTitle = page.extractedSignals.title;

    const result = evaluatePage(page, blockedResources);
    expect(result.pageScore).toBeLessThanOrEqual(40);
    expect(result.findings.some((finding) => finding.category === "crawlability")).toBe(true);
  });
});
