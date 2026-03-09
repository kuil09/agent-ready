"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function UrlSubmitForm() {
  const router = useRouter();
  const [url, setUrl] = useState("https://example.com");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({ url })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to start scan.");
      }

      startTransition(() => {
        router.push(`/scan/${payload.scanId}`);
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to start scan.");
    }
  }

  return (
    <form className="hero-form" onSubmit={onSubmit}>
      <label className="hero-label" htmlFor="scan-url">
        Public URL
      </label>
      <div className="hero-input-row">
        <input
          id="scan-url"
          className="hero-input"
          type="url"
          required
          placeholder="https://docs.example.com"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <button className="hero-button" type="submit" disabled={isPending}>
          {isPending ? "Starting..." : "Run audit"}
        </button>
      </div>
      <p className="hero-hint">
        Crawls up to 100 public pages on the same host, renders with Playwright, and returns AI
        readability findings.
      </p>
      {error ? <p className="hero-error">{error}</p> : null}
    </form>
  );
}
