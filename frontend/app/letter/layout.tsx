import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Deposit Return Demand Letter Generator — English & Urdu",
  description:
    "Generate, customize, and print or share a formal security deposit return demand letter in English or Urdu backed by your inspection evidence.",
  alternates: {
    canonical: "/letter",
  },
  openGraph: {
    title: "Deposit Return Demand Letter Generator | Kiraya Guard",
    description:
      "Draft a structured security deposit refund notice in English or Urdu ready to print as PDF or share with your landlord.",
    url: "/letter",
  },
};

const letterJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Deposit Return Demand Letter Generator",
  url: "https://kirayaguard.ashanpicture.workers.dev/letter",
  description:
    "Generate formal English and Urdu security deposit refund demand letters backed by your inspection evidence.",
  isPartOf: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
  },
  mainEntity: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#software",
  },
};

export default function LetterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(letterJsonLd) }}
      />
      {children}
      <aside
        aria-label="About deposit demand letters"
        className="max-w-4xl mx-auto px-4 pb-10 pt-2 text-xs text-[var(--ink-muted)] leading-relaxed space-y-2 border-t border-[var(--border-hairline)] print:hidden"
      >
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Preparing your security deposit demand letter
        </h2>
        <p>
          Fill in your property address, payment deadline, preferred refund method (bank transfer,
          Easypaisa, or cash), and signature to complete your formal notice. You can edit the draft
          directly, print or save it as a PDF, or share it via WhatsApp. Kiraya Guard provides
          documentation templates only and is not legal advice.
        </p>
      </aside>
    </>
  );
}
