import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Kiraya Guard handles tenancy agreements, room inspection photos, voice notes, and account data in browser storage and authenticated cloud storage.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy | Kiraya Guard",
    description:
      "Learn how Kiraya Guard stores and protects your tenancy agreements, inspection photos, and account data.",
    url: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: December 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. Scope &amp; Eligibility</h2>
        <p>
          This Privacy Policy explains how Kiraya Guard collects, uses, stores, and deletes information when you
          use our web application. Kiraya Guard is intended strictly for users aged 18 and older; we do not
          knowingly collect personal data from minors.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. Information We Collect</h2>
        <ul className="list-disc ps-5 space-y-1.5 text-[var(--ink-muted)]">
          <li>
            <strong className="text-[var(--ink-primary)]">Account &amp; Auth Data:</strong> If you create an account
            or sign in (email or OAuth), we process your email address and authentication tokens via Supabase.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">User-Submitted Content:</strong> Tenancy agreement text
            or images, room inspection photographs, optional voice-to-text narrations, and property metadata you
            voluntarily submit. We advise redacting sensitive IDs (such as full CNIC numbers) before uploading.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Security &amp; Abuse Prevention:</strong> IP addresses and
            Cloudflare Turnstile verification tokens used to prevent automated abuse and enforce rate limits.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Opt-In Analytics:</strong> Aggregated product usage
            metrics via PostHog, loaded <strong>only</strong> if you explicitly accept analytics cookies.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">3. How We Use &amp; Process Your Data</h2>
        <p>
          We process your data solely to deliver and secure the Service: generating AI-assisted clause summaries,
          Urdu/English explanations, room defect notes, move-out comparisons, and demand letter drafts, and
          storing your records when you are signed in. We do <strong>not</strong> sell, rent, or trade your
          personal data, and we do not use your private tenancy documents for third-party advertising.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">4. Local Browser Storage vs. Cloud Infrastructure</h2>
        <p>
          Active session data, draft letters, and case summaries are cached in your browser&apos;s{" "}
          <code>localStorage</code> for responsiveness. When you log out, cached agreements, inspections, and
          letters are automatically cleared from your browser. For signed-in accounts, saved case records and
          inspection photos are stored in Supabase and Tigris object storage isolated to your user account.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">5. Third-Party Subprocessors &amp; Cross-Border Transfers</h2>
        <p>
          To operate the Service, your inputs may be transmitted securely to infrastructure and AI subprocessors
          located outside Pakistan, including Cloudflare (hosting &amp; Turnstile security), Supabase
          (authentication &amp; database), Tigris (media storage), AI inference providers (document/image
          analysis), and PostHog (only when analytics consent is granted). We select providers that implement
          industry-standard encryption in transit (TLS) and access controls.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">6. Data Retention, Deletion &amp; Your Rights</h2>
        <p>
          You have control over your records at all times:
        </p>
        <ul className="list-disc ps-5 space-y-1 text-[var(--ink-muted)]">
          <li>
            <strong className="text-[var(--ink-primary)]">Instant Logout Purge:</strong> Signing out clears cached
            agreements, inspections, and letters from your browser immediately.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Case &amp; Account Deletion:</strong> Signed-in users can
            delete individual cases or permanently delete their entire account and associated server records via the
            <strong> Delete account</strong> button in the header.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Security &amp; Statutory Compliance:</strong> We handle
            data in accordance with baseline confidentiality principles and Pakistan&apos;s{" "}
            <strong>Prevention of Electronic Crimes Act, 2016 (PECA)</strong>. Where applicable (e.g., EU/UK/CA
            visitors), you may exercise access, correction, or erasure rights by deleting your account or clearing
            browser storage.
          </li>
        </ul>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This is a template for informational purposes. Consult with a qualified attorney for legal advice specific
        to your situation.
      </p>
    </div>
  );
}
