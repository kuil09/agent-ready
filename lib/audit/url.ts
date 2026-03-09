import { AUDIT_BUDGET } from "@/lib/audit/config";

const TRACKING_PREFIXES = ["utm_", "fbclid", "gclid", "mc_cid", "mc_eid"];

export function normalizeUrl(input: string): string {
  const url = new URL(input);
  url.hash = "";
  url.username = "";
  url.password = "";
  url.protocol = url.protocol.toLowerCase();
  url.hostname = url.hostname.toLowerCase();

  const cleanedPath = url.pathname.replace(/\/{2,}/g, "/");
  url.pathname = cleanedPath === "/" ? "/" : cleanedPath.replace(/\/$/, "");

  const params = new URLSearchParams();
  [...url.searchParams.entries()]
    .filter(([key]) => !TRACKING_PREFIXES.some((prefix) => key.startsWith(prefix)))
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([key, value]) => params.append(key, value));

  const query = params.toString();
  url.search = query ? `?${query}` : "";

  return url.toString();
}

export function normalizeHost(input: string): string {
  return new URL(input).host.toLowerCase();
}

export function isSameHost(left: string, right: string): boolean {
  return normalizeHost(left) === normalizeHost(right);
}

export function shouldVisitUrl(rootUrl: string, candidateUrl: string, depth: number): boolean {
  if (depth > AUDIT_BUDGET.maxDepth) {
    return false;
  }

  const candidate = new URL(candidateUrl);
  if (!["http:", "https:"].includes(candidate.protocol)) {
    return false;
  }

  if (!isSameHost(rootUrl, candidateUrl)) {
    return false;
  }

  const ignoredExtension = /\.(?:pdf|jpg|jpeg|png|gif|svg|webp|zip|xml|json|txt)$/i;
  return !ignoredExtension.test(candidate.pathname);
}
