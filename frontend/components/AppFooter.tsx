"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { FadeContent } from "@/components/FadeContent";

export function AppFooter() {
  const t = useTranslations();

  return (
    <footer
      aria-label="Site footer"
      className="relative overflow-hidden bg-[#161b18] text-[#f4f1ea] border-t border-[#2a312d] pt-12 sm:pt-16 pb-20 sm:pb-0 print:hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Top Row: Display Prompt (Left) + 2-Column Monospace Links (Right) */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-10 lg:gap-16">
          <div className="max-w-sm space-y-3 text-start">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.1] text-[#f4f1ea]">
              {t("footerPrompt")}
            </h2>
            <p className="text-xs sm:text-sm text-[#9aa39e] leading-relaxed">
              {t("footerDisclaimer")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-14 text-xs font-mono uppercase tracking-wider text-start">
            <nav aria-label={t("footerToolsHeading")} className="space-y-3">
              <div className="text-[#88918c] font-semibold">
                {t("footerToolsHeading")}:
              </div>
              <ul className="space-y-1.5 text-[#c7ceca]">
                <li>
                  <Link
                    href="/agreement"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("agreement")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/inspect"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("inspect")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/moveout"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("moveout")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/letter"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("letter")}
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label={t("footerLegalHeading")} className="space-y-3">
              <div className="text-[#88918c] font-semibold">
                {t("footerLegalHeading")}:
              </div>
              <ul className="space-y-1.5 text-[#c7ceca]">
                <li>
                  <Link
                    href="/about"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("footerAbout")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("footerTerms")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("footerPrivacy")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cookies"
                    className="inline-block py-1 hover:text-white transition-colors focus-visible:outline-white"
                  >
                    {t("footerCookies")}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Generous Editorial Breathing Room */}
        <div className="h-16 sm:h-28 lg:h-36" aria-hidden="true" />
      </div>

      {/* Monumental Edge-to-Edge Watermark Wordmark */}
      <FadeContent
        aria-hidden="true"
        duration={700}
        delay={80}
        yOffset={14}
        threshold={0.05}
        className="w-full select-none pointer-events-none px-2 sm:px-4 -mb-2 sm:-mb-4"
      >
        <svg
          viewBox="0 0 1200 185"
          className="w-full h-auto block text-[#232925]"
          preserveAspectRatio="xMidYMax meet"
        >
          <text
            x="50%"
            y="168"
            textAnchor="middle"
            fill="currentColor"
            fontSize="176"
            fontWeight="800"
            letterSpacing="-0.05em"
            fontFamily="inherit"
          >
            KIRAYA GUARD
          </text>
        </svg>
      </FadeContent>
    </footer>
  );
}
