import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import { IntlProviderWrapper } from "@/components/IntlProviderWrapper";
import { AppHeader } from "@/components/AppHeader";
import { CookieConsent } from "@/components/cookie-consent";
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
  title: "Kiraya Guard",
  description: "Security deposit protection for Pakistani tenants",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <body className={`${plusJakarta.className} ${notoNastaliq.className} antialiased min-h-screen flex flex-col`}>
        <IntlProviderWrapper>
          <AppHeader />
          <main className="flex-1 pb-20 sm:pb-0">{children}</main>
          <footer className="border-t border-[var(--border-hairline)] bg-[#fbf9f5] py-4 px-4 text-center text-xs text-[var(--ink-muted)] pb-24 sm:pb-4 print:hidden">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span>Kiraya Guard — Informational tool only, not legal advice.</span>
              <nav className="flex items-center gap-4" aria-label="Legal">
                <a href="/terms" className="hover:text-[var(--ink-primary)] underline-offset-2 hover:underline">Terms of Use</a>
                <a href="/privacy" className="hover:text-[var(--ink-primary)] underline-offset-2 hover:underline">Privacy Policy</a>
                <a href="/cookies" className="hover:text-[var(--ink-primary)] underline-offset-2 hover:underline">Cookies</a>
              </nav>
            </div>
          </footer>
          <CookieConsent variant="small" learnMoreHref="/cookies" />
        </IntlProviderWrapper>
      </body>
    </html>
  );
}
