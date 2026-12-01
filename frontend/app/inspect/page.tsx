"use client";

import { useState, useRef } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { ListenButton } from "@/components/ListenButton";
import { CameraFrame } from "@/components/CameraFrame";
import { DefectList } from "@/components/DefectList";
import { JourneyStepper } from "@/components/JourneyStepper";
import { ScanGateOverlay } from "@/components/MotionEffects";
import { CheckCircle2, ShieldCheck, ArrowRight } from "@/components/icons";
import { postInspect, saveCaseLocally } from "@/lib/api";
import { cn } from "@/lib/utils";
import { logProductWorkflow, trackEvent } from "@/lib/analytics";

interface Frame {
  dataUrl: string;
  timestamp: string;
}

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
  const [room, setRoom] = useState("");
  const [customRoom, setCustomRoom] = useState("");
  const [frames, setFrames] = useState<Frame[]>([]);
  const [narration, setNarration] = useState("");
  const [result, setResult] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [inspectedRooms, setInspectedRooms] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const narrationRef = useRef("");
  const resultsRef = useRef<HTMLElement>(null);

  const activeRoom = room === "Other" ? customRoom.trim() : room;
  const canSubmit = !loading && !!activeRoom && frames.length > 0;

  const missingReason = !activeRoom && frames.length === 0
    ? t("missingBoth")
    : !activeRoom
    ? t("missingRoom")
    : frames.length === 0
    ? t("missingPhoto")
    : null;

  const handleFrame = (dataUrl: string) => {
    setFrames((prev) => [
      ...prev,
      { dataUrl, timestamp: new Date().toISOString() },
    ]);
  };

  const removeFrame = (idx: number) => {
    setFrames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMic = (transcript: string) => {
    narrationRef.current = transcript;
    setNarration(transcript);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      const res = await postInspect({
        room: activeRoom,
        frames: frames.map((f) => f.dataUrl),
        narration: narrationRef.current || undefined,
      });
      const checker = res.result;
      const payload = checker?.data ?? checker;
      const defectsWithThumbs = (payload?.defects || []).map((d: any) => ({
        ...d,
        thumbnail: d.thumbnail || resolveFrameThumbnail(d.frame_id, frames),
      }));

      setCaseId(res.case_id);
      setResult({ ...payload, defects: defectsWithThumbs });
      setInspectedRooms((prev) => (prev.includes(activeRoom) ? prev : [...prev, activeRoom]));
      const roomSelection = room === "Other" ? "custom" : "preset";
      const defectCount = Array.isArray(payload?.defects) ? payload.defects.length : 0;
      const hasVoiceNote = Boolean(narrationRef.current);
      trackEvent("room_inspection_completed", {
        room_selection: roomSelection,
        photo_count: frames.length,
        defect_count: defectCount,
        has_voice_note: hasVoiceNote,
      });
      logProductWorkflow("room_inspection", {
        room_selection: roomSelection,
        photo_count: frames.length,
        defect_count: defectCount,
        has_voice_note: hasVoiceNote,
      });

      if (res.case_id) {
        saveCaseLocally(res.case_id, `${t("inspect")}: ${activeRoom}`, {
          endpoint: "/inspect",
          move_in_record: {
            room: activeRoom,
            defects: payload?.defects || [],
            frames: frames.map((f, idx) => ({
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
    setFrames([]);
    setNarration("");
    narrationRef.current = "";
    setResult(null);
    setCaseId(null);
    setError(null);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <JourneyStepper currentStep={2} />

      {/* Header + Why statement */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono font-semibold text-[var(--accent-brass)]">02</span>
          <span className="text-xs font-semibold text-[var(--accent-emerald)]">
            {t("roomsInspected")}: {inspectedRooms.length}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("inspectTitle")}</h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          {t("inspectWhy")}{" "}
          <span className="font-medium text-[var(--ink-primary)]">
            {t("inspectAiPromise")}
          </span>
        </p>
      </div>

      {/* Main Inspection Card */}
      <div className={cn("relative rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-5 shadow-sm transition-opacity", loading && "opacity-60 pointer-events-none select-none")}>
        <ScanGateOverlay active={loading} label={t("analyzingRoomPhotos")} />

        {/* 1. Room Chips */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {t("step1SelectRoom")}
          </label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("step1SelectRoom")}>
            {[...ROOM_CHIPS, { id: "Other", key: "roomOther" as const }].map((chip) => {
              const selected = room === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={loading}
                  onClick={() => setRoom(chip.id)}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
                    selected
                      ? "bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)] shadow-sm"
                      : "bg-[#fbf9f5] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-[var(--accent-emerald)]/40"
                  )}
                >
                  {t(chip.key)}
                </button>
              );
            })}
          </div>
          {room === "Other" && (
            <input
              type="text"
              placeholder={t("customRoomPlaceholder")}
              value={customRoom}
              disabled={loading}
              onChange={(e) => setCustomRoom(e.target.value)}
              className="w-full h-11 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
            />
          )}
        </div>

        {/* 2. Photo Guidance + Camera */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t("step2CapturePhotos")}
            </label>
            <span className="text-[11px] text-[var(--accent-emerald)] font-medium">
              {t("photosTimestamped")}
            </span>
          </div>

          <div className="rounded-xl bg-[#fdf8ee] border border-[var(--accent-brass)]/25 px-3.5 py-2.5 text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--ink-primary)]">{t("whatToPhotograph")}</span>{" "}
            {t("whatToPhotographDesc")}
          </div>

          <CameraFrame onFrameCaptured={handleFrame} disabled={loading} />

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
                      className="absolute top-1 end-1 h-5 w-5 rounded-full bg-black/65 text-white text-[10px] flex items-center justify-center hover:bg-black/85"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Labeled Voice Note */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {t("step3VoiceNote")}
          </label>
          <div className="flex gap-3 items-center">
            <MicButton
              onResult={handleMic}
              className="h-11 w-11 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shrink-0"
            />
            {narration ? (
              <div className="flex-1 p-3 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] text-sm flex items-center justify-between gap-2">
                <span>{narration}</span>
                <ListenButton text={narration} className="h-8 w-8 rounded-full shrink-0" />
              </div>
            ) : (
              <span className="text-xs text-[var(--ink-muted)]">
                {t("voiceNoteHint")}
              </span>
            )}
          </div>
        </div>

        {/* Submit + Disabled Reason */}
        <div className="space-y-2 pt-1 sticky bottom-4 z-10">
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
        <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Completed rooms strip */}
      {inspectedRooms.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Inspected rooms
          </div>
          <div className="flex flex-wrap gap-2">
            {inspectedRooms.map((r) => (
              <span
                key={r}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                {r} ✓
              </span>
            ))}
          </div>
        </div>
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
          <div className="grid sm:grid-cols-2 gap-3">
            {caseId && (
              <Link href={`/ack/${caseId}`} className="block">
                <Button className="w-full h-12 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5]">
                  {t("ackTitle")}
                </Button>
              </Link>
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
    </div>
  );
}
