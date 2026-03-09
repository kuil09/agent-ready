import { describe, expect, it } from "vitest";
import { runAuditScan } from "@/lib/audit/engine";
import type { AuditFetcher } from "@/lib/audit/fetcher";
import { InMemoryAuditStore } from "@/lib/audit/store";

class FakeFetcher implements AuditFetcher {
  constructor(private readonly pages: Record<string, { statusCode: number; html: string; links: string[] }>) {}

  async fetchRenderedPage(url: string) {
    const page = this.pages[url];
    if (!page) {
      throw new Error(`Unknown page: ${url}`);
    }

    return {
      url,
      finalUrl: url,
      statusCode: page.statusCode,
      initialHtml: page.html,
      renderedHtml: page.html,
      links: page.links,
      timedOut: false
    };
  }
}

describe("runAuditScan", () => {
  it("crawls same-host links and stores results", async () => {
    const store = new InMemoryAuditStore();
    const site = store.upsertSite("https://example.com", "example.com");
    const scan = store.createScan(site);

    const fetcher = new FakeFetcher({
      "https://example.com/": {
        statusCode: 200,
        html: `
          <html lang="en">
            <head>
              <title>Home</title>
              <meta name="description" content="Home page summary" />
              <link rel="canonical" href="https://example.com/" />
            </head>
            <body>
              <main>
                <h1 id="home">Home</h1>
                <p>This homepage introduces the documentation and links to the setup guide and about page for readers.</p>
                <a href="https://example.com/setup">Setup</a>
                <a href="https://example.com/about">About</a>
                <a href="https://other.com/outside">Outside</a>
              </main>
            </body>
          </html>
        `,
        links: ["https://example.com/setup", "https://example.com/about", "https://other.com/outside"]
      },
      "https://example.com/setup": {
        statusCode: 200,
        html: `
          <html lang="en">
            <head>
              <title>Setup</title>
              <meta name="description" content="Setup guide" />
              <link rel="canonical" href="https://example.com/setup" />
              <meta name="author" content="Docs Team" />
            </head>
            <body>
              <main>
                <article>
                  <h1 id="setup">Setup guide</h1>
                  <p>This setup guide explains the installation steps in plain language for developers.</p>
                  <h2 id="step-one">Step one</h2>
                  <p>Install the CLI.</p>
                  <ul><li>Install</li></ul>
                  <a href="/contact">Contact</a>
                </article>
              </main>
            </body>
          </html>
        `,
        links: ["https://example.com/contact"]
      },
      "https://example.com/about": {
        statusCode: 200,
        html: `
          <html lang="en">
            <head>
              <title>About</title>
              <meta name="description" content="About Example" />
              <link rel="canonical" href="https://example.com/about" />
            </head>
            <body>
              <main>
                <h1 id="about">About Example</h1>
                <p>Example builds developer tools and publishes reliable documentation.</p>
              </main>
            </body>
          </html>
        `,
        links: []
      },
      "https://example.com/contact": {
        statusCode: 200,
        html: `
          <html lang="en">
            <head>
              <title>Contact</title>
              <meta name="description" content="Contact Example" />
              <link rel="canonical" href="https://example.com/contact" />
            </head>
            <body>
              <main>
                <h1 id="contact">Contact</h1>
                <p>Reach the editorial team for corrections and questions.</p>
              </main>
            </body>
          </html>
        `,
        links: []
      }
    });

    await runAuditScan(store, scan.id, fetcher);

    const payload = store.getScanPayload(scan.id);
    expect(payload?.scan.status).toBe("completed");
    expect(payload?.pages.length).toBe(4);
    expect(payload?.scan.overallScore).toBeGreaterThan(50);
    expect(payload?.findings.length).toBeGreaterThan(0);
  });
});
