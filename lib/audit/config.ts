export const AUDIT_BUDGET = {
  maxPages: 100,
  maxDepth: 4,
  perPageTimeoutMs: 15_000,
  totalTimeoutMs: 10 * 60_000
} as const;

export const SCORE_WEIGHTS = {
  crawlability: 30,
  semantics: 20,
  clarity: 25,
  trust: 15,
  citation: 10
} as const;

export const HISTORY_LIMIT = 20;
