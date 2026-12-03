"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FadeContent } from "@/components/FadeContent";
import { AiPromptBox } from "@/components/AiPromptBox";
import { ProductPreview } from "@/components/ProductPreview";
import { FaqSection } from "@/components/FaqSection";
import { CaseSummary } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

export function HomeClient() {
  const t = useTranslations();
  const [cases, setCases] = useState<CaseSummary[]>([]);

  useEffect(() => {
    const syncCases = () => {
      if (!getAccessToken()) {
        setCases([]);
        return;
      }
      try {
        const raw = localStorage.getItem("kg_cases");
        setCases(raw ? JSON.parse(raw) : []);
      } catch {
        setCases([]);
      }
    };
    syncCases();
    window.addEventListener("storage", syncCases);
    return () => window.removeEventListener("storage", syncCases);
  }, []);

  return (
    <div className="relative overflow-hidden">
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-14">
        {/* Hero — Asymmetric Split with Sample Analysis Card */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-4 text-center sm:text-start">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[var(--ink-primary)] leading-[1.15] rtl:leading-[1.95]">
              {t("heroTitle")}
            </h1>
            <p className="text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed rtl:leading-[2.0] max-w-xl">
              {t("heroSubtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link href="/agreement" className="inline-flex">
                <Button
                  type="button"
                  className="w-full sm:w-auto h-12 px-6 gap-2.5 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold text-base shadow-sm"
                >
                  <span>{t("reviewMyAgreement")}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/agreement?sample=1" className="inline-flex">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-5 rounded-xl border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] font-semibold text-sm"
                >
                  {t("exploreSampleReport")}
                </Button>
              </Link>
            </div>
          </div>

          {/* Sample Analysis Artifact */}
          <FadeContent className="lg:col-span-5" trigger="mount" delay={120} yOffset={12}>
            <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider rtl:tracking-normal text-[var(--ink-muted)]">
                    {t("heroCaseFileHeader")}
                  </div>
                  <div className="text-base font-bold text-[var(--ink-primary)] tabular-nums">
                    {t("heroCaseDeposit")}
                  </div>
                </div>
                <span className="inline-block rounded-md border border-[var(--accent-emerald)]/35 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-emerald)]">
                  {t("sampleAnalysisLabel")}
                </span>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-amber-900">
                    {t("exampleFlaggedClause")}
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {t("reviewNeededBadge")}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-primary)] leading-relaxed rtl:leading-[1.95]">
                  {t("heroCaseClauseQuote")}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] pt-1">
                <span>{t("photosWithTimestamps")}</span>
                <span dir="ltr" className="font-mono tabular-nums text-[var(--accent-emerald)] font-semibold">
                  EN / اردو
                </span>
              </div>
            </div>
          </FadeContent>
        </section>

        {/* Interactive Product Preview (Shadcn Tabs + Scroll Reveal) */}
        <ProductPreview />

        {/* Secondary Quick Rental Q&A (below showcase so it doesn't compete with Hero CTAs) */}
        <AiPromptBox />

        {/* FAQ Accordion */}
        <FaqSection />

        {/* Saved Records (only shown when signed-in user has records) */}
        {cases.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              {t("savedRecordsHeading")}
            </h2>
            <div className="grid gap-2">
              {cases.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`/ack/${c.id}`}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[var(--border-hairline)] bg-white hover:border-[var(--accent-emerald)]/40 text-sm font-medium text-[var(--ink-primary)]"
                >
                  <span>{c.title}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--ink-muted)] rtl:rotate-180" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
