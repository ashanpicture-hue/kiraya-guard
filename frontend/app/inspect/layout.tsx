import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Move-In Room Inspection — Timestamped Photo Evidence",
  description:
    "Document every room at move-in with timestamped photos, AI defect logs, and English or Urdu voice notes to protect your rental security deposit in Pakistan.",
  alternates: {
    canonical: "/inspect",
  },
  openGraph: {
    title: "Move-In Room Inspection | Kiraya Guard",
    description:
      "Capture timestamped room-by-room move-in photos and AI defect logs so pre-existing damage is documented before you move in.",
    url: "/inspect",
  },
};

const inspectJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Move-In Room Inspection",
  url: "https://kirayaguard.ashanpicture.workers.dev/inspect",
  description:
    "Capture timestamped room-by-room move-in photos and AI defect logs to protect your rental security deposit.",
  isPartOf: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
  },
  mainEntity: {
    "@id": "https://kirayaguard.ashanpicture.workers.dev/#software",
  },
};

export default function InspectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(inspectJsonLd) }}
      />
      {children}
    </>
  );
}
