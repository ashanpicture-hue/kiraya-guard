"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  FileText,
  Camera,
  ArrowLeftRight,
  FileCheck2,
  ChevronLeft,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { ListenButton } from "@/components/ListenButton";
import { OnboardingTour } from "@/components/OnboardingTour";
import { AuroraBackdrop } from "@/components/MotionEffects";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { CaseSummary, getCases } from "@/lib/api";

type SituationId = "about_to_rent" | "already_renting" | "moving_out";

const SITUATION_NEXT: Record<
  SituationId,
  { href: string; titleKey: string; descKey: string; icon: typeof FileText }
> = {
  about_to_rent: {
    href: "/agreement",
    titleKey: "nextActionAboutToRent",
    descKey: "nextActionAboutToRentDesc",
    icon: FileText,
  },
  already_renting: {
    href: "/inspect",
    titleKey: "nextActionAlreadyRenting",
    descKey: "nextActionAlreadyRentingDesc",
    icon: Camera,
  },
  moving_out: {
    href: "/moveout",
    titleKey: "nextActionMovingOut",
    descKey: "nextActionMovingOutDesc",
    icon: ArrowLeftRight,
  },
};

export default function Home() {
  const t = useTranslations();
  const { dir } = useAppLocale();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [hasLetter, setHasLetter] = useState(false);
  const [micText, setMicText] = useState("");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [situation, setSituation] = useState<SituationId | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const onboardingRef = useRef<HTMLDivElement>(null);

  const openOnboarding = () => {
    setShowOnboarding(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        onboardingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  };

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    let localCases: CaseSummary[] = [];
    try {
      const onboarded = localStorage.getItem("kg_onboarded");
      const savedSituation = localStorage.getItem("kg_situation") as SituationId | null;
      if (!onboarded) {
        setShowOnboarding(true);
      } else if (savedSituation) {
        setSituation(savedSituation);
      }
      const stored = localStorage.getItem("kg_cases");
      if (stored) {
        localCases = JSON.parse(stored);
        setCases(localCases);
      }
      setHasLetter(!!localStorage.getItem("kg_letter"));
    } catch {}

    getCases()
      .then((res) => {
        const remote = res.cases || [];
        const seen = new Set<string>();
        const merged: CaseSummary[] = [];
        for (const item of [...remote, ...localCases]) {
          if (item?.id && !seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        setCases(merged);
      })
      .catch(() => {});
  }, []);

  const workflows = [
    { href: "/agreement", title: t("agreement"), description: t("step1Desc"), icon: FileText, step: "01" },
    { href: "/inspect", title: t("inspect"), description: t("step2Desc"), icon: Camera, step: "02" },
    { href: "/moveout", title: t("moveout"), description: t("step3Desc"), icon: ArrowLeftRight, step: "03" },
  ];

  const ForwardArrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  const completeOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem("kg_onboarded", "1");
      const saved = localStorage.getItem("kg_situation") as SituationId | null;
      if (saved) setSituation(saved);
    } catch {}
  };

  const nextAction = situation ? SITUATION_NEXT[situation] : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">

      {/* Hero */}
      <section className="kg-animate-enter relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--accent-emerald)] text-[#fbf9f5] p-6 sm:p-8 shadow-sm">
        <AuroraBackdrop />
        {/* Parallax background depth layers */}
        <div
          aria-hidden="true"
          style={{ transform: `translate3d(0, ${Math.min(scrollY * 0.22, 80)}px, 0)` }}
          className="pointer-events-none absolute -top-16 -end-16 h-56 w-56 rounded-full bg-[#e6c280]/15 blur-2xl will-change-transform"
        />
        <div
          aria-hidden="true"
          style={{ transform: `translate3d(0, ${Math.min(scrollY * -0.12, 40)}px, 0)` }}
          className="pointer-events-none absolute -bottom-20 -start-12 h-48 w-48 rounded-full bg-white/10 blur-xl will-change-transform"
        />
        <div
          style={{ transform: `translate3d(0, ${Math.min(scrollY * 0.05, 24)}px, 0)` }}
          className="relative space-y-4 will-change-transform"
        >
          <div className="space-y-3 max-w-xl">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#e6c280]">
              {t("appName")}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
              {t("tagline")}
            </h1>
            <p className="text-sm sm:text-base text-[#fbf9f5]/85 leading-relaxed">
              {t("heroBody")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={openOnboarding}
              className="kg-press inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#fbf9f5] text-[var(--accent-emerald)] text-sm font-bold shadow-sm hover:bg-[#e6c280] transition-colors cursor-pointer"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              {t("heroGetStarted")}
            </button>

            <button
              type="button"
              onClick={openOnboarding}
              className="kg-press inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl border border-white/30 bg-white/10 text-[#fbf9f5] text-sm font-semibold hover:bg-white/20 transition-colors cursor-pointer"
            >
              {t("heroHowItWorks")}
            </button>
          </div>

          {micText && (
            <div className="kg-animate-pop p-3 rounded-xl bg-white/10 border border-white/15 text-sm text-[#fbf9f5]">
              {micText}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 border-t border-white/15">
            <div className="relative shrink-0">
              <span
                aria-hidden="true"
                className="kg-pulse-ring absolute inset-0 rounded-full border-2 border-[#e6c280]/50 pointer-events-none"
              />
              <MicButton
                onResult={(transcript) => setMicText(transcript)}
                className="kg-press relative h-11 w-11 rounded-full bg-[#fbf9f5] text-[var(--accent-emerald)] hover:bg-[#e6c280] shadow-md transition-colors"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[#fbf9f5] font-semibold">
                {t("askKiraya")}
              </div>
              <p className="text-xs text-[#fbf9f5]/75 leading-snug">
                {t("askKirayaHint")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding — first-time only, dismissed and remembered */}
      <div ref={onboardingRef} className="scroll-mt-20">
        {showOnboarding && <OnboardingTour onComplete={completeOnboarding} />}
      </div>

      {/* Personalized next action — only shown after onboarding is complete */}
      {!showOnboarding && nextAction && (() => {
        const Icon = nextAction.icon;
        return (
          <section aria-label={t("nextActionTitle")} className="kg-animate-pop">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-brass)]">
                {t("nextActionTitle")}
              </h2>
              <button
                type="button"
                onClick={() => setShowOnboarding(true)}
                className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--accent-emerald)] transition-colors min-h-[36px] px-2 cursor-pointer"
              >
                {t("howItWorks")}
              </button>
            </div>
            <Link
              href={nextAction.href}
              className="kg-press group flex items-center gap-4 p-5 rounded-xl border border-[var(--accent-emerald)]/30 bg-emerald-50/40 hover:border-[var(--accent-emerald)] hover:shadow-md transition-all"
            >
              <div className="h-12 w-12 shrink-0 rounded-xl bg-[var(--accent-emerald)] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-base text-[var(--ink-primary)]">
                  {t(nextAction.titleKey as Parameters<typeof t>[0])}
                </div>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-0.5">
                  {t(nextAction.descKey as Parameters<typeof t>[0])}
                </p>
              </div>
              <ForwardArrow className="h-5 w-5 text-[var(--accent-emerald)] shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
            </Link>
          </section>
        );
      })()}

      {/* For new visitors: compact non-competing overview of what happens after onboarding.
          For returning visitors: interactive 3-Step Protection Journey cards. */}
      {showOnboarding ? (
        <section className="space-y-3" aria-label={t("afterOnboardingTitle")}>
          <h2 className="text-sm font-semibold text-[var(--ink-muted)]">
            {t("afterOnboardingTitle")}
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {workflows.map((wf) => {
              const Icon = wf.icon;
              return (
                <div
                  key={wf.href}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-9 w-9 rounded-lg bg-[#f3efe6] text-[var(--accent-emerald)] flex items-center justify-center">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-mono font-semibold text-[var(--accent-brass)]">
                      {wf.step}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-[var(--ink-primary)]">
                    {wf.title}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {wf.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--ink-muted)]">
              {t("guideTitle")}
            </h2>
            {!nextAction && (
              <button
                type="button"
                onClick={openOnboarding}
                className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline min-h-[36px] px-2 cursor-pointer"
              >
                {t("howItWorks")}
              </button>
            )}
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {workflows.map((wf, idx) => {
              const Icon = wf.icon;
              return (
                <Link
                  key={wf.href}
                  href={wf.href}
                  style={{ animationDelay: `${(idx + 1) * 70}ms` }}
                  className="kg-animate-enter kg-press group relative flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-white p-5 min-h-[160px] hover:border-[var(--accent-emerald)] hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-11 w-11 rounded-lg bg-[#f3efe6] text-[var(--accent-emerald)] flex items-center justify-center group-hover:bg-[var(--accent-emerald)] group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-mono font-semibold text-[var(--accent-brass)]">
                      {wf.step}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-[var(--ink-primary)]">
                      {wf.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {wf.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {hasLetter && (
            <Link href="/letter" className="block">
              <Button className="w-full min-h-[48px] rounded-xl border border-[var(--accent-brass)]/40 bg-[#fdf8ee] text-[var(--ink-primary)] hover:bg-[#f7ecd6] flex items-center justify-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[var(--accent-brass)]" aria-hidden="true" />
                <span>{t("letterTitle")}</span>
              </Button>
            </Link>
          )}
        </section>
      )}

      {/* Rental Records */}
      <section className="space-y-3" aria-label={t("rentalRecordsTitle")}>
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
          <h2 className="text-sm font-semibold text-[var(--ink-muted)]">
            {t("rentalRecordsTitle")}
            {cases.length > 0 && (
              <span className="ms-2 text-xs font-normal text-[var(--ink-muted)]/60">
                ({cases.length})
              </span>
            )}
          </h2>
        </div>

        {cases.length > 0 ? (
          <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-white overflow-hidden">
            {cases.map((c) => (
              <Link
                key={c.id}
                href={`/ack/${c.id}`}
                className="flex items-center justify-between p-4 hover:bg-[#fbf9f5] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ListenButton
                    text={c.title}
                    className="h-9 w-9 rounded-full shrink-0 border border-[var(--border-hairline)] bg-[#fbf9f5]"
                  />
                  <span className="font-medium text-sm text-[var(--ink-primary)] truncate">
                    {c.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {c.acknowledged && (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                      {t("acknowledged")}
                    </span>
                  )}
                  <ChevronLeft className="h-4 w-4 text-[var(--ink-muted)] ltr:rotate-180" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-white/60 px-6 py-10 flex flex-col items-center text-center gap-4">
            <div className="h-12 w-12 rounded-full bg-[#f3efe6] flex items-center justify-center">
              <FileText className="h-5 w-5 text-[var(--accent-emerald)]" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <p className="font-semibold text-[var(--ink-primary)] text-sm">
                {t("noCasesHeading")}
              </p>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                {t("noCasesDesc")}
              </p>
            </div>
            {!showOnboarding && (
              <button
                type="button"
                onClick={openOnboarding}
                className="kg-press inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                {t("noCasesCta")}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Compact Trust Section */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-white p-5 sm:p-6 space-y-4" aria-label={t("trustTitle")}>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            {t("trustTitle")}
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { title: t("trust1Title"), desc: t("trust1Desc") },
            { title: t("trust2Title"), desc: t("trust2Desc") },
            { title: t("trust3Title"), desc: t("trust3Desc") },
            { title: t("trust4Title"), desc: t("trust4Desc") },
          ].map((item) => (
            <div key={item.title} className="rounded-xl bg-[#fbf9f5] border border-[var(--border-hairline)] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                {item.title}
              </div>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
