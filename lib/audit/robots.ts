import type { RobotsPolicy } from "@/lib/audit/types";

const ALLOW_ALL_POLICY: RobotsPolicy = {
  allowAll: true,
  disallowAll: false,
  disallowPatterns: []
};

export async function fetchText(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "AIFriendlyAuditBot/0.1 (+https://example.local/audit)"
      }
    });
    if (!response.ok) {
      return null;
    }
    return await response.text();
  } catch {
    return null;
  }
}

export function parseRobotsPolicy(content: string | null): RobotsPolicy {
  if (!content) {
    return ALLOW_ALL_POLICY;
  }

  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));

  let capture = false;
  const disallowPatterns: string[] = [];

  for (const line of lines) {
    const [directive, ...rest] = line.split(":");
    const value = rest.join(":").trim();

    if (directive.toLowerCase() === "user-agent") {
      capture = value === "*";
      continue;
    }

    if (!capture) {
      continue;
    }

    if (directive.toLowerCase() === "disallow" && value) {
      disallowPatterns.push(value);
    }
  }

  return {
    allowAll: disallowPatterns.length === 0,
    disallowAll: disallowPatterns.includes("/"),
    disallowPatterns
  };
}

export function isBlockedByRobots(pageUrl: string, policy: RobotsPolicy): boolean {
  if (policy.allowAll) {
    return false;
  }

  const path = new URL(pageUrl).pathname;
  return policy.disallowPatterns.some((pattern) => {
    if (pattern === "/") {
      return true;
    }
    return path.startsWith(pattern);
  });
}
