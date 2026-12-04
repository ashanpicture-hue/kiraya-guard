"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { AgreementTerms } from "@/components/AgreementTerms";
import { MicButton } from "@/components/MicButton";
import { CameraFrame } from "@/components/CameraFrame";
import { JourneyStepper } from "@/components/JourneyStepper";
import { ScanGateOverlay } from "@/components/MotionEffects";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { streamAgreement, saveCaseLocally } from "@/lib/api";
import { downscaleImage } from "@/lib/utils";
import { CheckCircle2, FileText } from "@/components/icons";
import { ErrorState } from "@/components/ErrorState";
import { cn } from "@/lib/utils";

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

type InputMode = "upload" | "paste" | "camera";

function AgreementPageContent() {
  const t = useTranslations();
  const { locale } = useAppLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSample = searchParams.get("sample") === "1";
  const resultsRef = useRef<HTMLDivElement>(null);

  const [inputMode, setInputMode] = useState<InputMode>("upload");
  const [image, setImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [agreementText, setAgreementText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [inputExpanded, setInputExpanded] = useState(true);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const isSample =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("sample") === "1";

    if (!isSample) {
      try {
        const raw = sessionStorage.getItem("kg_draft_agreement");
        if (raw) {
          const d = JSON.parse(raw);
          if (d.inputMode) setInputMode(d.inputMode);
          if (typeof d.agreementText === "string") setAgreementText(d.agreementText);
          if (typeof d.fileName === "string" || d.fileName === null) setFileName(d.fileName);
          if (d.result) {
            setResult(d.result);
            setCaseId(d.caseId ?? null);
            setApproved(typeof d.approved === "boolean" ? d.approved : null);
            setSubmitted(!!d.submitted);
            setInputExpanded(d.inputExpanded ?? false);
          }
        }
      } catch {}
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(
        "kg_draft_agreement",
        JSON.stringify({
          inputMode,
          agreementText,
          fileName,
          result,
          caseId,
          approved,
          submitted,
          inputExpanded,
        })
      );
    } catch {}
  }, [hydrated, inputMode, agreementText, fileName, result, caseId, approved, submitted, inputExpanded]);

  useEffect(() => {
    if (isSample) {
      setAgreementText(
        "TENANCY AGREEMENT\nMonthly Rent: PKR 45,000\nSecurity Deposit: PKR 135,000 (3 months)\nNotice Period: 15 days\nClause 7: Landlord may forfeit the entire security deposit for any paint fade or normal wear and tear.\nClause 11: Landlord may enter the premises at any time without prior notice.\nClause 14: Tenant is responsible for all structural and plumbing repairs regardless of cause."
      );
      setInputMode("paste");
      setApproved(false);
      setCaseId("sample-demo");
      setResult({
        rent: 45000,
        deposit: 135000,
        notice_period: locale === "ur" ? "15 دن" : "15 days",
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
      setInputExpanded(false);
      setError(null);
    }
  }, [isSample, locale]);

  useEffect(() => {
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
    setFileName(file.name);
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
      return;
    }
    const dataUrl = await downscaleImage(file);
    setImage(dataUrl);
  };

  const handleSubmit = async () => {
    if (!hasInput) return;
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
      setSubmitted(true);
      setInputExpanded(false);

      if (res.case_id) {
        saveCaseLocally(res.case_id, t("agreementTitle"), {
          endpoint: "/agreement",
          result: checker,
        });
      }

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
    setFileName(null);
    setAgreementText("");
    setResult(null);
    setCaseId(null);
    setApproved(null);
    setSubmitted(false);
    setInputExpanded(true);
    setError(null);
    setTurnstileToken(null);
    if (isSample) {
      router.replace("/agreement");
    }
  };

  const isCollapsed = submitted && result && !inputExpanded;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Journey Stepper — Explains 01 -> 02 -> 03 */}
      <JourneyStepper currentStep={1} />

      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("agreementTitle")}</h1>
        <p className="text-sm text-[var(--ink-muted)]">{t("step1Desc")}</p>
      </div>

      {/* Collapsed Input Summary Bar after scanning */}
      {isCollapsed ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-white px-4 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-5 w-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--ink-primary)]">
                {t("agreementAnalyzedLabel")}
              </div>
              <div className="text-xs text-[var(--ink-muted)] truncate">
                {fileName || (image ? t("imageUploaded") : t("pastedAgreementSummary"))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInputExpanded(true)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[#fbf9f5] px-3 min-h-[36px] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[#f3efe6] cursor-pointer transition-colors"
            >
              {t("editInput")}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg px-3 min-h-[36px] text-xs font-semibold text-[var(--accent-emerald)] hover:bg-emerald-50 cursor-pointer transition-colors"
            >
              {t("checkAnotherAgreement")}
            </button>
          </div>
        </div>
      ) : (
        /* Input card — 3 focused tabs */
        <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-white shadow-sm overflow-hidden">
          <ScanGateOverlay active={loading} label={loadingStage || t("loading")} />

          {/* 3 Focused Input Tabs */}
          <div role="tablist" aria-label="Agreement input method" className="grid grid-cols-3 border-b border-[var(--border-hairline)]">
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === "upload"}
              disabled={loading}
              onClick={() => setInputMode("upload")}
              className={cn(
                "flex items-center justify-center gap-1.5 py-3 px-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50",
                inputMode === "upload"
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[#fbf9f5] text-[var(--ink-muted)] hover:bg-[#f3efe6] hover:text-[var(--ink-primary)]"
              )}
            >
              <UploadIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("uploadFileTab")}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === "paste"}
              disabled={loading}
              onClick={() => setInputMode("paste")}
              className={cn(
                "flex items-center justify-center gap-1.5 py-3 px-2 text-xs font-semibold transition-colors border-s border-[var(--border-hairline)] cursor-pointer disabled:opacity-50",
                inputMode === "paste"
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[#fbf9f5] text-[var(--ink-muted)] hover:bg-[#f3efe6] hover:text-[var(--ink-primary)]"
              )}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("pasteTextTab")}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === "camera"}
              disabled={loading}
              onClick={() => setInputMode("camera")}
              className={cn(
                "flex items-center justify-center gap-1.5 py-3 px-2 text-xs font-semibold transition-colors border-s border-[var(--border-hairline)] cursor-pointer disabled:opacity-50",
                inputMode === "camera"
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[#fbf9f5] text-[var(--ink-muted)] hover:bg-[#f3efe6] hover:text-[var(--ink-primary)]"
              )}
            >
              <CameraIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("takePhotoTab")}</span>
            </button>
          </div>

          <div className={cn("p-5 space-y-4 transition-opacity", loading && "opacity-60 pointer-events-none select-none")}>
            {inputMode === "upload" && (
              <div className="space-y-3">
                <input
                  type="file"
                  accept="image/*,.pdf,application/pdf"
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
                    "flex flex-col items-center justify-center gap-1.5 w-full min-h-[112px] p-4 rounded-xl border-2 border-dashed border-[var(--accent-emerald)]/40 bg-[#fbf9f5] text-center transition-colors",
                    loading ? "cursor-not-allowed opacity-50" : "hover:bg-[#f3efe6] cursor-pointer"
                  )}
                >
                  <UploadIcon className="h-5 w-5 text-[var(--accent-emerald)]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[var(--accent-emerald)]">
                    {image ? t("replaceImage") : t("uploadAgreementPhotoOrPdf")}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {t("uploadFormatsPrefix")}{" "}
                    <bdi dir="ltr" className="font-mono font-medium">
                      PDF, JPG, PNG
                    </bdi>
                  </span>
                  <span className="mt-1 inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t("stampPaperPagesBadge")}
                  </span>
                </label>

                {image && (
                  <div className="relative rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[#fbf9f5]">
                    {image.startsWith("data:application/pdf") ? (
                      <div className="p-4 flex items-center gap-3">
                        <FileText className="h-6 w-6 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                            {fileName || "Agreement.pdf"}
                          </div>
                          <div className="text-xs text-[var(--ink-muted)]">{t("pdfReadyForReview")}</div>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={image}
                        alt={t("agreementTitle")}
                        className="w-full max-h-48 object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setImage(null);
                        setFileName(null);
                      }}
                      className="absolute top-2 end-2 h-8 w-8 rounded-full bg-[#161b18]/75 text-white text-xs flex items-center justify-center hover:bg-[#161b18] transition-colors cursor-pointer"
                      aria-label={t("close")}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            )}

            {inputMode === "paste" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="agreement-text" className="text-xs font-semibold text-[var(--ink-muted)]">
                    {t("orPasteText")}
                  </label>
                  <MicButton
                    onResult={(transcript) =>
                      setAgreementText((prev) => (prev ? `${prev}\n${transcript}` : transcript))
                    }
                    label={t("speakText")}
                    className="h-8 px-3 rounded-lg bg-[#fbf9f5] border border-[var(--border-hairline)] text-[var(--ink-primary)] hover:bg-[#f3efe6] text-xs"
                  />
                </div>
                <textarea
                  id="agreement-text"
                  value={agreementText}
                  disabled={loading}
                  onChange={(e) => setAgreementText(e.target.value)}
                  placeholder={t("pastePlaceholder")}
                  rows={6}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-none disabled:cursor-not-allowed"
                />
              </div>
            )}

            {inputMode === "camera" && (
              <CameraFrame
                onFrameCaptured={(dataUrl) => {
                  setImage(dataUrl);
                  setFileName("Camera capture");
                  setInputMode("upload");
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

            {/* Primary Action Area — Always visible Submit CTA */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasInput || loading}
                className={cn(
                  "kg-press w-full inline-flex items-center justify-center gap-2 min-h-[52px] rounded-xl text-sm font-bold transition-all",
                  hasInput && !loading
                    ? "bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shadow-sm cursor-pointer"
                    : "bg-[var(--accent-emerald)]/45 text-white/90 cursor-not-allowed"
                )}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
                    {loadingStage || t("loading")}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t("checkAgreement")}</span>
                  </>
                )}
              </button>

              {!hasInput && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed rtl:leading-[1.95]">
                    {t("addAgreementHint")}
                  </p>
                  <Link
                    href="/agreement?sample=1"
                    className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[var(--accent-brass)] px-4 min-h-[40px] text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                  >
                    {t("exploreSampleReport")}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <ErrorState
          message={error}
          onRetry={hasInput ? handleSubmit : undefined}
          onDismiss={() => setError(null)}
          navActions={[
            { label: t("backToHome"), href: "/", icon: "home" },
            { label: t("inspect"), href: "/inspect", icon: "inspect" },
          ]}
        />
      )}

      {/* Results — immediately visible above the fold when input card collapses */}
      {result && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-4 kg-animate-pop">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-brass)]">
              {t("analysisResult")}
            </h2>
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

export default function AgreementPage() {
  return (
    <Suspense fallback={null}>
      <AgreementPageContent />
    </Suspense>
  );
}
