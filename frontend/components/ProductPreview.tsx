"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { FileText, Camera, ArrowLeftRight, ArrowRight } from "@/components/icons";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { FadeContent } from "@/components/FadeContent";

export function ProductPreview() {
  const t = useTranslations();

  return (
    <FadeContent delay={60} yOffset={12}>
      <section aria-labelledby="product-preview-heading" className="space-y-5">
        <div className="space-y-2">
          <h2
            id="product-preview-heading"
            className="text-xl sm:text-2xl font-bold tracking-tight rtl:tracking-normal text-[var(--ink-primary)] leading-snug rtl:leading-[2.1]"
          >
            {t("previewHeading")}
          </h2>
          <p className="text-sm text-[var(--ink-muted)] max-w-[60ch] leading-relaxed rtl:leading-[2.0]">
            {t("previewSubheading")}
          </p>
        </div>

        <Tabs defaultValue="agreement" className="gap-5">
          <TabsList>
            <TabsTrigger value="agreement">
              <FileText className="size-4 text-[var(--accent-emerald)] group-data-[state=active]:text-white" aria-hidden="true" />
              <span>{t("agreement")}</span>
            </TabsTrigger>
            <TabsTrigger value="inspection">
              <Camera className="size-4 text-[var(--accent-emerald)] group-data-[state=active]:text-white" aria-hidden="true" />
              <span>{t("previewTabInspection")}</span>
            </TabsTrigger>
            <TabsTrigger value="moveout">
              <ArrowLeftRight className="size-4 text-[var(--accent-emerald)] group-data-[state=active]:text-white" aria-hidden="true" />
              <span>{t("moveout")}</span>
            </TabsTrigger>
          </TabsList>

          {/* Agreement Preview */}
          <TabsContent value="agreement">
            <div className="grid lg:grid-cols-12 gap-6 items-center rounded-2xl border border-[var(--border-hairline)] bg-white p-5 sm:p-6 shadow-sm">
              <div className="lg:col-span-5 space-y-3">
                <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#0f3d2e]">
                  {t("previewAgreementBadge")}
                </span>
                <h3 className="text-lg font-bold text-[var(--ink-primary)]">
                  {t("previewAgreementTitle")}
                </h3>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  {t("previewAgreementDesc")}
                </p>
                <Link
                  href="/agreement"
                  className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--accent-emerald)] hover:underline underline-offset-4 pt-1"
                >
                  <span>{t("previewAgreementCta")}</span>
                  <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    {t("sampleAnalysisLabel")}
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {t("reviewNeededBadge")}
                  </span>
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div className="text-[var(--ink-muted)]">{t("rent")}</div>
                    <div className="font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">{t("sampleRentValue")}</div>
                  </div>
                  <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div className="text-[var(--ink-muted)]">{t("deposit")}</div>
                    <div className="font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">{t("sampleDepositValue")}</div>
                  </div>
                  <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div className="text-[var(--ink-muted)]">{t("noticePeriod")}</div>
                    <div className="font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">{t("sampleNoticeValue")}</div>
                  </div>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-1">
                  <div className="font-bold text-amber-900">{t("exampleFlaggedClause")}</div>
                  <p className="text-[var(--ink-primary)] leading-relaxed rtl:leading-[1.95]">
                    {t("samplePreviewClauseQuote")}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Inspection Preview */}
          <TabsContent value="inspection">
            <div className="grid lg:grid-cols-12 gap-6 items-center rounded-2xl border border-[var(--border-hairline)] bg-white p-5 sm:p-6 shadow-sm">
              <div className="lg:col-span-5 space-y-3">
                <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#0f3d2e]">
                  {t("previewInspectBadge")}
                </span>
                <h3 className="text-lg font-bold text-[var(--ink-primary)]">
                  {t("previewInspectTitle")}
                </h3>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  {t("previewInspectDesc")}
                </p>
                <Link
                  href="/inspect"
                  className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--accent-emerald)] hover:underline underline-offset-4 pt-1"
                >
                  <span>{t("previewInspectCta")}</span>
                  <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5 text-xs">
                  <span className="font-semibold text-[var(--ink-primary)]">{t("sampleRoomHeader")}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{t("photosWithTimestamps")}</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div>
                      <div className="font-semibold text-[var(--ink-primary)]">{t("sampleDefect1Title")}</div>
                      <div dir="ltr" className="text-[var(--ink-muted)] font-mono text-[11px]">{t("sampleDefect1Meta")}</div>
                    </div>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      {t("medium")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div>
                      <div className="font-semibold text-[var(--ink-primary)]">{t("sampleDefect2Title")}</div>
                      <div dir="ltr" className="text-[var(--ink-muted)] font-mono text-[11px]">{t("sampleDefect2Meta")}</div>
                    </div>
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                      {t("low")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Move-out Preview */}
          <TabsContent value="moveout">
            <div className="grid lg:grid-cols-12 gap-6 items-center rounded-2xl border border-[var(--border-hairline)] bg-white p-5 sm:p-6 shadow-sm">
              <div className="lg:col-span-5 space-y-3">
                <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                  {t("previewMoveoutBadge")}
                </span>
                <h3 className="text-lg font-bold text-[var(--ink-primary)]">
                  {t("previewMoveoutTitle")}
                </h3>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  {t("previewMoveoutDesc")}
                </p>
                <Link
                  href="/moveout"
                  className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--accent-emerald)] hover:underline underline-offset-4 pt-1"
                >
                  <span>{t("previewMoveoutCta")}</span>
                  <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5 text-xs">
                  <span className="font-semibold text-[var(--ink-primary)]">{t("differences")}</span>
                  <span className="font-mono text-[var(--accent-emerald)] font-semibold">{t("normalWear")}</span>
                </div>
                <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink-primary)]">{t("sampleMoveoutItemTitle")}</span>
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-[#0f3d2e] shrink-0">
                      {t("normalWear")}
                    </span>
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed rtl:leading-[1.95]">
                    {t("sampleMoveoutItemDesc")}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </FadeContent>
  );
}
