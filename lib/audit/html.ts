import type { PageSignals } from "@/lib/audit/types";

function decodeHtml(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(html: string): string {
  return decodeHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function matchAll(html: string, pattern: RegExp): RegExpExecArray[] {
  return [...html.matchAll(pattern)];
}

function textContent(fragment: string): string {
  return stripTags(fragment).trim();
}

function extractMetaContent(html: string, matcher: RegExp): string {
  const match = html.match(matcher);
  return match?.[1]?.trim() ?? "";
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function uniqueWordRatio(text: string): number {
  const words = text
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter((word) => word.length > 2);

  if (words.length === 0) {
    return 0;
  }

  return new Set(words).size / words.length;
}

function headingHierarchyOk(headings: Array<{ level: number }>): boolean {
  if (headings.length === 0) {
    return false;
  }

  let previous = headings[0].level;
  for (const heading of headings.slice(1)) {
    if (heading.level - previous > 1) {
      return false;
    }
    previous = heading.level;
  }
  return headings.some((heading) => heading.level === 1);
}

function firstSentence(text: string): string {
  return text.split(/[.!?]\s/)[0]?.trim() ?? "";
}

export function extractLinksFromHtml(html: string, baseUrl: string): string[] {
  const links = new Set<string>();
  for (const match of matchAll(html, /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>/gi)) {
    try {
      links.add(new URL(match[1], baseUrl).toString());
    } catch {
      continue;
    }
  }
  return [...links];
}

export function extractSignals(html: string, pageUrl: string): PageSignals {
  const bodyText = stripTags(html);
  const title = textContent(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const metaDescription = extractMetaContent(
    html,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["'][^>]*>/i
  );
  const lang = html.match(/<html[^>]+lang=["']([^"']+)["']/i)?.[1]?.trim() ?? "";
  const canonical = extractMetaContent(
    html,
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>/i
  );
  const metaRobots = extractMetaContent(
    html,
    /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["'][^>]*>/i
  ).toLowerCase();

  const headings = matchAll(html, /<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi).map((match) => {
    const level = Number(match[1].slice(1));
    const id = match[2].match(/\sid=["']([^"']+)["']/i)?.[1];
    return {
      level,
      text: textContent(match[3]),
      id
    };
  });

  const landmarks = matchAll(html, /<(main|article|nav|header|footer|section|aside)\b/gi).map(
    (match) => match[1].toLowerCase()
  );

  const paragraphCount = matchAll(html, /<p\b/gi).length;
  const listCount = matchAll(html, /<(ul|ol)\b/gi).length;
  const tableCount = matchAll(html, /<table\b/gi).length;
  const jsonLdCount = matchAll(
    html,
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi
  ).length;
  const imageCount = matchAll(html, /<img\b/gi).length;
  const imageAltCount = matchAll(html, /<img\b[^>]*alt=["'][^"']*["'][^>]*>/gi).length;
  const authorSignals = [
    extractMetaContent(html, /<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["'][^>]*>/i),
    html.includes('rel="author"') || html.includes("rel='author'") ? "rel=author" : ""
  ].filter(Boolean);
  const dateSignals = [
    ...matchAll(html, /<time\b[^>]*datetime=["']([^"']+)["'][^>]*>/gi).map((match) => match[1]),
    extractMetaContent(
      html,
      /<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["'][^>]*>/i
    ),
    extractMetaContent(
      html,
      /<meta[^>]+property=["']article:modified_time["'][^>]+content=["']([^"']+)["'][^>]*>/i
    )
  ].filter(Boolean);

  const topicSentence = firstSentence(bodyText);
  const bodyWordCount = countWords(bodyText);
  const page = new URL(pageUrl);

  return {
    title,
    metaDescription,
    lang,
    canonical,
    metaRobots,
    noindex: metaRobots.includes("noindex"),
    headings,
    landmarks,
    jsonLdCount,
    imageCount,
    imageAltCount,
    paragraphCount,
    listCount,
    tableCount,
    faqLike: /faq|frequently asked questions/i.test(html),
    summaryLike: /summary|tl;dr|overview/i.test(html) || metaDescription.length > 100,
    authorSignals,
    dateSignals,
    aboutLink: /<a\b[^>]*href=["'][^"']*about[^"']*["']/i.test(html),
    contactLink: /<a\b[^>]*href=["'][^"']*contact[^"']*["']/i.test(html),
    citationsCount: matchAll(html, /<a\b[^>]*href=["']https?:\/\/[^"']+["'][^>]*>/gi).length,
    anchorableSections: headings.filter((heading) => Boolean(heading.id)).length,
    quoteFriendlyBlocks: matchAll(html, /<blockquote\b/gi).length + paragraphCount,
    bodyText,
    bodyWordCount,
    uniqueWordRatio: uniqueWordRatio(bodyText),
    topicSentence,
    headingHierarchyOk: headingHierarchyOk(headings),
    stableUrl: page.search.length === 0,
    jsOnlyShell:
      bodyWordCount < 120 &&
      /<div[^>]+id=["'](?:root|app|__next)["'][^>]*><\/div>/i.test(html) &&
      matchAll(html, /<script\b/gi).length > 3,
    soft404: /404|not found|page not found/i.test(`${title} ${bodyText}`) && bodyWordCount < 250
  };
}
