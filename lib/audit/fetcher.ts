import { extractLinksFromHtml } from "@/lib/audit/html";
import type { RenderedPage } from "@/lib/audit/types";

export interface AuditFetcher {
  fetchRenderedPage(url: string, timeoutMs: number): Promise<RenderedPage>;
}

async function fetchInitialHtml(url: string, timeoutMs: number): Promise<{ html: string; status: number | null; finalUrl: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": "AIFriendlyAuditBot/0.1 (+https://example.local/audit)"
      }
    });

    return {
      html: await response.text(),
      status: response.status,
      finalUrl: response.url
    };
  } finally {
    clearTimeout(timeout);
  }
}

export class PlaywrightAuditFetcher implements AuditFetcher {
  async fetchRenderedPage(url: string, timeoutMs: number): Promise<RenderedPage> {
    const initial = await fetchInitialHtml(url, timeoutMs);

    try {
      const { chromium } = await import("playwright");
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage({
        userAgent: "AIFriendlyAuditBot/0.1 (+https://example.local/audit)"
      });

      try {
        await page.goto(url, {
          waitUntil: "networkidle",
          timeout: timeoutMs
        });

        const renderedHtml = await page.content();
        const links = await page
          .locator("a[href]")
          .evaluateAll((anchors) =>
            anchors
              .map((anchor) => anchor.getAttribute("href") || "")
              .filter(Boolean)
          );

        return {
          url,
          finalUrl: page.url(),
          statusCode: initial.status,
          initialHtml: initial.html,
          renderedHtml,
          links: links.map((link) => new URL(link, page.url()).toString()),
          timedOut: false
        };
      } finally {
        await browser.close();
      }
    } catch {
      return {
        url,
        finalUrl: initial.finalUrl,
        statusCode: initial.status,
        initialHtml: initial.html,
        renderedHtml: initial.html,
        links: extractLinksFromHtml(initial.html, initial.finalUrl),
        timedOut: false
      };
    }
  }
}
