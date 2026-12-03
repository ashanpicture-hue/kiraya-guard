import type { Metadata } from "next";
import { AgreementSeoAside } from "@/components/AgreementSeoAside";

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
      <AgreementSeoAside />
    </>
  );
}
