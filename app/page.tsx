import Link from "next/link";
import { UrlSubmitForm } from "@/components/url-submit-form";
import { AUDIT_RUBRIC, SCORE_BANDS } from "@/lib/audit/rubric";

export default function HomePage() {
  return (
    <main className="home-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">AI Friendly Site Audit</p>
          <h1>See whether AI systems can read, cite, and trust your site.</h1>
          <p className="hero-summary">
            Like Lighthouse for SEO, but focused on AI retrieval readiness. Enter a public URL and
            get a 100-point audit with prioritized fixes.
          </p>
          <div className="hero-actions">
            <Link className="secondary-link" href="/scan/sample">
              Open sample report
            </Link>
          </div>
        </div>
        <UrlSubmitForm />
      </section>

      <section className="category-grid">
        {AUDIT_RUBRIC.map((category) => (
          <article className="panel feature-card" key={category.key}>
            <p className="feature-weight">{category.weightLabel}</p>
            <h2>{category.title}</h2>
            <p>{category.summary}</p>
          </article>
        ))}
      </section>

      <section className="panel principles-panel">
        <div className="section-header">
          <h2>What the audit looks for</h2>
        </div>
        <div className="principles-grid">
          <div>
            <strong>Rendered reality</strong>
            <p>Each page is rendered through headless Chromium before scoring.</p>
          </div>
          <div>
            <strong>Same-host crawling</strong>
            <p>Up to 100 pages, breadth-first, limited to a public host.</p>
          </div>
          <div>
            <strong>Actionable findings</strong>
            <p>Every issue explains why it matters for AI and how to fix it.</p>
          </div>
        </div>
      </section>

      <section className="metrics-grid rubric-section">
        <article className="panel">
          <div className="section-header">
            <h2>How to read the score</h2>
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
            <h2>What we judge</h2>
          </div>
          <div className="rubric-list">
            {AUDIT_RUBRIC.map((category) => (
              <div className="rubric-mini" key={category.key}>
                <strong>{category.title}</strong>
                <p>{category.strong}</p>
                <p className="subtle">{category.weak}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
