"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { ShieldCheck, ArrowRight } from "@/components/icons";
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
    bg: "bg-red-50",
    border: "border-red-200",
    badge: "bg-red-100 text-red-800 border-red-200",
    dot: "bg-red-500",
    text: "text-red-800",
  },
  medium: {
    label: "Review Carefully",
    bg: "bg-amber-50",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-800",
  },
  low: {
    label: "Minor Concern",
    bg: "bg-blue-50",
    border: "border-blue-200",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
    dot: "bg-blue-500",
    text: "text-blue-800",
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

  const hasFlagged = flagged_clauses.length > 0;
  const isRisky = approved === false || hasFlagged;
  const verdictLabel = isRisky ? "Risky — review before signing" : "Looks standard";
  const verdictColor = isRisky
    ? "border-red-300 bg-red-50 text-red-900"
    : "border-emerald-300 bg-emerald-50 text-emerald-900";
  const verdictIcon = isRisky ? "⚠️" : "✓";

  return (
    <div className={cn("space-y-5", className)}>

      {/* ── Verdict banner ── */}
      <div
        className={cn(
          "flex items-start gap-3 rounded-xl border-2 p-4",
          verdictColor
        )}
        role="status"
        aria-live="polite"
      >
        <span className="text-2xl leading-none shrink-0" aria-hidden="true">{verdictIcon}</span>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="font-bold text-sm">{verdictLabel}</div>
          <p className="text-xs leading-relaxed opacity-90">
            {isRisky
              ? `${hasFlagged ? flagged_clauses.length : "Some"} clause${hasFlagged && flagged_clauses.length !== 1 ? "s" : ""} ${hasFlagged && flagged_clauses.length === 1 ? "needs" : "need"} your attention before you sign. We've flagged each one below with an explanation of your rights.`
              : "No high-risk clauses were found. Your agreement appears to follow standard terms."}
          </p>
        </div>
      </div>

      {/* ── Key terms ── */}
      {(rent !== undefined || deposit !== undefined || notice_period) && (
        <div
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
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
                <span className="font-bold text-sm text-[var(--ink-primary)]">{formatPKR(rent)}</span>
              </div>
            )}
            {deposit !== undefined && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[var(--ink-muted)]">{t("deposit")}</span>
                <span className="font-bold text-sm text-[var(--ink-primary)]">{formatPKR(deposit)}</span>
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

      {/* ── Flagged clauses ── */}
      {hasFlagged ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("flaggedClauses")} ({flagged_clauses.length})
            </span>
          </div>
          <div className="space-y-3">
            {flagged_clauses.map((clause, i) => {
              const sev = (clause.severity as "low" | "medium" | "high") || "medium";
              const cfg = SEVERITY_CONFIG[sev];
              return (
                <div
                  key={i}
                  className={cn(
                    "rounded-xl border p-4 space-y-3",
                    cfg.bg,
                    cfg.border
                  )}
                  aria-label={`Flagged clause ${i + 1}: ${cfg.label}`}
                >
                  {/* Severity badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border", cfg.badge)}>
                      <span className={cn("h-2 w-2 rounded-full", cfg.dot)} aria-hidden="true" />
                      {cfg.label}
                    </span>
                    <ListenButton
                      text={clause.concern || clause.source_quote || clause.text || ""}
                      className="h-8 w-8 rounded-full border border-current/20"
                      aria-label="Listen to this clause"
                    />
                  </div>

                  {/* Clause text */}
                  {(clause.text || clause.source_quote) && (
                    <div>
                      <div className="text-xs font-semibold text-[var(--ink-muted)] mb-1 uppercase tracking-wide">
                        Clause text
                      </div>
                      <p className="text-sm font-medium text-[var(--ink-primary)] leading-relaxed">
                        &ldquo;{clause.text || clause.source_quote}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Concern */}
                  {clause.concern && (
                    <div>
                      <div className="text-xs font-semibold text-[var(--ink-muted)] mb-1 uppercase tracking-wide">
                        What this means for you
                      </div>
                      <p className={cn("text-sm leading-relaxed", cfg.text)}>
                        {clause.concern}
                      </p>
                    </div>
                  )}

                  {/* Urdu explanation per clause */}
                  {clause.urdu_explanation && (
                    <div className="rounded-lg bg-white/60 border border-current/10 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--ink-muted)]">اردو وضاحت</span>
                        <ListenButton
                          text={clause.urdu_explanation}
                          className="h-7 w-7 rounded-full border border-[var(--border-hairline)]"
                          aria-label="Listen in Urdu"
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
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <p className="text-sm text-emerald-800">{t("noFlaggedClauses")}</p>
        </div>
      )}

      {/* ── Urdu summary (global) ── */}
      {urdu_explanation && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[#fbf9f5] flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
              {t("urduExplanation")}
            </span>
            <ListenButton
              text={urdu_explanation}
              className="h-8 w-8 rounded-full border border-[var(--border-hairline)]"
              aria-label="Listen to Urdu explanation"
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

      {/* ── Privacy note ── */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3">
        <ShieldCheck className="h-4 w-4 mt-0.5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--ink-primary)]">Your document stays private.</span>{" "}
          Agreement text is processed in your session only and is not stored on any third-party server.
        </p>
      </div>

      {/* ── Next step CTA ── */}
      {caseId && (
        <div className="rounded-xl border-2 border-[var(--accent-emerald)] bg-emerald-50 p-4 space-y-3">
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
          <a
            href={`/ack/${caseId}`}
            className="kg-press inline-flex w-full items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[var(--accent-emerald)] text-white text-sm font-bold shadow-sm hover:bg-[var(--accent-emerald-hover)] transition-colors"
          >
            Get Landlord Acknowledgment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
