"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { CameraFrame } from "@/components/CameraFrame";
import { JourneyStepper } from "@/components/JourneyStepper";
import { MoveOutComparison } from "@/components/MoveOutComparison";
import { FramePreviewGrid } from "@/components/FramePreviewGrid";
import { AuthPromptDialog } from "@/components/AuthPromptDialog";
import { CheckCircle2, ArrowRight, FileText } from "@/components/icons";
import { ErrorState } from "@/components/ErrorState";
import { postInspect, postMoveout, saveCaseLocally } from "@/lib/api";
import { getAccessToken, saveReturnUrl } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface Frame {
  dataUrl: string;
  timestamp: string;
  room: string;
}

const ROOM_OPTIONS = [
  { id: "Bedroom 1", key: "roomBedroom1" },
  { id: "Bedroom 2", key: "roomBedroom2" },
  { id: "Living Room", key: "roomLivingRoom" },
  { id: "Kitchen", key: "roomKitchen" },
  { id: "Bathroom", key: "roomBathroom" },
  { id: "Balcony", key: "roomBalcony" },
] as const;

/** Load saved inspect cases from localStorage to pre-populate rooms */
function loadSavedInspectRooms(): string[] {
  if (!getAccessToken()) return [];
  try {
    const raw = localStorage.getItem("kg_cases");
    if (!raw) return [];
    const cases: Array<{ id: string; label?: string; data?: any }> = JSON.parse(raw);
    const rooms = new Set<string>();
    for (const c of cases) {
      if (c.data?.endpoint === "/inspect" && c.data?.move_in_record?.room) {
        rooms.add(String(c.data.move_in_record.room));
      } else {
        const detailRaw = localStorage.getItem(`kg_case_${c.id}`);
        if (detailRaw) {
          const detail = JSON.parse(detailRaw);
          if (detail?.endpoint === "/inspect" && detail?.move_in_record?.room) {
            rooms.add(String(detail.move_in_record.room));
          }
        }
      }
    }
    return Array.from(rooms);
  } catch {
    return [];
  }
}

export default function MoveOutPage() {
  const t = useTranslations();
  const router = useRouter();
  const [savedRooms, setSavedRooms] = useState<string[]>([]);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<string>("Living Room");
  const [moveInFrames, setMoveInFrames] = useState<Frame[]>([]);
  const [moveOutFrames, setMoveOutFrames] = useState<Frame[]>([]);
  const [narration, setNarration] = useState("");
  const [stage, setStage] = useState<"movein" | "moveout">("movein");
  const [skipMoveIn, setSkipMoveIn] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setIsSignedIn(!!getAccessToken());
    const rooms = loadSavedInspectRooms();
    setSavedRooms(rooms);
    let restored = false;
    try {
      const raw = sessionStorage.getItem("kg_draft_moveout");
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.selectedRoom === "string") setSelectedRoom(d.selectedRoom);
        if (Array.isArray(d.moveInFrames)) setMoveInFrames(d.moveInFrames);
        if (Array.isArray(d.moveOutFrames)) setMoveOutFrames(d.moveOutFrames);
        if (typeof d.narration === "string") setNarration(d.narration);
        if (d.stage === "movein" || d.stage === "moveout") setStage(d.stage);
        if (typeof d.skipMoveIn === "boolean") setSkipMoveIn(d.skipMoveIn);
        if (d.result) setResult(d.result);
        if (d.caseId) setCaseId(d.caseId);
        restored = true;
      }
    } catch {}
    if (!restored && rooms.length > 0) {
      setSelectedRoom(rooms[0]);
      setStage("moveout");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(
        "kg_draft_moveout",
        JSON.stringify({
          selectedRoom,
          moveInFrames,
          moveOutFrames,
          narration,
          stage,
          skipMoveIn,
          result,
          caseId,
        })
      );
    } catch {}
  }, [hydrated, selectedRoom, moveInFrames, moveOutFrames, narration, stage, skipMoveIn, result, caseId]);

  const handleMoveInFrame = useCallback(
    (dataUrl: string) => {
      setMoveInFrames((prev) => [
        ...prev,
        { dataUrl, timestamp: new Date().toISOString(), room: selectedRoom },
      ]);
    },
    [selectedRoom]
  );

  const handleMoveOutFrame = useCallback(
    (dataUrl: string) => {
      setMoveOutFrames((prev) => [
        ...prev,
        { dataUrl, timestamp: new Date().toISOString(), room: selectedRoom },
      ]);
    },
    [selectedRoom]
  );

  const removeMoveInFrame = useCallback((index: number) => {
    setMoveInFrames((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const removeMoveOutFrame = useCallback((index: number) => {
    setMoveOutFrames((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const submitMoveIn = () => {
    setStage("moveout");
  };

  const submitMoveOut = async () => {
    setLoading(true);
    setError(null);
    try {
      const outInspect = await postInspect({
        room: selectedRoom || "move-out",
        frames: moveOutFrames.map((f) => f.dataUrl),
        narration: narration.trim() || undefined,
      });

      let inData: any = null;
      if (moveInFrames.length > 0) {
        const inInspect = await postInspect({
          room: selectedRoom || "move-in",
          frames: moveInFrames.map((f) => f.dataUrl),
        });
        inData = inInspect.result?.data ?? inInspect.result;
      }

      const outData = outInspect.result?.data ?? outInspect.result;

      const moveInRecord = {
        room: selectedRoom,
        defects: inData?.defects || [],
        frames: moveInFrames.map((f, idx) => ({
          frame_id: `in_${idx}`,
          room: f.room,
          timestamp: f.timestamp,
        })),
      };

      const moveOutRecord = {
        room: selectedRoom,
        defects: outData?.defects || [],
        frames: moveOutFrames.map((f, idx) => ({
          frame_id: `out_${idx}`,
          room: f.room,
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

      if (payload?.demand_letter_html) {
        try {
          localStorage.setItem("kg_letter", payload.demand_letter_html);
        } catch {}
      }

      if (res.case_id) {
        saveCaseLocally(res.case_id, `${t("moveoutTitle")} — ${selectedRoom}`, {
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

  const hasSavedMoveIn = savedRooms.length > 0;
  const moveOutLocked = moveInFrames.length === 0 && !hasSavedMoveIn && !skipMoveIn;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <JourneyStepper currentStep={3} />

      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          {t("moveoutTitle")}
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          {t("step3Desc")}
        </p>
      </div>

      {/* Prompt to load saved move-in inspections if signed out */}
      {!isSignedIn && !hasSavedMoveIn && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--ink-muted)]">
            Saved move-in inspections from your account? Sign in to load your rooms.
          </span>
          <Link
            href="/login"
            onClick={() => saveReturnUrl()}
            className="font-semibold text-[var(--accent-emerald)] hover:underline"
          >
            Sign in →
          </Link>
        </div>
      )}

      {/* Saved rooms from /inspect — automatically unlocks Move-out */}
      {hasSavedMoveIn && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#0f3d2e]">
              {t("savedMoveInLoaded")}
            </span>
            <Link
              href="/inspect"
              className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline"
            >
              {t("addMoreRooms")}
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {savedRooms.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedRoom(r)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors",
                  selectedRoom === r
                    ? "bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)]"
                    : "bg-white text-[#0f3d2e] border-emerald-200 hover:border-[var(--accent-emerald)]"
                )}
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>{r}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step tabs */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Move-out steps">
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
              : moveInFrames.length > 0 || hasSavedMoveIn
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
                  : moveInFrames.length > 0 || hasSavedMoveIn
                  ? "bg-[var(--accent-emerald)] text-white"
                  : "bg-[var(--border-hairline)] text-[var(--ink-muted)]"
              )}
            >
              {(moveInFrames.length > 0 || hasSavedMoveIn) && stage !== "movein" ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                "1"
              )}
            </span>
            <span className="truncate">{t("moveInRecord")}</span>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={stage === "moveout"}
          aria-controls="panel-moveout"
          aria-disabled={moveOutLocked}
          disabled={moveOutLocked}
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
        </button>
      </div>

      {/* Active step panel */}
      <div
        key={stage}
        id={`panel-${stage}`}
        role="tabpanel"
        className="kg-animate-pop rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-5 shadow-sm"
      >
        {/* Room Tagging Selector */}
        <div className="space-y-2 pb-3 border-b border-[var(--border-hairline)]">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("selectRoomToCompare")}
            </label>
            <span className="text-xs font-semibold text-[var(--accent-emerald)]">
              {selectedRoom}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ROOM_OPTIONS.map((opt) => {
              const active = selectedRoom === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedRoom(opt.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)]"
                      : "bg-[#fbf9f5] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-[var(--accent-emerald)]/40"
                  )}
                >
                  {t(opt.key)}
                </button>
              );
            })}
          </div>
        </div>

        {stage === "movein" ? (
          <>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {t("moveInGalleryHint")}
            </p>

            {/* Supportive, non-shaming escape hatch */}
            {!skipMoveIn && moveInFrames.length === 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    {t("noMoveInPhotosTitle")}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t("noMoveInPhotosDesc")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSkipMoveIn(true);
                    setStage("moveout");
                  }}
                  className="shrink-0 rounded-xl border border-[var(--border-hairline)] bg-white px-3.5 min-h-[38px] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[#f3efe6] cursor-pointer transition-colors"
                >
                  {t("skipToMoveOut")}
                </button>
              </div>
            )}

            <CameraFrame onFrameCaptured={handleMoveInFrame} />

            <FramePreviewGrid
              frames={moveInFrames}
              onRemove={removeMoveInFrame}
              label={t("moveInRecord")}
            />

            <Button
              onClick={submitMoveIn}
              disabled={moveInFrames.length === 0 && !hasSavedMoveIn && !skipMoveIn}
              className="w-full h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold disabled:opacity-50"
            >
              {moveInFrames.length === 0 && !hasSavedMoveIn && !skipMoveIn
                ? t("capturePhotosFirst")
                : t("continueToMoveOut")}
            </Button>
          </>
        ) : (
          <>
            <CameraFrame onFrameCaptured={handleMoveOutFrame} />

            <FramePreviewGrid
              frames={moveOutFrames}
              onRemove={removeMoveOutFrame}
              label={t("moveOutRecord")}
            />

            {/* Clear Voice-to-Text Move-out Notes */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label htmlFor="moveout-notes" className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {t("moveoutNotesLabel")}
                </label>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {t("voiceNoteClarify")}
                </span>
              </div>
              <div className="flex gap-2.5 items-start">
                <MicButton
                  onResult={(transcript) =>
                    setNarration((prev) => (prev ? `${prev} ${transcript}` : transcript))
                  }
                  label={t("speakText")}
                  className="h-11 px-3.5 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shrink-0"
                />
                <textarea
                  id="moveout-notes"
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  placeholder={t("moveoutNotesPlaceholder")}
                  rows={2}
                  className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-none"
                />
              </div>
            </div>

            {moveOutFrames.length > 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    {t("submissionPreviewTitle")}
                  </span>
                  <span className="text-xs font-semibold text-[var(--accent-emerald)]">
                    {selectedRoom}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-2.5 flex flex-col gap-2">
                    <div className="font-semibold text-[var(--ink-primary)]">
                      {t("moveInRecord")}
                    </div>
                    {moveInFrames.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {moveInFrames.map((f, idx) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={`${f.timestamp}-${idx}`}
                            src={f.dataUrl}
                            alt={`${f.room} #${idx + 1}`}
                            className="size-12 rounded-md object-cover border border-[var(--border-hairline)]"
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-[var(--ink-muted)]">
                        {hasSavedMoveIn
                          ? t("usingSavedInspection")
                          : t("moveOutOnlyRecord")}
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-2.5 flex flex-col gap-2">
                    <div className="font-semibold text-[var(--ink-primary)]">
                      {t("moveOutRecord")} ({moveOutFrames.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {moveOutFrames.map((f, idx) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={`${f.timestamp}-${idx}`}
                          src={f.dataUrl}
                          alt={`${f.room} #${idx + 1}`}
                          className="size-12 rounded-md object-cover border border-[var(--border-hairline)]"
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {narration.trim() && (
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-2 text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {t("notesLabel")}:{" "}
                    </span>
                    {narration.trim()}
                  </div>
                )}
              </div>
            )}

            <Button
              onClick={submitMoveOut}
              disabled={loading || moveOutFrames.length === 0}
              className="w-full h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold disabled:opacity-50"
            >
              {loading
                ? t("loading")
                : moveOutFrames.length === 0
                ? t("captureMoveOutPhotosFirst")
                : t("compareAndGenerateLetter")}
            </Button>
          </>
        )}
      </div>

      {/* Preview of Final Output (motivating preview before submit) */}
      {!result && (
        <section
          aria-label={t("moveoutOutputPreviewTitle")}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-4 space-y-3"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {t("moveoutOutputPreviewTitle")}
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white border border-[var(--border-hairline)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink-primary)]">{t("moveoutPreviewCompareTitle")}</div>
              <p className="text-[var(--ink-muted)] leading-relaxed">{t("moveoutPreviewCompareDesc")}</p>
            </div>
            <div className="rounded-xl bg-white border border-[var(--border-hairline)] p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ink-primary)]">
                <FileText className="h-3.5 w-3.5 text-[var(--accent-brass)]" aria-hidden="true" />
                <span>{t("moveoutPreviewLetterTitle")}</span>
              </div>
              <p className="text-[var(--ink-muted)] leading-relaxed">{t("moveoutPreviewLetterDesc")}</p>
            </div>
          </div>
        </section>
      )}

      {error && (
        <ErrorState
          message={error}
          onRetry={moveOutFrames.length > 0 ? submitMoveOut : undefined}
          onDismiss={() => setError(null)}
          navActions={[
            { label: t("backToHome"), href: "/", icon: "home" },
            { label: t("inspect"), href: "/inspect", icon: "inspect" },
          ]}
        />
      )}

      {result && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">{t("differences")}</h2>
          <MoveOutComparison differences={result.differences || []} />
          {result.demand_letter_html && (
            <Button
              type="button"
              onClick={() =>
                requireAuth("Sign in to generate and download your Deposit Return Letter", () => {
                  router.push("/letter");
                })
              }
              className="w-full h-12 rounded-xl bg-[var(--accent-brass)] text-white hover:opacity-95 font-medium"
            >
              {t("letterTitle")}
            </Button>
          )}
          {caseId && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                requireAuth("Sign in to get Landlord Acknowledgment", () => {
                  router.push(`/ack/${caseId}`);
                })
              }
              className="w-full h-12 rounded-xl font-medium"
            >
              {t("ackTitle")}
            </Button>
          )}
        </section>
      )}

      <AuthPromptDialog
        open={authDialog.open}
        onOpenChange={(open) => setAuthDialog((prev) => ({ ...prev, open }))}
        featureTitle={authDialog.title}
      />
    </div>
  );
}
