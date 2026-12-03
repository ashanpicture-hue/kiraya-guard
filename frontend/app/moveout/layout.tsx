import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Move-Out Condition Comparison — Dispute Unfair Deductions",
  description:
    "Compare move-out room photos against your move-in inspection record to separate normal wear and tear from actual damage and protect your deposit.",
  alternates: {
    canonical: "/moveout",
  },
  openGraph: {
    title: "Move-Out Condition Comparison | Kiraya Guard",
    description:
      "Compare move-in vs move-out room condition with AI-assisted defect comparison to dispute unfair security deposit deductions.",
    url: "/moveout",
  },
};

const moveoutJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Move-Out Condition Comparison",
  url: "https://kirayaguard.ashanpicture.workers.dev/moveout",
  description:
    "Compare move-out photos against your move-in record to separate normal wear and tear from actual damage.",
  isPartOf: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
  },
  mainEntity: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#software",
  },
};

export default function MoveoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(moveoutJsonLd) }}
      />
      {children}
      <aside
        aria-label="About move-out comparison"
        className="max-w-2xl mx-auto px-4 pb-10 pt-2 text-xs text-[var(--ink-muted)] leading-relaxed space-y-2 border-t border-[var(--border-hairline)]"
      >
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Separating normal wear and tear from chargeable damage
        </h2>
        <p>
          Select your saved move-in room or upload move-in and move-out photos side by side. Kiraya
          Guard highlights new issues versus pre-existing wear so you can document fair handover
          conditions and prepare a deposit refund request if needed.
        </p>
      </aside>
    </>
  );
}
