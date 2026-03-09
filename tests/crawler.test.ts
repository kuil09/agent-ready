import { describe, expect, it } from "vitest";
import { parseRobotsPolicy, isBlockedByRobots } from "@/lib/audit/robots";

describe("robots parsing", () => {
  it("captures disallow rules for the wildcard agent", () => {
    const policy = parseRobotsPolicy(`
      User-agent: *
      Disallow: /private
      Disallow: /checkout
    `);

    expect(policy.disallowPatterns).toEqual(["/private", "/checkout"]);
    expect(isBlockedByRobots("https://example.com/private/page", policy)).toBe(true);
    expect(isBlockedByRobots("https://example.com/docs", policy)).toBe(false);
  });

  it("defaults to allow all when robots is absent", () => {
    const policy = parseRobotsPolicy(null);
    expect(policy.allowAll).toBe(true);
    expect(isBlockedByRobots("https://example.com/anything", policy)).toBe(false);
  });
});
