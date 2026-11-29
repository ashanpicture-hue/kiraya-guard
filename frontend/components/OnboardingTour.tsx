"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  FileText,
  Camera,
  ArrowLeftRight,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "@/components/icons";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { cn } from "@/lib/utils";

type SituationId = "about_to_rent" | "already_renting" | "moving_out";

interface OnboardingTourProps {
  onComplete: () => void;
}

export function OnboardingTour({ onComplete }: OnboardingTourProps) {
  const t = useTranslations();
  const router = useRouter();
  const { dir } = useAppLocale();
  const [selected, setSelected] = useState<SituationId | null>(null);

  const options: {
    id: SituationId;
    title: string;
    desc: string;
    preview: string;
    cta: string;
    href: string;
    icon: typeof FileText;
  }[] = [
    {
      id: "about_to_rent",
      title: t("sitAboutToRentTitle"),
      desc: t("sitAboutToRentDesc"),
      preview: t("sitAboutToRentPreview"),
      cta: t("sitAboutToRentCta"),
      href: "/agreement",
      icon: FileText,
    },
    {
      id: "already_renting",
      title: t("sitAlreadyRentingTitle"),
      desc: t("sitAlreadyRentingDesc"),
      preview: t("sitAlreadyRentingPreview"),
      cta: t("sitAlreadyRentingCta"),
      href: "/inspect",
      icon: Camera,
    },
    {
      id: "moving_out",
      title: t("sitMovingOutTitle"),
      desc: t("sitMovingOutDesc"),
      preview: t("sitMovingOutPreview"),
      cta: t("sitMovingOutCta"),
      href: "/moveout",
      icon: ArrowLeftRight,
    },
  ];

  const ForwardArrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const chosenOption = options.find((o) => o.id === selected) || null;

  const handleContinue = () => {
    if (!chosenOption) return;
    try {
      localStorage.setItem("kg_situation", chosenOption.id);
    } catch {}
    onComplete();
    router.push(chosenOption.href);
  };

  return (
    <section
      aria-label={t("onboardJourneyTitle")}
      className="kg-animate-pop relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-7 shadow-sm space-y-5"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold text-[var(--accent-brass)] tracking-wide">
          {t("onboardingStepOf")}
        </span>
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
        >
          {t("onboardingSkip")}
        </button>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
          {t("onboardJourneyTitle")}
        </h2>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          {t("onboardJourneySubtitle")}
        </p>
      </div>

      <div className="grid gap-3" role="radiogroup" aria-label={t("onboardJourneyTitle")}>
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelected(opt.id)}
              className={cn(
                "kg-press w-full text-start flex items-start gap-3.5 p-4 rounded-xl border-2 transition-all cursor-pointer min-h-[76px]",
                isSelected
                  ? "border-[var(--accent-emerald)] bg-emerald-50/80 shadow-sm"
                  : "border-[var(--border-hairline)] bg-white hover:border-[var(--accent-emerald)]/40 hover:bg-[#fbf9f5]"
              )}
            >
              <div
                className={cn(
                  "h-10 w-10 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                  isSelected
                    ? "bg-[var(--accent-emerald)] text-white"
                    : "bg-[#f3efe6] text-[var(--accent-emerald)]"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1 space-y-0.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm sm:text-base text-[var(--ink-primary)]">
                    {opt.title}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-emerald)] shrink-0">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {t("sitSelectedLabel")}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  {opt.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {chosenOption && (
        <div className="kg-animate-pop rounded-xl border border-[var(--accent-emerald)]/25 bg-emerald-50/50 px-4 py-3 text-xs sm:text-sm text-[var(--accent-emerald)] font-medium">
          {chosenOption.preview}
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={!chosenOption}
          onClick={handleContinue}
          className={cn(
            "kg-press inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl text-sm font-semibold transition-all w-full sm:w-auto",
            chosenOption
              ? "bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-white shadow-sm cursor-pointer"
              : "bg-[var(--border-hairline)] text-[var(--ink-muted)] cursor-not-allowed opacity-70"
          )}
        >
          <span>{chosenOption ? chosenOption.cta : t("onboardingContinue")}</span>
          <ForwardArrow className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
