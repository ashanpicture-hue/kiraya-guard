"use client";

import Link from "next/link";

export default function CookiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl font-bold">Cookie &amp; Local Storage Notice</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: November 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. What We Use</h2>
        <p>
          Kiraya Guard uses strictly necessary browser storage and security cookies to operate the service:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Browser Local Storage (<code>kg_cases</code>, <code>kg_letter</code>, locale):</strong> Stores your language preference (English/Urdu) and local draft records on your device.</li>
          <li><strong>Authentication Tokens:</strong> Keeps you signed in across sessions when you log in.</li>
          <li><strong>Security (Cloudflare Turnstile):</strong> Verifies that requests are made by a human and protects against automated abuse.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. Managing Storage</h2>
        <p>
          You can clear cookies and local storage at any time through your browser settings. Note that clearing
          local storage will remove unsaved guest records from your device.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This document is adapted from open-source legal templates for informational purposes. Consult a qualified attorney for legal advice specific to your situation.
      </p>
    </div>
  );
}
