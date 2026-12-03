"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "@/components/icons";

interface JourneyStepperProps {
  currentStep: 1 | 2 | 3;
  className?: string;
}

export function JourneyStepper({ currentStep, className }: JourneyStepperProps) {
  const t = useTranslations();
  const { dir } = useAppLocale();
  const arrow = dir === "rtl" ? "←" : "→";

  const steps = [
    { step: 1 as const, label: t("agreement"), href: "/agreement", num: dir === "rtl" ? "۱" : "01" },
    { step: 2 as const, label: t("inspect"), href: "/inspect", num: dir === "rtl" ? "۲" : "02" },
    { step: 3 as const, label: t("moveout"), href: "/moveout", num: dir === "rtl" ? "۳" : "03" },
  ];

  return (
    <nav aria-label="Protection journey" className={cn("flex items-center gap-2", className)}>
      {steps.map((s, idx) => {
        const isActive = s.step === currentStep;
        const isDone = s.step < currentStep;
        return (
          <div key={s.step} className="flex items-center gap-2 flex-1 min-w-0">
            <Link
              href={s.href}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors w-full min-w-0",
                isActive
                  ? "bg-[var(--accent-emerald)] text-white shadow-sm"
                  : isDone
                  ? "bg-emerald-50 text-[var(--accent-emerald)] border border-emerald-200"
                  : "bg-[#fbf9f5] text-[var(--ink-muted)] border border-[var(--border-hairline)] hover:text-[var(--ink-primary)]"
              )}
            >
              {isDone ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <bdi dir="ltr" className="font-mono text-xs font-bold opacity-85 shrink-0">
                  {s.num}
                </bdi>
              )}
              <span className="truncate">{s.label}</span>
            </Link>
            {idx < steps.length - 1 && (
              <span className="text-[var(--ink-muted)]/40 text-xs shrink-0" aria-hidden="true">
                {arrow}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
