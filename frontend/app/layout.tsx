import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import { IntlProviderWrapper } from "@/components/IntlProviderWrapper";
import { AppHeader } from "@/components/AppHeader";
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
          <main className="flex-1">{children}</main>
        </IntlProviderWrapper>
      </body>
    </html>
  );
}
