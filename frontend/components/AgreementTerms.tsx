"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { AuthPromptDialog } from "./AuthPromptDialog";
import { toast } from "./ui/sonner";
import { getAccessToken } from "@/lib/auth";
import { AlertTriangle, CheckCircle2, ShieldCheck, ArrowRight } from "@/components/icons";
import { cn } from "@/lib/utils";

interface FlaggedClause {
  text?: string;
  source_quote?: string;
  concern?: string;
  urdu_explanation?: string;
  severity?: "low" | "medium" | "high";
}

interface AgreementTermsProps {
  rent?: number | string;
  deposit?: number | string;
  notice_period?: string;
  flagged_clauses: FlaggedClause[];
  urdu_explanation?: string;
  approved?: boolean | null;
  caseId?: string | null;
  className?: string;
}

function formatPKR(val: number | string | undefined): string {
  if (val === undefined || val === null) return "";
  const n = typeof val === "string" ? parseFloat(val.replace(/,/g, "")) : val;
  if (isNaN(n)) return String(val);
  return `PKR ${n.toLocaleString("en-PK")}`;
}

const SEVERITY_CONFIG = {
  high: {
    label: "High Risk",
    bg: "bg-red-50/70",
    border: "border-red-200",
    badge: "bg-red-100 text-red-800 border-red-200",
    dot: "bg-red-500",
    text: "text-red-900",
  },
  medium: {
    label: "Review Carefully",
    bg: "bg-amber-50/70",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-900",
  },
  low: {
    label: "Minor Concern",
    bg: "bg-stone-50",
    border: "border-[var(--border-hairline)]",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
    dot: "bg-stone-500",
    text: "text-stone-800",
  },
} as const;

export function AgreementTerms({
  rent,
  deposit,
  notice_period,
  flagged_clauses,
  urdu_explanation,
  approved,
  caseId,
  className,
}: AgreementTermsProps) {
  const t = useTranslations();
  const router = useRouter();
  const [expandedSet, setExpandedSet] = useState<Set<number>>(() => new Set([0]));
  const [authDialog, setAuthDialog] = useState<{ open: boolean; title: string }>({
    open: false,
    title: "Sign in to continue",
  });

  const requireAuth = (title: string, action: () => void) => {
    if (!getAccessToken()) {
      setAuthDialog({ open: true, title });
      return;
    }
    action();
  };

  const hasFlagged = flagged_clauses.length > 0;
  const isRisky = approved === false || hasFlagged;
  const verdictLabel = isRisky ? "Review recommended before signing" : "Looks standard";
  const verdictColor = isRisky
    ? "border-amber-300 bg-amber-50/80 text-amber-950"
    : "border-emerald-300 bg-emerald-50 text-emerald-900";

  const toggleClause = (idx: number) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const allExpanded = flagged_clauses.length > 0 && expandedSet.size === flagged_clauses.length;

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedSet(new Set());
    } else {
      setExpandedSet(new Set(flagged_clauses.map((_, idx) => idx)));
    }
  };

  return (
    <div className={cn("space-y-5", className)}>
      {/* Verdict banner */}
      <div
        className={cn("flex items-start gap-3 rounded-2xl border p-4", verdictColor)}
        role="status"
        aria-live="polite"
      >
        {isRisky ? (
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-5 w-5 text-[#0f3d2e] shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="font-bold text-sm">{verdictLabel}</div>
          <p className="text-xs leading-relaxed opacity-90">
            {isRisky
              ? `${hasFlagged ? flagged_clauses.length : "Some"} clause${hasFlagged && flagged_clauses.length !== 1 ? "s" : ""} ${hasFlagged && flagged_clauses.length === 1 ? "needs" : "need"} your attention before you sign. Expand any item below to read English and Urdu details.`
              : "No high-risk clauses were found. Your agreement appears to follow standard terms."}
          </p>
        </div>
      </div>

      {/* Key terms */}
      {(rent !== undefined || deposit !== undefined || notice_period) && (
        <div
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
          aria-label="Key terms"
        >
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[#fbf9f5]">
            <span className="text-xs font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
              Key Terms
            </span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {rent !== undefined && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[var(--ink-muted)]">{t("rent")}</span>
                <span className="font-bold text-sm text-[var(--ink-primary)] tabular-nums">{formatPKR(rent)}</span>
              </div>
            )}
            {deposit !== undefined && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[var(--ink-muted)]">{t("deposit")}</span>
                <span className="font-bold text-sm text-[var(--ink-primary)] tabular-nums">{formatPKR(deposit)}</span>
              </div>
            )}
            {notice_period && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[var(--ink-muted)]">{t("noticePeriod")}</span>
                <span className="font-bold text-sm text-[var(--ink-primary)]">{notice_period}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Flagged clauses — Collapsible Accordion */}
      {hasFlagged ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("flaggedClauses")} ({flagged_clauses.length})
            </span>
            {flagged_clauses.length > 1 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline underline-offset-2 cursor-pointer"
              >
                {allExpanded ? "Collapse all" : "Expand all"}
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {flagged_clauses.map((clause, i) => {
              const sev = (clause.severity as "low" | "medium" | "high") || "medium";
              const cfg = SEVERITY_CONFIG[sev];
              const isOpen = expandedSet.has(i);
              const previewText =
                clause.concern || clause.text || clause.source_quote || `Clause ${i + 1}`;

              return (
                <div
                  key={i}
                  className={cn("rounded-2xl border overflow-hidden transition-colors", cfg.bg, cfg.border)}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleClause(i)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start cursor-pointer hover:bg-black/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0",
                          cfg.badge
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} aria-hidden="true" />
                        {cfg.label}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-[var(--ink-primary)] truncate">
                        {previewText}
                      </span>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-black/5 space-y-3 bg-white/60">
                      {(clause.text || clause.source_quote) && (
                        <div>
                          <div className="text-[11px] font-semibold text-[var(--ink-muted)] mb-1 uppercase tracking-wide">
                            Clause text
                          </div>
                          <p className="text-sm font-medium text-[var(--ink-primary)] leading-relaxed">
                            &ldquo;{clause.text || clause.source_quote}&rdquo;
                          </p>
                        </div>
                      )}

                      {clause.concern && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
                              What this means for you
                            </span>
                            <ListenButton
                              text={clause.concern || clause.source_quote || clause.text || ""}
                              label="Listen (EN)"
                              ariaLabel="Listen to English explanation"
                            />
                          </div>
                          <p className={cn("text-sm leading-relaxed", cfg.text)}>
                            {clause.concern}
                          </p>
                        </div>
                      )}

                      {clause.urdu_explanation && (
                        <div className="rounded-xl bg-white border border-[var(--border-hairline)] p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--ink-muted)]">
                              اردو وضاحت
                            </span>
                            <ListenButton
                              text={clause.urdu_explanation}
                              lang="ur-PK"
                              label="اردو سنیں"
                              stopLabel="رکیں"
                              ariaLabel="Listen in Urdu"
                            />
                          </div>
                          <p
                            dir="rtl"
                            lang="ur"
                            className="text-sm leading-[2] text-[var(--ink-primary)] font-[Noto_Nastaliq_Urdu,Jameel_Noori_Nastaleeq,serif]"
                          >
                            {clause.urdu_explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <p className="text-sm text-emerald-800">{t("noFlaggedClauses")}</p>
        </div>
      )}

      {/* Urdu summary (global) */}
      {urdu_explanation && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[#fbf9f5] flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
              {t("urduExplanation")}
            </span>
            <ListenButton
              text={urdu_explanation}
              lang="ur-PK"
              label="اردو سنیں"
              stopLabel="رکیں"
              ariaLabel="Listen to Urdu explanation"
            />
          </div>
          <div className="p-4">
            <p
              dir="rtl"
              lang="ur"
              className="text-sm leading-[2.2] text-[var(--ink-primary)] font-[Noto_Nastaliq_Urdu,Jameel_Noori_Nastaleeq,serif]"
            >
              {urdu_explanation}
            </p>
          </div>
        </div>
      )}

      {/* Privacy note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3">
        <ShieldCheck className="h-4 w-4 mt-0.5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--ink-primary)]">Your document stays private.</span>{" "}
          Agreement text is processed in your session only and is not stored on any third-party server.
        </p>
      </div>

      {/* Gated Actions: Export / Save / Phone Hand-off / Landlord Ack */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-white p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              requireAuth("Sign in to export or save your agreement report", () => {
                window.print();
              })
            }
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 min-h-[42px] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[#f3efe6] cursor-pointer transition-colors"
          >
            <span>Save / Export Report (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              requireAuth("Sign in to continue on your phone", () => {
                const url = typeof window !== "undefined" ? window.location.href : "";
                if (url) navigator.clipboard?.writeText(url);
                toast.success("Mobile hand-off link copied", {
                  description: "Open this link on your phone while signed in to continue.",
                });
              })
            }
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 min-h-[42px] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[#f3efe6] cursor-pointer transition-colors"
          >
            <span>Continue on Phone</span>
          </button>
        </div>
      </div>

      {/* Next step CTA — Landlord Acknowledgment (gated) */}
      {caseId && (
        <div className="rounded-2xl border-2 border-[var(--accent-emerald)] bg-emerald-50 p-4 space-y-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-brass)]">
              Recommended next step
            </div>
            <div className="font-bold text-[var(--ink-primary)]">
              Send for landlord acknowledgment
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Share this analysis with your landlord. They&apos;ll receive a simple confirmation
              page — no account needed. Their confirmation creates a timestamped record
              that protects both parties.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              requireAuth("Sign in to get Landlord Acknowledgment", () => {
                router.push(`/ack/${caseId}`);
              })
            }
            className="kg-press inline-flex w-full items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[var(--accent-emerald)] text-white text-sm font-bold shadow-sm hover:bg-[var(--accent-emerald-hover)] transition-colors cursor-pointer"
          >
            Get Landlord Acknowledgment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <AuthPromptDialog
        open={authDialog.open}
        onOpenChange={(open) => setAuthDialog((prev) => ({ ...prev, open }))}
        featureTitle={authDialog.title}
      />
    </div>
  );
}
