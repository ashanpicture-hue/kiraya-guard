"use client";

import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl font-bold">Terms of Use</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: November 2026</p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
        <div className="font-bold uppercase tracking-wide">Important Legal Notice — Not Legal Advice</div>
        <p>
          Kiraya Guard is an informational and documentation tool powered by artificial intelligence.
          Nothing on this site constitutes legal advice, nor does it create an attorney-client relationship.
          Always consult a qualified advocate or legal professional before acting on any analysis,
          inspection report, or demand letter.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. Acceptance of Terms</h2>
        <p>
          By accessing or using Kiraya Guard (the &ldquo;Site&rdquo;), you agree to be bound by these Terms of Use.
          You must be at least 18 years old to use the Site. If you do not agree to these Terms, do not use the Site.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. AI-Generated Outputs &amp; Accuracy</h2>
        <p>
          Agreement reviews, clause risk flags, Urdu translations, defect classifications, and demand letter drafts
          are generated automatically by AI models. AI outputs may contain errors, omissions, or outdated legal
          citations. You are solely responsible for verifying all dates, amounts, property addresses, statutory
          references (such as the Punjab Rented Premises Act 2009 or other provincial tenancy laws), and factual
          claims before relying on or sending any document.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">3. User Accounts &amp; Content</h2>
        <p>
          You are responsible for maintaining the confidentiality of your login credentials and for all activity
          under your account. You represent that you have the legal right to upload any tenancy agreement,
          photograph, or voice recording you submit, and that your submissions do not violate any third party&apos;s
          privacy or intellectual property rights.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">4. Disclaimer of Warranties</h2>
        <p className="uppercase text-xs text-[var(--ink-muted)]">
          THE SITE AND ALL AI OUTPUTS ARE PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES
          OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE,
          ACCURACY, OR NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SITE WILL BE UNINTERRUPTED, ERROR-FREE, OR SECURE.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">5. Limitation of Liability</h2>
        <p className="uppercase text-xs text-[var(--ink-muted)]">
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE DEVELOPERS AND OPERATORS OF KIRAYA GUARD SHALL NOT BE
          LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF DEPOSIT,
          RENT, DATA, OR PROFITS ARISING OUT OF YOUR USE OF OR INABILITY TO USE THE SITE. IN NO EVENT SHALL OUR TOTAL
          LIABILITY EXCEED THE GREATER OF USD $50 OR THE AMOUNT YOU PAID US IN THE SIX MONTHS PRECEDING THE CLAIM.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">6. Indemnification</h2>
        <p>
          You agree to defend, indemnify, and hold harmless Kiraya Guard and its developers, contributors, and
          affiliates from any claims, damages, losses, or legal fees arising out of (i) your use of the Site,
          (ii) any dispute between you and a landlord, tenant, or third party, or (iii) your violation of these Terms
          or any applicable law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">7. Landlord Acknowledgment &amp; Third-Party Interactions</h2>
        <p>
          Kiraya Guard is not a party to any tenancy agreement. Any acknowledgment link shared with a landlord or
          tenant is provided solely as a convenience for timestamped record-keeping. We do not verify the identity
          of parties who access a shared link.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">8. Changes &amp; Termination</h2>
        <p>
          We may modify, suspend, or discontinue the Site or update these Terms at any time without prior notice.
          Continued use of the Site after changes are posted constitutes acceptance of the updated Terms.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This document is adapted from open-source legal templates for informational purposes. Consult a qualified attorney for legal advice specific to your situation.
      </p>
    </div>
  );
}
