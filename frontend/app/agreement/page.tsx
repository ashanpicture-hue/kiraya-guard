"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AgreementTerms } from "@/components/AgreementTerms";
import { MicButton } from "@/components/MicButton";
import { CameraFrame } from "@/components/CameraFrame";
import { ScanGateOverlay } from "@/components/MotionEffects";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { streamAgreement, saveCaseLocally } from "@/lib/api";
import { downscaleImage } from "@/lib/utils";
import { CheckCircle2 } from "@/components/icons";
import { LottiePlayer } from "@/components/LottiePlayer";
import { cn } from "@/lib/utils";
import { logProductWorkflow, trackEvent } from "@/lib/analytics";

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

type InputMode = "text" | "camera";

export default function AgreementPage() {
  const t = useTranslations();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [image, setImage] = useState<string | null>(null);
  const [agreementText, setAgreementText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("sample") === "1") {
      setAgreementText(
        "TENANCY AGREEMENT\nMonthly Rent: PKR 45,000\nSecurity Deposit: PKR 135,000 (3 months)\nNotice Period: 15 days\nClause 7: Landlord may forfeit the entire security deposit for any paint fade or normal wear and tear.\nClause 11: Landlord may enter the premises at any time without prior notice.\nClause 14: Tenant is responsible for all structural and plumbing repairs regardless of cause."
      );
      setApproved(false);
      setCaseId("sample-demo");
      setResult({
        rent: 45000,
        deposit: 135000,
        notice_period: "15 days",
        flagged_clauses: [
          {
            text: "Landlord may forfeit the entire security deposit for any paint fade or normal wear and tear.",
            concern: "Unfair forfeiture: Normal wear and tear cannot legally be deducted from your security deposit.",
            severity: "high",
            urdu_explanation: "عام استعمال سے ہونے والی خرابی یا رنگ اترنے پر پورا سیکیورٹی ڈپازٹ ضبط نہیں کیا جا سکتا۔",
          },
          {
            text: "Landlord may enter the premises at any time without prior notice.",
            concern: "Privacy violation: Standard tenancy agreements require 24–48 hours advance notice before entry.",
            severity: "high",
            urdu_explanation: "مالک مکان پیشگی اطلاع کے بغیر کسی بھی وقت گھر میں داخل نہیں ہو سکتا۔",
          },
          {
            text: "Tenant is responsible for all structural and plumbing repairs regardless of cause.",
            concern: "Excessive liability: Major structural and pre-existing plumbing repairs are the landlord's responsibility.",
            severity: "medium",
            urdu_explanation: "بنیادی ڈھانچے اور پرانی پلمبنگ کی مرمت مالک مکان کی ذمہ داری ہوتی ہے۔",
          },
        ],
        urdu_explanation: "اس نمونہ معاہدے میں 3 خطرناک شقیں پائی گئی ہیں: ڈپازٹ کی ناجائز ضبطی، بغیر اطلاع داخلہ، اور مرمت کا غیر منصفانہ بوجھ۔ دستخط کرنے سے پہلے ان میں ترمیم کروائیں۔",
      });
      setSubmitted(true);
    }
    const abortActive = () => {
      abortRef.current?.abort();
    };
    window.addEventListener("beforeunload", abortActive);
    return () => {
      window.removeEventListener("beforeunload", abortActive);
      abortActive();
    };
  }, []);

  const hasInput = !!(image || agreementText.trim());

  const handleFile = async (file: File) => {
    const dataUrl = await downscaleImage(file);
    setImage(dataUrl);
  };

  const handleSubmit = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadingStage(t("stageConnecting"));
    setError(null);
    try {
      const body: { agreement_text?: string; image_base64?: string; cf_turnstile_token?: string } = {};
      if (image) body.image_base64 = image.split(",")[1];
      if (agreementText.trim()) body.agreement_text = agreementText.trim();
      if (turnstileToken) body.cf_turnstile_token = turnstileToken;

      const res = await streamAgreement(body, {
        signal: controller.signal,
        onStage: (_stage, message) => setLoadingStage(message),
      });
      const checker = res.result;
      const payload = checker?.data ?? checker;

      setCaseId(res.case_id);
      setApproved(typeof checker?.approved === "boolean" ? checker.approved : null);
      setResult(payload);
      const inputType = image && agreementText.trim() ? "image_and_text" : image ? "image" : "text";
      const flaggedClauseCount = Array.isArray(payload?.flagged_clauses) ? payload.flagged_clauses.length : 0;
      const approvalStatus = typeof checker?.approved === "boolean" ? checker.approved : null;
      trackEvent("agreement_checked", {
        input_type: inputType,
        flagged_clause_count: flaggedClauseCount,
        approved: approvalStatus,
      });
      logProductWorkflow("agreement", {
        input_type: inputType,
        flagged_clause_count: flaggedClauseCount,
        approved: approvalStatus,
      });
      setSubmitted(true);

      if (res.case_id) {
        saveCaseLocally(res.case_id, t("agreementTitle"), {
          endpoint: "/agreement",
          result: checker,
        });
      }

      // Auto-scroll to results after a short delay
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    } catch (err: any) {
      setError(err.message || t("error"));
    } finally {
      setLoading(false);
      setLoadingStage("");
    }
  };

  const handleReset = () => {
    setImage(null);
    setAgreementText("");
    setResult(null);
    setCaseId(null);
    setApproved(null);
    setSubmitted(false);
    setError(null);
    setTurnstileToken(null);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

      {/* Page header */}
      <div className="space-y-1">
        <span className="text-xs font-mono font-semibold text-[var(--accent-brass)]">01</span>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("agreementTitle")}</h1>
        <p className="text-sm text-[var(--ink-muted)]">{t("step1Desc")}</p>
      </div>

      {/* Input card — collapses after submission */}
      <div
        className={cn(
          "relative rounded-2xl border border-[var(--border-hairline)] bg-white shadow-sm overflow-hidden transition-all duration-300",
          submitted && result ? "opacity-70" : ""
        )}
      >
        <ScanGateOverlay active={loading} label={loadingStage || t("loading")} />
        {/* Mode toggle */}
        <div className="flex border-b border-[var(--border-hairline)]">
          <button
            type="button"
            disabled={loading}
            onClick={() => setInputMode("text")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
              inputMode === "text"
                ? "bg-[var(--accent-emerald)] text-white"
                : "bg-[#fbf9f5] text-[var(--ink-muted)] hover:bg-[#f3efe6] hover:text-[var(--ink-primary)]"
            )}
          >
            <UploadIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {t("uploadOrPasteTab")}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => setInputMode("camera")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 text-xs font-semibold transition-colors border-l border-[var(--border-hairline)] disabled:opacity-50 disabled:cursor-not-allowed",
              inputMode === "camera"
                ? "bg-[var(--accent-emerald)] text-white"
                : "bg-[#fbf9f5] text-[var(--ink-muted)] hover:bg-[#f3efe6] hover:text-[var(--ink-primary)]"
            )}
          >
            <CameraIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {t("takePhotoTab")}
          </button>
        </div>

        <div className={cn("p-5 space-y-4 transition-opacity", loading && "opacity-60 pointer-events-none select-none")}>
          {inputMode === "text" ? (
            <>
              {/* File upload trigger */}
              <div>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={loading}
                  className="sr-only"
                  id="file-upload"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFile(e.target.files[0]);
                  }}
                />
                <label
                  htmlFor="file-upload"
                  aria-disabled={loading}
                  className={cn(
                    "flex items-center justify-center gap-2 w-full min-h-[48px] rounded-xl border-2 border-dashed border-[var(--accent-emerald)]/40 bg-[#fbf9f5] text-[var(--accent-emerald)] text-sm font-medium transition-colors",
                    loading ? "cursor-not-allowed opacity-50" : "hover:bg-[#f3efe6] cursor-pointer"
                  )}
                >
                  <UploadIcon className="h-4 w-4" aria-hidden="true" />
                  {image ? t("replaceImage") : t("uploadAgreementImage")}
                </label>
              </div>

              {/* Voice dictation + textarea */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label htmlFor="agreement-text" className="text-xs font-semibold text-[var(--ink-muted)]">
                    {t("orPasteText")}
                  </label>
                  <span className="text-[10px] text-[var(--ink-muted)]/60">{t("orUseVoice")}</span>
                </div>
                <div className="flex gap-2">
                  <textarea
                    id="agreement-text"
                    value={agreementText}
                    disabled={loading}
                    onChange={(e) => setAgreementText(e.target.value)}
                    placeholder={t("pastePlaceholder")}
                    rows={5}
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-none disabled:cursor-not-allowed"
                  />
                  <div className="flex flex-col items-center gap-1 pt-1">
                    <MicButton
                      onResult={(transcript) =>
                        setAgreementText((prev) => (prev ? `${prev}\n${transcript}` : transcript))
                      }
                      className="h-11 w-11 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shrink-0"
                      aria-label={t("speakText")}
                    />
                    <span className="text-[10px] text-[var(--ink-muted)] text-center leading-tight max-w-[52px]">
                      {t("speakText")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Image preview */}
              {image && (
                <div className="relative rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-gray-100">
                  <img
                    src={image}
                    alt={t("agreementTitle")}
                    className="w-full max-h-48 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="absolute top-2 end-2 h-8 w-8 rounded-full bg-black/60 text-white text-xs flex items-center justify-center hover:bg-black/80 transition-colors"
                    aria-label={t("close")}
                  >
                    ✕
                  </button>
                  <div className="absolute bottom-2 start-2 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 text-white text-xs">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {t("imageUploaded")}
                  </div>
                </div>
              )}
            </>
          ) : (
            <CameraFrame
              onFrameCaptured={(dataUrl) => {
                setImage(dataUrl);
                setInputMode("text"); // switch back to show preview
              }}
            />
          )}

          {/* Turnstile widget — required before submit */}
          {!submitted && (
            <TurnstileWidget
              onVerify={(token) => setTurnstileToken(token)}
              onExpire={() => setTurnstileToken(null)}
            />
          )}

          {/* Submit button */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || !hasInput}
            className={cn(
              "kg-press w-full inline-flex items-center justify-center gap-2 min-h-[52px] rounded-xl text-sm font-bold transition-all",
              hasInput && !loading
                ? "bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shadow-sm cursor-pointer"
                : "bg-[var(--border-hairline)] text-[var(--ink-muted)] cursor-not-allowed opacity-70"
            )}
            aria-label={hasInput ? t("submit") : t("addAgreementFirst")}
          >
            {loading ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
                {loadingStage || t("loading")}
              </>
            ) : hasInput ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {t("checkAgreement")}
              </>
            ) : (
              t("addAgreementFirst")
            )}
          </button>

          {!hasInput && (
            <p className="text-center text-xs text-[var(--ink-muted)]">
              {t("addAgreementHint")}
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800 flex items-start gap-2">
          <span aria-hidden="true">⚠</span>
          <div>
            <div className="font-semibold">{t("somethingWentWrong")}</div>
            <p className="mt-0.5 text-xs opacity-80">{error}</p>
          </div>
        </div>
      )}

      {/* Sample teaser — only shown before first scan */}
      {!result && !loading && (
        <div className="rounded-xl border border-[var(--accent-brass)]/30 bg-[#fdf8ee] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <LottiePlayer src="/lottie/scan-doc.json" className="h-10 w-10" />
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-semibold text-[var(--ink-primary)]">See what a scan looks like</div>
              <p className="text-xs text-[var(--ink-muted)]">3 risky clauses found, explained in Urdu — try a sample agreement</p>
            </div>
          </div>
          <a
            href="/agreement?sample=1"
            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[var(--accent-brass)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Try sample
          </a>
        </div>
      )}

      {/* Results — auto-scrolled to on submit */}
      {result && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-4 kg-animate-pop">
          {/* "Start over" escape hatch */}
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-brass)]">
              {t("analysisResult")}
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--accent-emerald)] transition-colors min-h-[36px] px-2 cursor-pointer"
            >
              {t("checkAnotherAgreement")}
            </button>
          </div>

          <AgreementTerms
            rent={result.rent}
            deposit={result.deposit}
            notice_period={result.notice_period}
            flagged_clauses={result.flagged_clauses || []}
            urdu_explanation={result.urdu_explanation}
            approved={approved}
            caseId={caseId}
          />
        </div>
      )}
    </div>
  );
}
