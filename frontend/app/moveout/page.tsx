"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { CameraFrame } from "@/components/CameraFrame";
import { MoveOutComparison } from "@/components/MoveOutComparison";
import { CheckCircle2, ArrowRight } from "@/components/icons";
import { postInspect, postMoveout, saveCaseLocally } from "@/lib/api";
import { cn } from "@/lib/utils";
import { logProductWorkflow, trackEvent } from "@/lib/analytics";

interface Frame {
  dataUrl: string;
  timestamp: string;
}

/** Load saved inspect cases from localStorage to pre-populate rooms */
function loadSavedInspectRooms(): string[] {
  try {
    const raw = localStorage.getItem("kg_cases");
    if (!raw) return [];
    const cases: Array<{ id: string; label: string; data: any }> = JSON.parse(raw);
    return cases
      .filter((c) => c.data?.endpoint === "/inspect" && c.data?.move_in_record?.room)
      .map((c) => c.data.move_in_record.room as string);
  } catch {
    return [];
  }
}

export default function MoveOutPage() {
  const t = useTranslations();
  const [moveInFrames, setMoveInFrames] = useState<Frame[]>([]);
  const [moveOutFrames, setMoveOutFrames] = useState<Frame[]>([]);
  const [narration, setNarration] = useState("");
  const [result, setResult] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<"movein" | "moveout">("movein");
  const [savedRooms, setSavedRooms] = useState<string[]>([]);
  const [skipMoveIn, setSkipMoveIn] = useState(false);

  useEffect(() => {
    setSavedRooms(loadSavedInspectRooms());
  }, []);

  const handleMoveInFrame = useCallback((dataUrl: string) => {
    setMoveInFrames((prev) => [
      ...prev,
      { dataUrl, timestamp: new Date().toISOString() },
    ]);
  }, []);

  const handleMoveOutFrame = useCallback((dataUrl: string) => {
    setMoveOutFrames((prev) => [
      ...prev,
      { dataUrl, timestamp: new Date().toISOString() },
    ]);
  }, []);

  const submitMoveIn = () => {
    setStage("moveout");
  };

  const submitMoveOut = async () => {
    setLoading(true);
    setError(null);
    try {
      const outInspect = await postInspect({
        room: "move-out",
        frames: moveOutFrames.map((f) => f.dataUrl),
        narration: narration || undefined,
      });

      let inData: any = null;
      if (moveInFrames.length > 0) {
        const inInspect = await postInspect({
          room: "move-in",
          frames: moveInFrames.map((f) => f.dataUrl),
          narration: narration || undefined,
        });
        inData = inInspect.result?.data ?? inInspect.result;
      }

      const outData = outInspect.result?.data ?? outInspect.result;

      const moveInRecord = {
        room: inData?.room || (skipMoveIn ? "skipped" : "move-in"),
        defects: inData?.defects || [],
        frames: moveInFrames.map((f, idx) => ({
          frame_id: `frame_${idx}`,
          timestamp: f.timestamp,
        })),
        ...(skipMoveIn ? { note: "No move-in photos — weaker comparison" } : {}),
      };

      const moveOutRecord = {
        room: outData?.room || "move-out",
        defects: outData?.defects || [],
        frames: moveOutFrames.map((f, idx) => ({
          frame_id: `frame_${idx}`,
          timestamp: f.timestamp,
        })),
      };

      const res = await postMoveout({
        move_in_record: moveInRecord,
        move_out_record: moveOutRecord,
      });

      const checker = res.result;
      const payload = checker?.data ?? checker;

      setCaseId(res.case_id);
      setResult(payload);
      const differenceCount = Array.isArray(payload?.differences) ? payload.differences.length : 0;
      const demandLetterAvailable = Boolean(payload?.demand_letter_html);
      trackEvent("moveout_comparison_completed", {
        move_in_photo_count: moveInFrames.length,
        move_out_photo_count: moveOutFrames.length,
        move_in_skipped: skipMoveIn,
        difference_count: differenceCount,
        demand_letter_available: demandLetterAvailable,
      });
      logProductWorkflow("moveout_comparison", {
        move_in_photo_count: moveInFrames.length,
        move_out_photo_count: moveOutFrames.length,
        move_in_skipped: skipMoveIn,
        difference_count: differenceCount,
        demand_letter_available: demandLetterAvailable,
      });

      if (payload?.demand_letter_html) {
        try {
          localStorage.setItem("kg_letter", payload.demand_letter_html);
        } catch {}
      }

      if (res.case_id) {
        saveCaseLocally(res.case_id, t("moveoutTitle"), {
          endpoint: "/moveout",
          move_in_record: moveInRecord,
          move_out_record: moveOutRecord,
          result: checker,
        });
      }
    } catch (err: any) {
      setError(err.message || t("error"));
    } finally {
      setLoading(false);
    }
  };

  const moveOutLocked = moveInFrames.length === 0 && !skipMoveIn;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          {t("moveoutTitle")}
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          {t("step3Desc")}
        </p>
      </div>

      {/* Step tabs */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Move-out steps">
        {/* Tab 1 — Move-In Record */}
        <button
          type="button"
          role="tab"
          aria-selected={stage === "movein"}
          aria-controls="panel-movein"
          onClick={() => setStage("movein")}
          className={cn(
            "relative flex items-center justify-between gap-2 py-3 px-4 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer",
            stage === "movein"
              ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-white shadow-sm"
              : moveInFrames.length > 0
              ? "border-[var(--accent-emerald)]/40 bg-emerald-50/60 text-[var(--accent-emerald)]"
              : "border-[var(--border-hairline)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-emerald)]/30 hover:bg-[#fbf9f5]"
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                stage === "movein"
                  ? "bg-white/25 text-white"
                  : moveInFrames.length > 0
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[var(--border-hairline)] text-[var(--ink-muted)]"
              )}
            >
              {moveInFrames.length > 0 && stage !== "movein" ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                "1"
              )}
            </span>
            <span className="truncate">{t("moveInRecord")}</span>
          </span>
          {moveInFrames.length > 0 && stage === "movein" && (
            <span className="shrink-0 text-xs font-normal opacity-80">
              {moveInFrames.length} photo{moveInFrames.length !== 1 ? "s" : ""}
            </span>
          )}
        </button>

        {/* Tab 2 — Move-Out Record */}
        <button
          type="button"
          role="tab"
          aria-selected={stage === "moveout"}
          aria-controls="panel-moveout"
          aria-disabled={moveOutLocked}
          disabled={moveOutLocked}
          title={moveOutLocked ? "Capture move-in photos first" : undefined}
          onClick={() => !moveOutLocked && setStage("moveout")}
          className={cn(
            "relative flex items-center justify-between gap-2 py-3 px-4 rounded-xl border-2 text-sm font-semibold transition-all",
            moveOutLocked
              ? "border-dashed border-[var(--border-hairline)] bg-white/50 text-[var(--ink-muted)]/50 cursor-not-allowed opacity-60"
              : stage === "moveout"
              ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-white shadow-sm cursor-pointer"
              : moveOutFrames.length > 0
              ? "border-[var(--accent-emerald)]/40 bg-emerald-50/60 text-[var(--accent-emerald)] cursor-pointer"
              : "border-[var(--border-hairline)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-emerald)]/30 hover:bg-[#fbf9f5] cursor-pointer"
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                moveOutLocked
                  ? "bg-[var(--border-hairline)] text-[var(--ink-muted)]/50"
                  : stage === "moveout"
                  ? "bg-white/25 text-white"
                  : moveOutFrames.length > 0
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[var(--border-hairline)] text-[var(--ink-muted)]"
              )}
            >
              {!moveOutLocked && moveOutFrames.length > 0 && stage !== "moveout" ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                "2"
              )}
            </span>
            <span className="truncate">{t("moveOutRecord")}</span>
          </span>
          {moveOutLocked && (
            <span className="text-[10px] font-normal shrink-0">{t("completeStep1First")}</span>
          )}
        </button>
      </div>

      {/* Locked hint banner — only visible when user is on movein and has 0 frames */}
      {stage === "movein" && moveInFrames.length === 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--accent-brass)]/30 bg-[#fdf8ee] px-4 py-3">
          <ArrowRight className="h-4 w-4 mt-0.5 text-[var(--accent-brass)] shrink-0 rtl:rotate-180" aria-hidden="true" />
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            <span className="font-semibold text-[var(--ink-primary)]">{t("startHereMoveIn")}</span>{" "}
            {t("startHereMoveInDesc")}
          </p>
        </div>
      )}

      {/* Active step panel */}
      <div
        key={stage}
        id={`panel-${stage}`}
        role="tabpanel"
        className="kg-animate-pop rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-4 shadow-sm"
      >
        {/* Step label inside panel */}
        <div className="pb-1 border-b border-[var(--border-hairline)]">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {stage === "movein" ? t("moveInRecord") : t("moveOutRecord")}
          </span>
        </div>

        {stage === "movein" ? (
          <>
            {/* Saved rooms from previous inspection */}
            {savedRooms.length > 0 && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                <span className="font-semibold">Rooms from your inspection: </span>
                {savedRooms.join(", ")} — your move-in photos are already saved.
              </div>
            )}

            {/* Skip escape */}
            {!skipMoveIn && moveInFrames.length === 0 && (
              <button
                type="button"
                onClick={() => { setSkipMoveIn(true); setStage("moveout"); }}
                className="text-xs text-[var(--ink-muted)] underline underline-offset-2 hover:text-[var(--ink-primary)] transition-colors"
              >
                I don&apos;t have move-in photos — continue anyway (weaker report)
              </button>
            )}

            <CameraFrame onFrameCaptured={handleMoveInFrame} />
            {moveInFrames.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("framesCaptured", { count: moveInFrames.length })}
              </div>
            )}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <MicButton
                  onResult={(transcript) => setNarration(transcript)}
                  className="h-12 w-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)]"
                />
                <span className="text-[10px] text-[var(--ink-muted)]">{t("speakByVoice")}</span>
              </div>
              <Button
                onClick={submitMoveIn}
                disabled={moveInFrames.length === 0 && !skipMoveIn}
                className="flex-1 h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-medium disabled:opacity-50"
              >
                {moveInFrames.length === 0 && !skipMoveIn
                  ? t("capturePhotosFirst")
                  : t("continueToMoveOut")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <CameraFrame onFrameCaptured={handleMoveOutFrame} />
            {moveOutFrames.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("framesCaptured", { count: moveOutFrames.length })}
              </div>
            )}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <MicButton
                  onResult={(transcript) => setNarration(transcript)}
                  className="h-12 w-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)]"
                />
                <span className="text-[10px] text-[var(--ink-muted)]">{t("speakByVoice")}</span>
              </div>
              <Button
                onClick={submitMoveOut}
                disabled={loading || moveOutFrames.length === 0}
                className="flex-1 h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-medium disabled:opacity-50"
              >
                {loading
                  ? t("loading")
                  : moveOutFrames.length === 0
                  ? t("captureMoveOutPhotosFirst")
                  : t("submit")}
              </Button>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800">
          {error}
        </div>
      )}

      {result && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">{t("differences")}</h2>
          <MoveOutComparison differences={result.differences || []} />
          {result.demand_letter_html && (
            <Link href="/letter" className="block">
              <Button className="w-full h-12 rounded-xl bg-[var(--accent-brass)] text-white hover:opacity-95 font-medium">
                {t("letterTitle")}
              </Button>
            </Link>
          )}
          {caseId && (
            <Link href={`/ack/${caseId}`} className="block">
              <Button className="w-full h-12 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5]">
                {t("ackTitle")}
              </Button>
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
