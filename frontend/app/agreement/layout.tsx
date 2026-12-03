import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tenancy Agreement Review — Spot Risky Rental Clauses",
  description:
    "Scan or paste your Pakistani rental agreement to flag unfair security deposit deductions, notice period traps, and repair clauses in English and Urdu.",
  alternates: {
    canonical: "/agreement",
  },
  openGraph: {
    title: "Tenancy Agreement Review | Kiraya Guard",
    description:
      "AI-assisted tenancy agreement review for Pakistani tenants under Punjab, Sindh, and Islamabad rent laws, in English and Urdu.",
    url: "/agreement",
  },
};

const agreementJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Tenancy Agreement Review",
  url: "https://kirayaguard.ashanpicture.workers.dev/agreement",
  description:
    "Scan or paste your Pakistani rental agreement to flag risky deposit, notice period, and repair clauses in English and Urdu.",
  isPartOf: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
  },
  mainEntity: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#software",
  },
};

export default function AgreementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(agreementJsonLd) }}
      />
      {children}
      <aside
        aria-label="About tenancy agreement review"
        className="max-w-2xl mx-auto px-4 pb-10 pt-2 text-xs text-[var(--ink-muted)] leading-relaxed space-y-2 border-t border-[var(--border-hairline)]"
      >
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          What Kiraya Guard checks in your rental agreement
        </h2>
        <p>
          Upload a photo, PDF, or pasted text of your tenancy contract to review security deposit
          refund timelines, lock-in and early termination penalties, landlord entry notice, and
          maintenance responsibilities under Pakistani provincial rent frameworks (including Punjab,
          Sindh, and Islamabad) with plain-language explanations in English and Urdu.
        </p>
      </aside>
    </>
  );
}
