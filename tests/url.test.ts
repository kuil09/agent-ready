import { describe, expect, it } from "vitest";
import { isSameHost, normalizeUrl, shouldVisitUrl } from "@/lib/audit/url";

describe("normalizeUrl", () => {
  it("removes fragments and tracking params", () => {
    expect(
      normalizeUrl("https://Example.com/docs/?utm_source=x&id=2#intro")
    ).toBe("https://example.com/docs?id=2");
  });

  it("collapses duplicate slashes and trailing slash", () => {
    expect(normalizeUrl("https://example.com/docs//guides/")).toBe(
      "https://example.com/docs/guides"
    );
  });
});

describe("host helpers", () => {
  it("detects same host", () => {
    expect(isSameHost("https://example.com/a", "https://example.com/b")).toBe(true);
    expect(isSameHost("https://example.com/a", "https://blog.example.com/b")).toBe(false);
  });

  it("filters crawl candidates", () => {
    expect(shouldVisitUrl("https://example.com", "https://example.com/docs", 1)).toBe(true);
    expect(shouldVisitUrl("https://example.com", "https://example.com/file.pdf", 1)).toBe(false);
    expect(shouldVisitUrl("https://example.com", "https://other.com/docs", 1)).toBe(false);
  });
});
