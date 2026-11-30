"use client";

import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl font-bold">About Kiraya Guard</h1>
        <p className="text-xs text-[var(--ink-muted)]">
          Security deposit protection and rental documentation for tenants in Pakistan.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">Why We Built Kiraya Guard</h2>
        <p>
          Tenants across Pakistan frequently lose their security deposits due to unclear rental agreements,
          unfair deductions for normal wear and tear, and missing move-in condition records. Kiraya Guard
          gives tenants a simple, bilingual (English and Urdu) workflow to review agreements, document
          every room with timestamped photos, and prepare evidence-backed deposit return letters.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">How the Workflow Protects You</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <Link href="/agreement" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Tenancy Agreement Review
            </Link>{" "}
            — Spot risky deposit, notice period, and repair clauses before you sign, with plain Urdu explanations.
          </li>
          <li>
            <Link href="/inspect" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Timestamped Move-In Inspection
            </Link>{" "}
            — Record room-by-room photos and voice notes so pre-existing damage is documented.
          </li>
          <li>
            <Link href="/moveout" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Move-Out Comparison
            </Link>{" "}
            — Compare move-out photos against your move-in record to separate normal wear and tear from actual damage.
          </li>
          <li>
            <Link href="/letter" className="font-semibold text-[var(--accent-emerald)] hover:underline">
              Deposit Return Demand Letter
            </Link>{" "}
            — Generate a structured demand letter ready to print or share.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">Applicable Pakistani Tenancy Laws</h2>
        <p>
          Rental rules in Pakistan vary by province and territory, including the{" "}
          <strong>Punjab Rented Premises Act 2009</strong>, the{" "}
          <strong>Sindh Rented Premises Ordinance 1979</strong>, and the{" "}
          <strong>Islamabad Rent Restriction Ordinance 2001</strong>. Kiraya Guard is an informational
          and documentation tool only—always verify local statutory requirements with a qualified advocate.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        Kiraya Guard — Informational tool only, not legal advice. See our{" "}
        <Link href="/terms" className="underline hover:text-[var(--ink-primary)]">Terms of Use</Link> and{" "}
        <Link href="/privacy" className="underline hover:text-[var(--ink-primary)]">Privacy Policy</Link>.
      </p>
    </div>
  );
}
