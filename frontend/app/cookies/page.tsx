import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Notice",
  description:
    "Details on strictly necessary cookies, browser local storage for English/Urdu preferences and draft records, and Cloudflare Turnstile security.",
  alternates: {
    canonical: "/cookies",
  },
  openGraph: {
    title: "Cookie & Local Storage Notice | Kiraya Guard",
    description:
      "Strictly necessary cookies and local storage used by Kiraya Guard.",
    url: "/cookies",
  },
};

export default function CookiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cookie &amp; Local Storage Notice</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: December 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. Strictly Necessary Storage &amp; Security</h2>
        <p>
          Kiraya Guard uses strictly necessary browser storage and security mechanisms to operate reliably:
        </p>
        <ul className="list-disc ps-5 space-y-1.5 text-[var(--ink-muted)]">
          <li>
            <strong className="text-[var(--ink-primary)]">Preferences (<code>kg_locale</code>):</strong> Remembers
            your chosen interface language (English or Urdu).
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Session &amp; Draft Cache (<code>kg_session</code>, <code>kg_cases</code>, <code>kg_case_*</code>, <code>kg_letter</code>):</strong>{" "}
            Keeps your active login session and local draft records available while you work, and is automatically
            removed when you log out.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Bot Protection (Cloudflare Turnstile):</strong> Verifies
            human requests on authentication and analysis forms to protect the Service from automated abuse.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. Optional Analytics (Consent-Gated)</h2>
        <p>
          We integrate PostHog analytics solely to understand feature usage and fix reliability issues. Analytics
          scripts are <strong>disabled by default</strong> and are loaded only after you explicitly opt in via the
          cookie consent banner. You can decline or withdraw consent at any time.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">3. Managing &amp; Clearing Storage</h2>
        <p>
          You can clear cookies and browser <code>localStorage</code> at any time through your browser settings, or
          simply click <strong>Log out</strong> in the header to purge all cached tenancy data from your device.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This is a template for informational purposes. Consult with a qualified attorney for legal advice specific
        to your situation.
      </p>
    </div>
  );
}
