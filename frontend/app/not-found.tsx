"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  Compass,
  HomeIcon,
  FileText,
  Camera,
  ArrowLeftRight,
} from "@/components/icons";

export default function NotFound() {
  const t = useTranslations();

  return (
    <div className="min-h-[68dvh] flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-4">
          <div
            className="h-12 w-12 rounded-2xl bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <Compass className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent-brass)]">
              404
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
              {t("notFoundTitle")}
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-[55ch]">
              {t("notFoundDesc")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-5 min-h-[44px] text-sm font-semibold text-white hover:bg-[var(--accent-emerald-hover)] active:scale-[0.98] transition-all shadow-sm"
          >
            <HomeIcon className="h-4 w-4" aria-hidden="true" />
            <span>{t("backToHome")}</span>
          </Link>
        </div>

        <nav
          aria-label="Main sections"
          className="border-t border-[var(--border-hairline)] pt-4 space-y-2.5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {t("orJumpToSection")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Link
              href="/agreement"
              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-3.5 min-h-[44px] text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)]/40 transition-colors"
            >
              <FileText className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
              <span>{t("agreement")}</span>
            </Link>
            <Link
              href="/inspect"
              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-3.5 min-h-[44px] text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)]/40 transition-colors"
            >
              <Camera className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
              <span>{t("inspect")}</span>
            </Link>
            <Link
              href="/moveout"
              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-3.5 min-h-[44px] text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)]/40 transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
              <span>{t("moveout")}</span>
            </Link>
          </div>
        </nav>
      </section>
    </div>
  );
}
