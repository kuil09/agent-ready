"use client";

import { useEffect, useState } from "react";
import { formatDate, formatDuration } from "@/lib/format";
import type { ScanPayload } from "@/lib/audit/types";
import { ScoreBadge } from "@/components/score-badge";
import { AUDIT_RUBRIC, SCORE_BANDS } from "@/lib/audit/rubric";

function categoryLabel(key: string): string {
  return {
    crawlability: "AI Crawlability",
    semantics: "Semantic Structure",
    clarity: "Content Clarity",
    trust: "Grounding & Trust",
    citation: "Citation Readiness"
  }[key] ?? key;
}

export function ScanView({ scanId, initialPayload }: { scanId: string; initialPayload: ScanPayload | null }) {
  const [payload, setPayload] = useState<ScanPayload | null>(initialPayload);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const response = await fetch(`/api/scans/${scanId}`, {
          cache: "no-store"
        });
        const nextPayload = await response.json();
        if (!response.ok) {
          throw new Error(nextPayload.error ?? "Failed to fetch scan.");
        }
        if (!cancelled) {
          setPayload(nextPayload);
          setError(null);
        }
      } catch (caughtError) {
        if (!cancelled) {
          setError(caughtError instanceof Error ? caughtError.message : "Failed to fetch scan.");
        }
      }
    }

    poll();
    const interval = setInterval(() => {
      const status = payload?.scan.status;
      if (status === "completed" || status === "failed") {
        return;
      }
      void poll();
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [scanId, payload?.scan.status]);

  if (!payload) {
    return (
      <section className="panel">
        <h2>Audit not found</h2>
        <p>Try the sample report or start a new scan from the home page.</p>
      </section>
    );
  }

  const { scan, findings, pages, history } = payload;
  const categoryScores = scan.categoryScores ?? {
    crawlability: 0,
    semantics: 0,
    clarity: 0,
    trust: 0,
    citation: 0
  };

  return (
    <div className="scan-layout">
      <section className="panel hero-panel">
        <div>
          <p className="eyebrow">Audit report</p>
          <h1>{scan.rootUrl}</h1>
          <p className="subtle">
            Status: <strong>{scan.status}</strong> · Last update {formatDate(scan.finishedAt ?? scan.startedAt)}
          </p>
        </div>
        <ScoreBadge score={scan.overallScore} />
      </section>

      {error ? <section className="panel error-panel">{error}</section> : null}

      <section className="metrics-grid">
        <article className="panel">
          <h2>Scan progress</h2>
          <dl className="stats-list">
            <div>
              <dt>Pages discovered</dt>
              <dd>{scan.crawlStats.pagesDiscovered}</dd>
            </div>
            <div>
              <dt>Pages scanned</dt>
              <dd>{scan.crawlStats.pagesScanned}</dd>
            </div>
            <div>
              <dt>Blocked</dt>
              <dd>{scan.crawlStats.pagesBlocked}</dd>
            </div>
            <div>
              <dt>Estimated remaining</dt>
              <dd>{formatDuration(scan.crawlStats.estimatedRemainingMs)}</dd>
            </div>
          </dl>
        </article>

        <article className="panel">
          <h2>Category scores</h2>
          <div className="category-list">
            {Object.entries(categoryScores).map(([key, value]) => (
              <div className="category-row" key={key}>
                <span>{categoryLabel(key)}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="metrics-grid">
        <article className="panel">
          <div className="section-header">
            <h2>How the score is judged</h2>
            <span>Human-readable rubric</span>
          </div>
          <div className="band-list">
            {SCORE_BANDS.map((band) => (
              <div className="band-row" key={band.range}>
                <strong>{band.range}</strong>
                <div>
                  <p>{band.label}</p>
                  <span>{band.description}</span>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="section-header">
            <h2>What each category means</h2>
            <span>Weights and plain-English checks</span>
          </div>
          <div className="rubric-list">
            {AUDIT_RUBRIC.map((item) => (
              <article className="rubric-card" key={item.key}>
                <div className="section-header">
                  <strong>{item.title}</strong>
                  <span>{item.weightLabel}</span>
                </div>
                <p>{item.summary}</p>
                <ul className="checklist">
                  {item.checks.map((check) => (
                    <li key={check}>{check}</li>
                  ))}
                </ul>
                <p className="subtle">{item.strong}</p>
                <p className="subtle">{item.weak}</p>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="metrics-grid">
        <article className="panel">
          <div className="section-header">
            <h2>Top findings</h2>
            <span>{findings.length} issues surfaced</span>
          </div>
          <div className="finding-list">
            {findings.map((finding) => (
              <article className="finding-card" key={finding.id}>
                <div className="finding-topline">
                  <span className={`severity severity-${finding.severity}`}>{finding.severity}</span>
                  <span>{categoryLabel(finding.category)}</span>
                </div>
                <h3>{finding.message}</h3>
                <p>{finding.whyItMatters}</p>
                <p className="subtle">Fix: {finding.howToFix}</p>
                <p className="subtle">Affected pages: {finding.affectedPages.slice(0, 3).join(", ")}</p>
              </article>
            ))}
            {findings.length === 0 ? <p>No findings yet.</p> : null}
          </div>
        </article>

        <article className="panel">
          <div className="section-header">
            <h2>Recent history</h2>
            <span>Last {history.length} scans</span>
          </div>
          <div className="history-list">
            {history.map((entry) => (
              <div className="history-row" key={entry.id}>
                <span>{formatDate(entry.finishedAt)}</span>
                <strong>{entry.overallScore ?? "--"}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="section-header">
          <h2>Page results</h2>
          <span>{pages.length} rows</span>
        </div>
        <div className="page-table">
          <div className="page-table-head">
            <span>URL</span>
            <span>Status</span>
            <span>Score</span>
            <span>Depth</span>
          </div>
          {pages.map((page) => (
            <div className="page-table-row" key={page.id}>
              <span className="page-url">{page.url}</span>
              <span>{page.fetchStatus}</span>
              <span>{page.pageScore}</span>
              <span>{page.depth}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
