import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import { IntlProviderWrapper } from "@/components/IntlProviderWrapper";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import "./globals.css";

const notoNastaliq = Noto_Nastaliq_Urdu({
  weight: ["400", "700"],
  style: "normal",
  subsets: ["arabic"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://kirayaguard.ashanpicture.workers.dev"),
  title: {
    default: "Kiraya Guard — Protect Your Rental Deposit in Pakistan",
    template: "%s | Kiraya Guard",
  },
  description:
    "AI-powered tenancy agreement review, timestamped room inspection, move-out comparison, and deposit demand letter generator for Pakistani tenants in English and Urdu.",
  alternates: {
    canonical: "./",
  },
  verification: {
    google: "liljXGH72TR8dMjY-38gE-fcLAqsm8Tblh-MqtxCuKg",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: "https://kirayaguard.ashanpicture.workers.dev",
    siteName: "Kiraya Guard",
    title: "Kiraya Guard — Protect Your Rental Deposit in Pakistan",
    description:
      "Review your rental agreement, document room condition, and claim your security deposit back with confidence.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Kiraya Guard — Bilingual Tenancy & Deposit Protection for Pakistan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kiraya Guard — Protect Your Rental Deposit in Pakistan",
    description:
      "AI-powered tenancy agreement review and room inspection for Pakistani tenants.",
    images: ["/opengraph-image"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://kirayaguard.ashanpicture.workers.dev/#organization",
      name: "Kiraya Guard",
      url: "https://kirayaguard.ashanpicture.workers.dev",
      logo: "https://kirayaguard.ashanpicture.workers.dev/icon.svg",
      description:
        "Security deposit protection and rental documentation platform for tenants in Pakistan.",
      areaServed: {
        "@type": "Country",
        name: "Pakistan",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://kirayaguard.ashanpicture.workers.dev/#website",
      url: "https://kirayaguard.ashanpicture.workers.dev",
      name: "Kiraya Guard",
      publisher: {
        "@id": "https://kirayaguard.ashanpicture.workers.dev/#organization",
      },
      inLanguage: ["en", "ur"],
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://kirayaguard.ashanpicture.workers.dev/#software",
      name: "Kiraya Guard",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web",
      url: "https://kirayaguard.ashanpicture.workers.dev",
      publisher: {
        "@id": "https://kirayaguard.ashanpicture.workers.dev/#organization",
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "PKR",
      },
      inLanguage: ["en", "ur"],
      featureList: [
        "AI Tenancy Agreement Clause Review in English and Urdu",
        "Timestamped Move-In Room Inspection",
        "Move-Out Condition Comparison",
        "Deposit Return Demand Letter Generator",
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${plusJakarta.className} ${notoNastaliq.className} antialiased min-h-[100dvh] flex flex-col`}>
        <IntlProviderWrapper>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-xl focus:bg-[var(--accent-emerald)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
          >
            Skip to main content
          </a>
          <AppHeader />
          <OfflineBanner />
          <main id="main-content" tabIndex={-1} className="flex-1 pb-20 sm:pb-0 outline-none">
            {children}
          </main>
          <AppFooter />
          <Toaster />
          <AnalyticsTracker />
        </IntlProviderWrapper>
      </body>
    </html>
  );
}
