"use client";

import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl font-bold">Privacy Policy</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: November 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Account Information:</strong> When you sign in (e.g., via email or OAuth), we process your email address and authentication tokens via Supabase.</li>
          <li><strong>Uploaded Content:</strong> Tenancy agreement text/images, room inspection photos, and optional voice narrations you submit for analysis.</li>
          <li><strong>Technical &amp; Security Data:</strong> IP address and bot-verification tokens (via Cloudflare Turnstile) to prevent abuse and enforce rate limits.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. How We Use Your Information</h2>
        <p>
          We use your data solely to provide and secure Kiraya Guard: analyzing tenancy clauses, detecting property
          defects, generating comparison reports and demand letters, and saving your case records when you choose to
          create an account. We do <strong>not</strong> sell your personal data to third parties.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">3. Local Storage vs. Cloud Storage</h2>
        <p>
          Guest sessions store case summaries and draft letters locally in your browser&apos;s <code>localStorage</code>.
          When you sign in and save records, case data and inspection images are stored in our authenticated database
          (Supabase) and object storage (Tigris) isolated to your user ID.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">4. Third-Party Processors</h2>
        <p>
          To deliver the service, your inputs may be processed by our infrastructure providers, including AI model
          providers (for text/image analysis), Supabase (authentication and database), Tigris (media storage), and
          Cloudflare (hosting and Turnstile security).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">5. Your Rights</h2>
        <p>
          You may clear your local browser data at any time. If you have an account, you may request access to,
          correction of, or deletion of your stored records.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This document is adapted from open-source legal templates for informational purposes. Consult a qualified attorney for legal advice specific to your situation.
      </p>
    </div>
  );
}
