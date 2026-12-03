"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  RefreshCw,
  WifiOff,
  HomeIcon,
  FileText,
  Camera,
  ArrowLeftRight,
} from "@/components/icons";
import { cn } from "@/lib/utils";

export interface ErrorNavAction {
  label: string;
  href: string;
  icon?: "home" | "agreement" | "inspect" | "moveout";
}

interface ErrorStateProps {
  title?: string;
  message: string;
  hint?: string;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  navActions?: ErrorNavAction[];
  variant?: "inline" | "page";
  focusOnMount?: boolean;
  className?: string;
}

function classifyError(message: string) {
  const lower = message.toLowerCase();
  if (
    lower.includes("network") ||
    lower.includes("failed to fetch") ||
    lower.includes("offline") ||
    lower.includes("timeout") ||
    lower.includes("connect")
  ) {
    return "network" as const;
  }
  if (lower.includes("401") || lower.includes("403") || lower.includes("unauthorized") || lower.includes("sign in")) {
    return "auth" as const;
  }
  return "general" as const;
}

const ICON_MAP = {
  home: HomeIcon,
  agreement: FileText,
  inspect: Camera,
  moveout: ArrowLeftRight,
};

export function ErrorState({
  title,
  message,
  hint,
  onRetry,
  retryLabel,
  onDismiss,
  navActions,
  variant = "inline",
  focusOnMount = true,
  className,
}: ErrorStateProps) {
  const t = useTranslations();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusOnMount && containerRef.current) {
      containerRef.current.focus({ preventScroll: false });
    }
  }, [focusOnMount, message]);

  const kind = classifyError(message);
  const Icon = kind === "network" ? WifiOff : AlertTriangle;

  const resolvedTitle =
    title ||
    (kind === "network"
      ? t("errorNetworkTitle")
      : kind === "auth"
      ? t("errorAuthTitle")
      : t("somethingWentWrong"));

  const resolvedHint =
    hint ||
    (kind === "network"
      ? t("errorNetworkHint")
      : kind === "auth"
      ? t("errorAuthHint")
      : t("errorGeneralHint"));

  const defaultNavActions: ErrorNavAction[] = navActions || [
    { label: t("backToHome"), href: "/", icon: "home" },
    { label: t("agreement"), href: "/agreement", icon: "agreement" },
    { label: t("inspect"), href: "/inspect", icon: "inspect" },
  ];

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      className={cn(
        "rounded-2xl border border-[#9e2a2b]/25 bg-[#fffafa] text-[var(--ink-primary)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#9e2a2b]",
        variant === "page" ? "p-6 sm:p-8 max-w-xl mx-auto my-8" : "p-4 sm:p-5",
        className
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className="h-10 w-10 rounded-xl bg-[#9e2a2b]/10 text-[#9e2a2b] flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[#7c1d1e] leading-snug">
              {resolvedTitle}
            </h3>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label={t("close")}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-black/5 min-h-[32px] cursor-pointer transition-colors"
              >
                {t("close")}
              </button>
            )}
          </div>

          <p className="text-sm text-[var(--ink-primary)] leading-relaxed break-words">
            {message}
          </p>

          {resolvedHint && (
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {resolvedHint}
            </p>
          )}

          {/* Recovery & Clear Navigation */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-emerald)] px-4 min-h-[40px] text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-emerald-hover)] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{retryLabel || t("tryAgain")}</span>
              </button>
            )}

            {kind === "auth" && (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-brass)] px-4 min-h-[40px] text-xs sm:text-sm font-semibold text-white hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <span>{t("signIn")}</span>
              </Link>
            )}

            {defaultNavActions.map((act) => {
              const NavIcon = act.icon ? ICON_MAP[act.icon] : HomeIcon;
              return (
                <Link
                  key={act.href}
                  href={act.href}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-white px-3.5 min-h-[40px] text-xs sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[#fbf9f5] hover:border-[var(--accent-emerald)]/40 active:scale-[0.98] transition-all"
                >
                  <NavIcon className="h-3.5 w-3.5 text-[var(--accent-emerald)]" aria-hidden="true" />
                  <span>{act.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
