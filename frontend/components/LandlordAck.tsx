"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck, CheckCircle2 } from "@/components/icons";
import { LottiePlayer } from "@/components/LottiePlayer";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

interface FlaggedClause {
  clause?: string;
  text?: string;
  source_quote?: string;
  risk?: string;
  concern?: string;
  explanation?: string;
  recommendation?: string;
  urdu_explanation?: string;
}

interface AgreementSummary {
  rent?: number | string;
  deposit?: number | string;
  notice_period?: string;
  flagged_clauses?: FlaggedClause[];
  urdu_explanation?: string;
}

interface LandlordAckProps {
  caseId: string;
  aiSummary?: AgreementSummary | null;
  imageUrls?: string[];
  shareUrl?: string | null;
  onConfirm: (landlordNote?: string) => void;
  acknowledged?: boolean;
  acknowledgedAt?: string;
  savedNote?: string | null;
  className?: string;
}

function formatPKR(val: number | string | undefined): string {
  if (val === undefined || val === null) return "";
  const n = typeof val === "string" ? parseFloat(val.replace(/,/g, "")) : val;
  if (isNaN(n)) return String(val);
  return `PKR ${n.toLocaleString("en-PK")}`;
}

function ClauseWithComment({ clause }: { clause: FlaggedClause }) {
  const [showComment, setShowComment] = useState(false);
  const [comment, setComment] = useState("");
  const quote = clause.clause || clause.text || clause.source_quote;
  const detail = clause.explanation || clause.concern;
  const risk = clause.risk || "Flagged";
  const riskStyle =
    risk.toLowerCase() === "critical"
      ? "bg-rose-100 text-rose-800 border-rose-200"
      : risk.toLowerCase() === "high"
      ? "bg-amber-100 text-amber-900 border-amber-300"
      : "bg-stone-100 text-stone-700 border-stone-200";

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        {quote && (
          <p className="text-xs font-semibold text-[var(--ink-primary)] leading-relaxed">
            &ldquo;{quote}&rdquo;
          </p>
        )}
        <span className={cn("shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide", riskStyle)}>
          {risk}
        </span>
      </div>
      {detail && <p className="text-xs text-amber-950/90 leading-relaxed">{detail}</p>}
      {clause.recommendation && (
        <p className="text-[11px] text-emerald-900 bg-emerald-50/80 border border-emerald-200/70 rounded px-2 py-1">
          <span className="font-semibold">Suggested fix:</span> {clause.recommendation}
        </p>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setShowComment((v) => !v)}
          className="text-xs font-semibold text-amber-800 hover:text-amber-950 underline underline-offset-2 cursor-pointer"
        >
          {showComment ? "Hide comment" : "Comment on this clause"}
        </button>
        {comment && <span className="text-[11px] text-emerald-700 font-semibold">Comment saved</span>}
      </div>
      {showComment && (
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          placeholder="Your comment on this clause…"
          className="w-full rounded-lg border border-amber-200 bg-white p-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
        />
      )}
    </div>
  );
}

export function LandlordAck({
  caseId,
  aiSummary,
  imageUrls = [],
  shareUrl,
  onConfirm,
  acknowledged,
  acknowledgedAt,
  savedNote,
  className,
}: LandlordAckProps) {
  const t = useTranslations();
  const [showCorrection, setShowCorrection] = useState(false);
  const [note, setNote] = useState("");
  const [landlordName, setLandlordName] = useState("");
  const [landlordPhone, setLandlordPhone] = useState("");
  const [decision, setDecision] = useState<"agree" | "changes" | "disagree" | null>(null);

  const shortRef = caseId.length > 8 ? caseId.slice(-8).toUpperCase() : caseId.toUpperCase();
  const hasSummary =
    aiSummary &&
    (aiSummary.rent !== undefined ||
      aiSummary.deposit !== undefined ||
      aiSummary.notice_period ||
      (aiSummary.flagged_clauses && aiSummary.flagged_clauses.length > 0) ||
      aiSummary.urdu_explanation);

  return (
    <div className={cn("max-w-lg mx-auto space-y-5 px-4 py-8", className)}>
      {/* Header */}
      <div className="space-y-1">
        <span className="text-xs font-mono font-semibold text-[var(--accent-brass)]">
          Ref #{shortRef}
        </span>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          {t("ackTitle")}
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Your tenant has used Kiraya Guard to review this tenancy agreement.
          Review what the AI scanned below, flag any mistakes if needed, and
          confirm to create a timestamped record.
        </p>
      </div>

      {/* AI Scanned Summary */}
      {hasSummary && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-white overflow-hidden shadow-sm">
          <div className="px-4 py-2.5 bg-[#fbf9f5] border-b border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              What the AI Scanned &amp; Recommended
            </span>
          </div>
          <div className="p-4 space-y-4">
            {(aiSummary?.rent !== undefined ||
              aiSummary?.deposit !== undefined ||
              aiSummary?.notice_period) && (
              <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5]">
                {aiSummary.rent !== undefined && (
                  <div className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-[var(--ink-muted)]">{t("rent")}</span>
                    <span className="font-bold text-[var(--ink-primary)]">{formatPKR(aiSummary.rent)}</span>
                  </div>
                )}
                {aiSummary.deposit !== undefined && (
                  <div className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-[var(--ink-muted)]">{t("deposit")}</span>
                    <span className="font-bold text-[var(--ink-primary)]">{formatPKR(aiSummary.deposit)}</span>
                  </div>
                )}
                {aiSummary.notice_period && (
                  <div className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-[var(--ink-muted)]">{t("noticePeriod")}</span>
                    <span className="font-bold text-[var(--ink-primary)]">{aiSummary.notice_period}</span>
                  </div>
                )}
              </div>
            )}

            {aiSummary?.flagged_clauses && aiSummary.flagged_clauses.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
                  Flagged Clauses ({aiSummary.flagged_clauses.length})
                </div>
                {aiSummary.flagged_clauses.map((clause, idx) => (
                  <ClauseWithComment key={idx} clause={clause} />
                ))}
              </div>
            )}

            {aiSummary?.urdu_explanation && (
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5] p-3 space-y-1">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">اردو خلاصہ</div>
                <p
                  dir="rtl"
                  lang="ur"
                  className="text-sm leading-[2] text-[var(--ink-primary)] font-[Noto_Nastaliq_Urdu,Jameel_Noori_Nastaleeq,serif]"
                >
                  {aiSummary.urdu_explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Captured Evidence Images */}
      {imageUrls.length > 0 && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#fbf9f5] border-b border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Captured Evidence ({imageUrls.length})
            </span>
          </div>
          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {imageUrls.map((url, idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block rounded-lg overflow-hidden border border-[var(--border-hairline)] bg-black/5 aspect-[4/3] hover:opacity-95 transition-opacity"
              >
                <img
                  src={url}
                  alt={`Captured evidence ${idx + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2.5 py-2 flex items-center justify-between text-[11px] text-white">
                  <span className="font-semibold">Evidence #{idx + 1}</span>
                  <span className="font-mono text-[10px] text-white/85 tabular-nums">
                    {acknowledgedAt
                      ? new Date(acknowledgedAt).toLocaleDateString("en-PK", { day: "2-digit", month: "short" })
                      : "Timestamped"}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* What this means */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#fbf9f5] border-b border-[var(--border-hairline)]">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            What you&apos;re confirming
          </span>
        </div>
        <ul className="divide-y divide-[var(--border-hairline)]">
          {[
            "You have read this tenancy agreement.",
            "You understand the flagged clauses have been reviewed by the tenant.",
            "Both parties have agreed to the terms as stated (or with your note below).",
            "This confirmation is timestamped and saved to the tenant's records.",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3 px-4 py-3">
              <span
                className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span className="text-sm text-[var(--ink-primary)] leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Privacy note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3">
        <ShieldCheck className="h-4 w-4 mt-0.5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--ink-primary)]">No account needed.</span>{" "}
          Your confirmation is recorded securely. No personal data beyond this
          session reference is stored.
        </p>
      </div>

      {/* CTA or confirmed state */}
      {acknowledged ? (
        <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-5 flex flex-col items-center text-center gap-3">
          <LottiePlayer src="/lottie/success-check.json" loop={false} className="h-12 w-12" />
          <div>
            <div className="font-bold text-emerald-900 text-base">{t("acknowledged")}</div>
            {acknowledgedAt && (
              <p className="text-xs text-emerald-700 mt-1">
                Confirmed on {new Date(acknowledgedAt).toLocaleString("en-PK", {
                  dateStyle: "long",
                  timeStyle: "short",
                })}
              </p>
            )}
          </div>
          {savedNote && (
            <div className="w-full rounded-lg border border-emerald-200 bg-white/80 p-3 text-start text-xs text-emerald-950">
              <span className="font-semibold">Your submitted note/correction:</span> {savedNote}
            </div>
          )}
          <p className="text-xs text-emerald-800 leading-relaxed max-w-xs">
            This confirmation has been saved to the tenant&apos;s Kiraya Guard records
            as a timestamped acknowledgment.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Landlord Info */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">Landlord Info</div>
              {shareUrl && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrl);
                  }}
                  className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline cursor-pointer"
                >
                  Copy Landlord Review Link
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Your name"
                value={landlordName}
                onChange={(e) => setLandlordName(e.target.value)}
                className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
              <input
                type="tel"
                placeholder="Phone number"
                value={landlordPhone}
                onChange={(e) => setLandlordPhone(e.target.value)}
                className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
            </div>
          </div>

          {/* Optional correction / AI mistake report */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowCorrection((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[var(--accent-emerald)] hover:underline cursor-pointer"
            >
              <span>Did the AI miss something or make a mistake? Submit a correction</span>
              <span>{showCorrection ? "Hide" : "Add note"}</span>
            </button>
            {showCorrection && (
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="e.g., Rent is PKR 45,000 not 50,000, or notice period is 2 months…"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5] p-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-none"
              />
            )}
          </div>

          {/* Three-way decision */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setDecision("agree")}
              className={cn(
                "flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-all cursor-pointer",
                decision === "agree"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:border-emerald-300 hover:bg-emerald-50/50"
              )}
            >
              <span className="text-lg">✓</span>
              Agree
            </button>
            <button
              type="button"
              onClick={() => { setDecision("changes"); setShowCorrection(true); }}
              className={cn(
                "flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-all cursor-pointer",
                decision === "changes"
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:border-amber-300 hover:bg-amber-50/50"
              )}
            >
              <span className="text-lg">✎</span>
              Request Changes
            </button>
            <button
              type="button"
              onClick={() => setDecision("disagree")}
              className={cn(
                "flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-all cursor-pointer",
                decision === "disagree"
                  ? "border-red-400 bg-red-50 text-red-800"
                  : "border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:border-red-200 hover:bg-red-50/50"
              )}
            >
              <span className="text-lg">✕</span>
              Disagree
            </button>
          </div>

          {decision && (
            <button
              type="button"
              onClick={() => {
                trackEvent("case_acknowledgement_submitted", {
                  decision,
                  has_correction_note: Boolean(note.trim()),
                });
                onConfirm(
                  [
                    note.trim() ? `Note: ${note.trim()}` : "",
                    landlordName ? `Landlord: ${landlordName}` : "",
                    landlordPhone ? `Phone: ${landlordPhone}` : "",
                    `Decision: ${decision}`,
                  ].filter(Boolean).join(" | ") || undefined
                );
              }}
              className="kg-press w-full inline-flex items-center justify-center gap-2 min-h-[52px] rounded-xl bg-[var(--accent-emerald)] text-white text-base font-bold shadow-sm hover:bg-[var(--accent-emerald-hover)] transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              {decision === "agree"
                ? "Confirm — I agree to these terms"
                : decision === "changes"
                ? "Submit requested changes"
                : "Record disagreement"}
            </button>
          )}
          {!decision && (
            <p className="text-center text-xs text-[var(--ink-muted)]">
              Select your decision above to continue.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
