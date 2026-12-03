import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms of Use and legal disclaimer for Kiraya Guard, an AI-assisted rental documentation and deposit protection platform for Pakistan.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Use | Kiraya Guard",
    description:
      "Terms of Use and informational tool disclaimer for Kiraya Guard.",
    url: "/terms",
  },
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-sm text-[var(--ink-primary)] leading-relaxed">
      <div className="space-y-1">
        <Link href="/" className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline">
          ← Back to Kiraya Guard
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p className="text-xs text-[var(--ink-muted)]">Last revised: December 2026</p>
      </div>

      <div
        role="note"
        className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 text-xs sm:text-sm text-amber-950 space-y-1.5"
      >
        <div className="font-bold uppercase tracking-wide text-xs">
          Important Legal Notice — Informational Tool Only, Not Legal Advice
        </div>
        <p>
          Kiraya Guard is an automated, informational documentation software tool. We are <strong>not</strong> a
          law firm, advocate, mediator, arbitrator, rent controller, or government authority. Nothing on this
          platform constitutes legal advice, legal representation, or an attorney-client or fiduciary relationship.
          Always consult a qualified advocate before relying on any output in a tenancy dispute or Rent Tribunal
          proceeding.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold">1. Acceptance, Eligibility &amp; Electronic Contracting</h2>
        <p>
          By accessing or using Kiraya Guard (the &ldquo;Service&rdquo;), you agree to be bound by these Terms of
          Service and our{" "}
          <Link href="/privacy" className="underline text-[var(--accent-emerald)]">
            Privacy Policy
          </Link>
          . You represent that you are at least 18 years old and legally capable of entering into a binding
          agreement. Consistent with the <strong>Electronic Transactions Ordinance, 2002 (Pakistan)</strong>, your
          electronic acceptance of these Terms constitutes a valid and binding agreement.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">2. Nature of AI Outputs &amp; No Independent Verification</h2>
        <p>
          Agreement clause highlights, Urdu/English translations, room defect classifications, wear-and-tear
          assessments, and demand letter drafts are generated probabilistically by third-party artificial
          intelligence models. AI outputs may contain inaccuracies, omissions, misinterpretations, or outdated
          statutory references.
        </p>
        <ul className="list-disc ps-5 space-y-1 text-[var(--ink-muted)]">
          <li>
            <strong>Not Independently Verified:</strong> Timestamped photographs and AI analyses reflect only the
            files and inputs you upload. Kiraya Guard does not independently inspect properties, authenticate
            documents, or certify evidence for admissibility in court.
          </li>
          <li>
            <strong>User Verification Duty:</strong> You are solely responsible for verifying all rent figures,
            deposit amounts, dates, property addresses, and provincial statutes (such as the Punjab Rented Premises
            Act 2009, Sindh Rented Premises Ordinance 1979, or Islamabad Rent Restriction Ordinance 2001) before
            sending or relying on any document.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">3. Acceptable Use &amp; Compliance with Law (PECA 2016)</h2>
        <p>
          You represent that you own or have lawful authorization to upload every tenancy agreement, photograph,
          and voice recording submitted to the Service. You agree <strong>not</strong> to:
        </p>
        <ul className="list-disc ps-5 space-y-1 text-[var(--ink-muted)]">
          <li>Upload third-party personal data, CNIC numbers, or private images without lawful authority or consent.</li>
          <li>Fabricate, tamper with, or misrepresent evidence, or use the Service for harassment, extortion, or defamation.</li>
          <li>Attempt unauthorized access, scraping, reverse-engineering, or automated abuse in violation of the <strong>Prevention of Electronic Crimes Act, 2016 (PECA)</strong> (as amended).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">4. Third-Party Disputes &amp; Landlord Acknowledgment Links</h2>
        <p>
          Kiraya Guard is strictly a neutral software provider and is <strong>not</strong> a party to any lease,
          tenancy agreement, or security deposit arrangement. Shared acknowledgment links are provided solely as a
          record-keeping convenience; we do not verify the identity, authority, or signature validity of any person
          who accesses or responds to a shared link. You agree not to name or join Kiraya Guard or its operators in
          any landlord-tenant dispute, tribunal filing, or civil claim.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">5. Disclaimer of Warranties</h2>
        <p className="uppercase text-xs text-[var(--ink-muted)] leading-relaxed">
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE SERVICE AND ALL AI-GENERATED OUTPUTS ARE PROVIDED
          &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED,
          INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, LEGAL SUFFICIENCY,
          EVIDENTIARY ADMISSIBILITY, ACCURACY, OR NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE
          UNINTERRUPTED, ERROR-FREE, OR FREE OF HARMFUL COMPONENTS.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">6. Limitation of Liability</h2>
        <p className="uppercase text-xs text-[var(--ink-muted)] leading-relaxed">
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL KIRAYA GUARD, ITS DEVELOPERS, CONTRIBUTORS, OR
          OPERATORS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES,
          OR ANY LOSS OF SECURITY DEPOSIT, RENT, PROPERTY, DATA, GOODWILL, OR LEGAL CLAIMS ARISING FROM YOUR USE OF
          OR INABILITY TO USE THE SERVICE. OUR AGGREGATE LIABILITY FOR ALL CLAIMS SHALL NOT EXCEED THE GREATER OF
          PKR 10,000 (OR USD $35) OR THE FEES ACTUALLY PAID BY YOU TO US IN THE SIX (6) MONTHS PRECEDING THE CLAIM.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">7. Indemnification</h2>
        <p>
          You agree to defend, indemnify, and hold harmless Kiraya Guard and its developers, contributors, and
          affiliates from and against any claims, demands, damages, penalties, or reasonable legal fees arising out
          of: (a) your use or misuse of the Service or any generated demand letter; (b) any dispute between you and a
          landlord, tenant, broker, or third party; (c) content you upload; or (d) your breach of these Terms or
          applicable law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold">8. Governing Law, Time Limit &amp; Modifications</h2>
        <p>
          These Terms are governed by the laws of the Islamic Republic of Pakistan, without regard to conflict-of-law
          principles. Any claim arising out of the Service must be brought within one (1) year after the cause of
          action accrues, on an individual basis only (not as a class or representative action). We may modify or
          discontinue the Service or update these Terms at any time; continued use constitutes acceptance.
        </p>
      </section>

      <p className="text-xs text-[var(--ink-muted)] pt-4 border-t border-[var(--border-hairline)]">
        This is a template for informational purposes. Consult with a qualified attorney for legal advice specific
        to your situation.
      </p>
    </div>
  );
}
