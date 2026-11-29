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
    { step: 1 as const, label: t("agreement"), href: "/agreement", num: "01" },
    { step: 2 as const, label: t("inspect"), href: "/inspect", num: "02" },
    { step: 3 as const, label: t("moveout"), href: "/moveout", num: "03" },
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
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors w-full min-w-0",
                isActive
                  ? "bg-[var(--accent-emerald)] text-white shadow-sm"
                  : isDone
                  ? "bg-emerald-50 text-[var(--accent-emerald)] border border-emerald-200"
                  : "bg-[#fbf9f5] text-[var(--ink-muted)] border border-[var(--border-hairline)] hover:text-[var(--ink-primary)]"
              )}
            >
              {isDone ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <span className="font-mono text-[10px] opacity-80 shrink-0">{s.num}</span>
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
