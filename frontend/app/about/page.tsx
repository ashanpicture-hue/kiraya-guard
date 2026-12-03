import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Kiraya Guard — Pakistani Tenancy & Deposit Protection",
  description:
    "Learn how Kiraya Guard helps tenants in Punjab, Sindh, and Islamabad review rental agreements, document room condition, and protect security deposits in English and Urdu.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About Kiraya Guard — Pakistani Tenancy & Deposit Protection",
    description:
      "Bilingual (English and Urdu) tenancy agreement review, timestamped room inspection, and deposit demand letter tools for tenants in Pakistan.",
    url: "/about",
  },
};

const aboutJsonLd = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "About Kiraya Guard",
  url: "https://kirayaguard.ashanpicture.workers.dev/about",
  isPartOf: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
  },
  about: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#organization",
  },
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">About Kiraya Guard</h1>
        <p className="text-xs text-[var(--ink-muted)]">
          Bilingual rental documentation and deposit-protection tools for tenants in Pakistan.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">Why We Built Kiraya Guard</h2>
        <p>
          Tenants across Pakistan frequently lose their security deposits due to unclear rental agreements,
          unfair deductions for normal wear and tear, and missing move-in condition records. Kiraya Guard
          gives tenants a simple, bilingual (English and Urdu) workflow to review agreements, document
          every room with timestamped photos, and prepare structured deposit return letters.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">How the Workflow Helps You</h2>
        <ul className="list-disc ps-5 space-y-1.5">
          <li>
            <Link href="/agreement" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Tenancy Agreement Review
            </Link>{" "}
            — AI-assisted analysis highlights deposit, notice period, and repair clauses for review in plain English and Urdu.
          </li>
          <li>
            <Link href="/inspect" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Move-In Photo Documentation
            </Link>{" "}
            — Record room-by-room photos with timestamps and voice notes so pre-existing wear is documented.
          </li>
          <li>
            <Link href="/moveout" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Move-Out Comparison
            </Link>{" "}
            — Compare move-out photos against your move-in record to distinguish normal wear and tear from damage.
          </li>
          <li>
            <Link href="/letter" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Deposit Return Demand Letter
            </Link>{" "}
            — Generate a structured draft demand letter ready to review, print, or share.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">Applicable Pakistani Tenancy Laws &amp; Limitations</h2>
        <p>
          Rental rules in Pakistan vary by province and territory, including the{" "}
          <strong>Punjab Rented Premises Act 2009</strong>, the{" "}
          <strong>Sindh Rented Premises Ordinance 1979</strong>, and the{" "}
          <strong>Islamabad Rent Restriction Ordinance 2001</strong>. Kiraya Guard provides AI-analyzed
          summaries and timestamped user uploads for informational and record-keeping purposes only—it does
          not provide independent third-party verification or legal advice. Always verify statutory requirements
          with a qualified advocate.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This is a template for informational purposes. Consult with a qualified attorney for legal advice specific
        to your situation. See our{" "}
        <Link href="/terms" className="underline hover:text-[var(--ink-primary)]">Terms of Service</Link>,{" "}
        <Link href="/privacy" className="underline hover:text-[var(--ink-primary)]">Privacy Policy</Link>, and{" "}
        <Link href="/cookies" className="underline hover:text-[var(--ink-primary)]">Cookie Notice</Link>.
      </p>
    </div>
  );
}
