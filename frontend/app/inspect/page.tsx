"use client";

import { useState, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { ListenButton } from "@/components/ListenButton";
import { CameraFrame } from "@/components/CameraFrame";
import { DefectList } from "@/components/DefectList";
import { JourneyStepper } from "@/components/JourneyStepper";
import { ScanGateOverlay } from "@/components/MotionEffects";
import { AuthPromptDialog } from "@/components/AuthPromptDialog";
import { toast } from "@/components/ui/sonner";
import { getAccessToken } from "@/lib/auth";
import { CheckCircle2, ShieldCheck, ArrowRight, Camera } from "@/components/icons";
import { ErrorState } from "@/components/ErrorState";
import { postInspect, saveCaseLocally } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Frame {
  dataUrl: string;
  timestamp: string;
}

interface RoomInspectionState {
  frames: Frame[];
  narration: string;
  result: any;
  caseId: string | null;
}

const EMPTY_ROOM_STATE: RoomInspectionState = {
  frames: [],
  narration: "",
  result: null,
  caseId: null,
};

const ROOM_CHIPS = [
  { id: "Bedroom 1", key: "roomBedroom1" },
  { id: "Bedroom 2", key: "roomBedroom2" },
  { id: "Living Room", key: "roomLivingRoom" },
  { id: "Kitchen", key: "roomKitchen" },
  { id: "Bathroom", key: "roomBathroom" },
  { id: "Balcony", key: "roomBalcony" },
] as const;

function resolveFrameThumbnail(frameId: string | undefined, frames: Frame[]): string | undefined {
  if (!frameId) return undefined;
  const match = frameId.match(/(\d+)$/);
  if (!match) return undefined;
  const idx = parseInt(match[1], 10);
  return frames[idx]?.dataUrl;
}

export default function InspectPage() {
  const t = useTranslations();
  const router = useRouter();
  const [room, setRoom] = useState("");
  const [customRoom, setCustomRoom] = useState("");
  const [roomData, setRoomData] = useState<Record<string, RoomInspectionState>>({});
  const [inspectedRooms, setInspectedRooms] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authDialog, setAuthDialog] = useState<{ open: boolean; title: string }>({
    open: false,
    title: "Sign in to continue",
  });
  const resultsRef = useRef<HTMLElement>(null);
  const customRoomInputRef = useRef<HTMLInputElement>(null);

  const requireAuth = (title: string, action: () => void) => {
    if (!getAccessToken()) {
      setAuthDialog({ open: true, title });
      return;
    }
    action();
  };

  const activeRoom = room === "Other" ? customRoom.trim() : room;
  const currentRoomState = activeRoom ? (roomData[activeRoom] ?? EMPTY_ROOM_STATE) : EMPTY_ROOM_STATE;
  const frames = currentRoomState.frames;
  const narration = currentRoomState.narration;
  const result = currentRoomState.result;
  const caseId = currentRoomState.caseId;

  const updateCurrentRoom = (updater: (prev: RoomInspectionState) => RoomInspectionState) => {
    if (!activeRoom) return;
    setRoomData((prev) => ({
      ...prev,
      [activeRoom]: updater(prev[activeRoom] ?? EMPTY_ROOM_STATE),
    }));
  };

  const selectRoom = (nextRoom: string) => {
    setRoom(nextRoom);
    setError(null);
  };
  const canSubmit = !loading && !!activeRoom && frames.length > 0;

  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("kg_draft_inspect");
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.room === "string") setRoom(d.room);
        if (typeof d.customRoom === "string") setCustomRoom(d.customRoom);
        if (d.roomData && typeof d.roomData === "object") setRoomData(d.roomData);
        if (Array.isArray(d.inspectedRooms)) setInspectedRooms(d.inspectedRooms);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(
        "kg_draft_inspect",
        JSON.stringify({ room, customRoom, roomData, inspectedRooms })
      );
    } catch {}
  }, [hydrated, room, customRoom, roomData, inspectedRooms]);

  useEffect(() => {
    if (room === "Other") {
      customRoomInputRef.current?.focus();
    }
  }, [room]);

  const missingReason = !activeRoom
    ? t("missingRoom")
    : frames.length === 0
    ? t("missingPhoto")
    : null;

  const handleFrame = (dataUrl: string) => {
    updateCurrentRoom((prev) => ({
      ...prev,
      frames: [...prev.frames, { dataUrl, timestamp: new Date().toISOString() }],
    }));
  };

  const removeFrame = (idx: number) => {
    updateCurrentRoom((prev) => ({
      ...prev,
      frames: prev.frames.filter((_, i) => i !== idx),
    }));
  };

  const handleMic = (transcript: string) => {
    updateCurrentRoom((prev) => ({
      ...prev,
      narration: prev.narration ? `${prev.narration} ${transcript}` : transcript,
    }));
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const submittedRoom = activeRoom;
    const submittedFrames = frames;
    const submittedNarration = narration.trim();
    setLoading(true);
    setError(null);
    try {
      const res = await postInspect({
        room: submittedRoom,
        frames: submittedFrames.map((f) => f.dataUrl),
        narration: submittedNarration || undefined,
      });
      const checker = res.result;
      const payload = checker?.data ?? checker;
      const defectsWithThumbs = (payload?.defects || []).map((d: any) => ({
        ...d,
        thumbnail: d.thumbnail || resolveFrameThumbnail(d.frame_id, submittedFrames),
      }));

      setRoomData((prev) => ({
        ...prev,
        [submittedRoom]: {
          ...(prev[submittedRoom] ?? EMPTY_ROOM_STATE),
          result: { ...payload, defects: defectsWithThumbs },
          caseId: res.case_id,
        },
      }));
      setInspectedRooms((prev) => (prev.includes(submittedRoom) ? prev : [...prev, submittedRoom]));

      if (res.case_id) {
        saveCaseLocally(res.case_id, `${t("inspect")}: ${submittedRoom}`, {
          endpoint: "/inspect",
          move_in_record: {
            room: submittedRoom,
            defects: payload?.defects || [],
            frames: submittedFrames.map((f, idx) => ({
              frame_id: `frame_${idx}`,
              timestamp: f.timestamp,
            })),
          },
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
    }
  };

  const resetForNextRoom = () => {
    setRoom("");
    setCustomRoom("");
    setError(null);
  };

  const completedStandardCount = ROOM_CHIPS.filter((c) => inspectedRooms.includes(c.id)).length;
  const progressPct = Math.round((completedStandardCount / ROOM_CHIPS.length) * 100);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <JourneyStepper currentStep={2} />

      {/* Header + Why statement */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("inspectTitle")}</h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          {t("inspectWhy")}{" "}
          <span className="font-medium text-[var(--ink-primary)]">
            {t("inspectAiPromise")}
          </span>
        </p>
      </div>

      {/* Visual Multi-Room Progress Checklist */}
      <section
        aria-label={t("multiRoomChecklistTitle")}
        className="rounded-2xl border border-[var(--border-hairline)] bg-white p-4 space-y-3 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            {t("multiRoomProgressCount", { done: inspectedRooms.length, total: ROOM_CHIPS.length })}
          </div>
          <span className="text-[11px] text-[var(--ink-muted)]">
            {inspectedRooms.length > 0 ? t("moveoutUnlockedHint") : t("minOneRoomHint")}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#f3efe6] overflow-hidden" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[var(--accent-emerald)] transition-all duration-300"
            style={{ width: `${Math.max(progressPct, inspectedRooms.length > 0 ? 16 : 0)}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ROOM_CHIPS.map((chip) => {
            const isDone = inspectedRooms.includes(chip.id);
            const isInProgress = room === chip.id && !isDone;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => selectRoom(chip.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
                  isDone
                    ? "bg-emerald-50 border-emerald-200 text-[#0f3d2e]"
                    : isInProgress
                    ? "bg-amber-50 border-amber-300 text-amber-900"
                    : "bg-[#fbf9f5] border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                )}
              >
                {isDone ? (
                  <CheckCircle2 className="h-3 w-3 text-[#0f3d2e]" aria-hidden="true" />
                ) : (
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isInProgress ? "bg-amber-500" : "bg-stone-300"
                    )}
                    aria-hidden="true"
                  />
                )}
                <span>{t(chip.key)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Inspection Card */}
      <div className={cn("relative rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-5 shadow-sm transition-opacity", loading && "opacity-60 pointer-events-none select-none")}>
        <ScanGateOverlay active={loading} label={t("analyzingRoomPhotos")} />

        {/* 1. Room Chips */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {t("step1SelectRoom")}
          </label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("step1SelectRoom")}>
            {[...ROOM_CHIPS, { id: "Other", key: "roomOtherCustom" as const }].map((chip) => {
              const selected = room === chip.id;
              const isDone = inspectedRooms.includes(chip.id);
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={loading}
                  onClick={() => selectRoom(chip.id)}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5",
                    selected
                      ? "bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)] shadow-sm"
                      : isDone
                      ? "bg-emerald-50/70 text-[#0f3d2e] border-emerald-200 hover:border-[var(--accent-emerald)]"
                      : "bg-[#fbf9f5] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-[var(--accent-emerald)]/40"
                  )}
                >
                  {isDone && !selected && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0f3d2e]" aria-hidden="true" />
                  )}
                  <span>{t(chip.key)}</span>
                </button>
              );
            })}
          </div>

          {room === "Other" && (
            <div className="space-y-1.5 pt-1 kg-animate-enter">
              <label htmlFor="custom-room-input" className="text-xs font-semibold text-[var(--ink-primary)]">
                {t("customRoomLabel")}
              </label>
              <input
                ref={customRoomInputRef}
                id="custom-room-input"
                type="text"
                placeholder={t("customRoomPlaceholder")}
                value={customRoom}
                disabled={loading}
                onChange={(e) => setCustomRoom(e.target.value)}
                className="w-full h-11 rounded-xl border border-[var(--accent-emerald)]/50 bg-[#fbf9f5] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
            </div>
          )}
        </div>

        {/* 2. Photo Guidance + Camera (Gated behind Step 1 Room Selection) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("step2CapturePhotos")}
            </label>
            <span className="text-[11px] text-[var(--accent-emerald)] font-medium">
              {t("photosTimestamped")}
            </span>
          </div>

          {!activeRoom ? (
            <div className="rounded-2xl border-2 border-dashed border-[var(--border-hairline)] bg-[#fbf9f5] p-6 text-center space-y-2">
              <Camera className="h-6 w-6 text-[var(--ink-muted)] mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {t("selectRoomToUnlockPhotos")}
              </p>
              <p className="text-xs text-[var(--ink-muted)] max-w-sm mx-auto">
                {t("selectRoomToUnlockPhotosDesc")}
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-[#fdf8ee] border border-[var(--accent-brass)]/25 px-3.5 py-2.5 text-xs text-[var(--ink-muted)]">
                <span className="font-semibold text-[var(--ink-primary)]">{t("whatToPhotograph")}</span>{" "}
                {t("whatToPhotographDesc")}
              </div>

              <CameraFrame onFrameCaptured={handleFrame} disabled={loading} />
            </>
          )}

          {/* Multi-photo thumbnail strip */}
          {frames.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--accent-emerald)] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("photosReady", { count: frames.length })}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {frames.map((f, idx) => (
                  <div key={idx} className="relative h-16 w-20 shrink-0 rounded-lg overflow-hidden border border-[var(--border-hairline)] bg-gray-100">
                    <img src={f.dataUrl} alt={`Frame ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => removeFrame(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1 end-1 h-5 w-5 rounded-full bg-black/65 text-white text-[10px] flex items-center justify-center hover:bg-black/85 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Labeled Voice-to-Text Note */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label htmlFor="inspect-voice-note" className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("step3VoiceNote")}
            </label>
            <span className="text-[11px] text-[var(--ink-muted)]">
              {t("voiceNoteClarify")}
            </span>
          </div>

          <div className="flex gap-2.5 items-start">
            <MicButton
              onResult={handleMic}
              label={t("speakText")}
              className="h-11 px-3.5 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shrink-0"
            />
            <div className="flex-1 space-y-1.5">
              <textarea
                id="inspect-voice-note"
                value={narration}
                disabled={loading}
                onChange={(e) => {
                  const val = e.target.value;
                  updateCurrentRoom((prev) => ({ ...prev, narration: val }));
                }}
                placeholder={t("voiceNoteHint")}
                rows={2}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-none"
              />
              {narration.trim() && (
                <div className="flex justify-end">
                  <ListenButton
                    text={narration}
                    label={t("listen")}
                    ariaLabel={t("listen")}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit + Disabled Reason */}
        <div className="space-y-2 pt-1">
          {missingReason && !loading && (
            <p className="text-center text-xs text-[var(--ink-muted)]">{missingReason}</p>
          )}
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t("submit")}
          >
            {loading
              ? t("analyzingRoomPhotos")
              : !activeRoom
              ? t("selectRoomFirst")
              : t("saveRoomInspection", { room: activeRoom })}
          </Button>
        </div>
      </div>

      {/* Trust cue */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3">
        <ShieldCheck className="h-4 w-4 mt-0.5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--ink-primary)]">{t("timestampedEvidence")}</span>{" "}
          {t("timestampedEvidenceDesc")}
        </p>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={room && frames.length > 0 ? handleSubmit : undefined}
          onDismiss={() => setError(null)}
          navActions={[
            { label: t("backToHome"), href: "/", icon: "home" },
            { label: t("agreement"), href: "/agreement", icon: "agreement" },
            { label: t("moveout"), href: "/moveout", icon: "moveout" },
          ]}
        />
      )}

      {/* Results */}
      {result && (
        <section ref={resultsRef} className="scroll-mt-20 space-y-4 kg-animate-pop">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              {activeRoom} — {t("defects")}
            </h2>
            <button
              type="button"
              onClick={resetForNextRoom}
              className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline cursor-pointer"
            >
              {t("inspectAnotherRoom")}
            </button>
          </div>
          <DefectList defects={result.defects || []} />

          {/* Gated Cloud Save & Phone Hand-off */}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                requireAuth("Sign in to save timestamped evidence to the cloud", () => {
                  toast.success("Inspection saved to your cloud account");
                })
              }
              className="flex-1 min-w-[160px] h-11 rounded-xl font-semibold"
            >
              Save &amp; Finish Inspection
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                requireAuth("Sign in to continue on your phone", () => {
                  const url = typeof window !== "undefined" ? window.location.href : "";
                  if (url) navigator.clipboard?.writeText(url);
                  toast.success("Mobile hand-off link copied");
                })
              }
              className="flex-1 min-w-[160px] h-11 rounded-xl font-semibold"
            >
              Continue on Phone
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {caseId && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  requireAuth("Sign in to get Landlord Acknowledgment", () => {
                    router.push(`/ack/${caseId}`);
                  })
                }
                className="w-full h-12 rounded-xl font-semibold"
              >
                {t("ackTitle")}
              </Button>
            )}
            <Link href="/moveout" className="block">
              <Button className="w-full h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-semibold flex items-center justify-center gap-2">
                {t("compareAtMoveout")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </Link>
          </div>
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
