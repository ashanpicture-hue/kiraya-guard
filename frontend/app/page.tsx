import type { Metadata } from "next";
import { HomeClient } from "@/components/HomeClient";
import enMessages from "@/messages/en.json";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: enMessages.faq1Q,
      acceptedAnswer: {
        "@type": "Answer",
        text: enMessages.faq1A,
      },
    },
    {
      "@type": "Question",
      name: enMessages.faq2Q,
      acceptedAnswer: {
        "@type": "Answer",
        text: enMessages.faq2A,
      },
    },
    {
      "@type": "Question",
      name: enMessages.faq3Q,
      acceptedAnswer: {
        "@type": "Answer",
        text: enMessages.faq3A,
      },
    },
    {
      "@type": "Question",
      name: enMessages.faq4Q,
      acceptedAnswer: {
        "@type": "Answer",
        text: enMessages.faq4A,
      },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HomeClient />
    </>
  );
}
