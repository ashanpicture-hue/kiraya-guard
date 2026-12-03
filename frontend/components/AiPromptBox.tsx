"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Mic, MicOff, FileText, Camera, ArrowLeftRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "@/components/ui/sonner";
import { voice } from "@/lib/voice";
import { cn } from "@/lib/utils";

interface GuidanceAnswer {
  summary: string;
  actionLabel: string;
  actionHref: string;
  icon: "agreement" | "inspect" | "moveout";
}

function buildGuidance(question: string, t: ReturnType<typeof useTranslations>): GuidanceAnswer {
  const q = question.toLowerCase();
  if (
    q.includes("photo") ||
    q.includes("room") ||
    q.includes("inspect") ||
    q.includes("crack") ||
    q.includes("paint") ||
    q.includes("wall") ||
    q.includes("تصویر") ||
    q.includes("کمر")
  ) {
    return {
      summary: t("aiAnswerInspect"),
      actionLabel: t("aiActionInspect"),
      actionHref: "/inspect",
      icon: "inspect",
    };
  }
  if (
    q.includes("move out") ||
    q.includes("move-out") ||
    q.includes("deduct") ||
    q.includes("deposit") ||
    q.includes("return") ||
    q.includes("letter") ||
    q.includes("ڈپازٹ") ||
    q.includes("کٹوتی")
  ) {
    return {
      summary: t("aiAnswerMoveout"),
      actionLabel: t("aiActionMoveout"),
      actionHref: "/moveout",
      icon: "moveout",
    };
  }
  return {
    summary: t("aiAnswerAgreement"),
    actionLabel: t("aiActionAgreement"),
    actionHref: "/agreement",
    icon: "agreement",
  };
}

function VoiceWaveformPill({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-[#0f3d2e]/25 bg-emerald-50/80 px-3 py-1 text-xs font-semibold text-[#0f3d2e]"
    >
      <span className="flex items-center gap-0.5 h-3.5" aria-hidden="true">
        <span className="w-0.5 h-2 rounded-full bg-[#0f3d2e] animate-pulse" />
        <span className="w-0.5 h-3.5 rounded-full bg-[#0f3d2e] animate-pulse [animation-delay:120ms]" />
        <span className="w-0.5 h-2.5 rounded-full bg-[#0f3d2e] animate-pulse [animation-delay:240ms]" />
        <span className="w-0.5 h-3.5 rounded-full bg-[#0f3d2e] animate-pulse [animation-delay:360ms]" />
        <span className="w-0.5 h-2 rounded-full bg-[#0f3d2e] animate-pulse [animation-delay:480ms]" />
      </span>
      <span>{label}</span>
    </div>
  );
}

export function AiPromptBox() {
  const t = useTranslations();
  const [prompt, setPrompt] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [answer, setAnswer] = useState<GuidanceAnswer | null>(null);

  useEffect(() => {
    setVoiceSupported(voice.isSupported());
  }, []);

  const handleVoiceToggle = () => {
    if (!voiceSupported) {
      toast.error(t("voiceUnsupportedTitle"), {
        description: t("voiceUnsupportedDesc"),
      });
      return;
    }

    if (voice.isListening()) {
      voice.stopListening();
      setListening(false);
      return;
    }

    setListening(true);
    voice.startListening(
      (transcript, isFinal) => {
        setPrompt(transcript);
        if (isFinal) {
          setListening(false);
          toast.success(t("voiceCapturedToast"));
        }
      },
      () => {
        setListening(false);
        toast.error(t("voiceErrorToast"));
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      toast.error(t("promptEmptyToast"));
      return;
    }
    if (listening) {
      voice.stopListening();
      setListening(false);
    }
    const next = buildGuidance(trimmed, t);
    setAnswer(next);
    toast.success(t("promptReadyToast"));
  };

  const ActionIcon =
    answer?.icon === "inspect"
      ? Camera
      : answer?.icon === "moveout"
      ? ArrowLeftRight
      : FileText;

  return (
    <section aria-labelledby="ai-prompt-heading" className="space-y-3">
      {/* Top Helper Text */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 px-1">
        <h2 id="ai-prompt-heading" className="text-base sm:text-lg font-bold text-[var(--ink-primary)]">
          {t("aiPromptHeading")}
        </h2>
        <p className="text-xs text-[var(--ink-muted)]">
          {t("aiPromptTopHelper")}
        </p>
      </div>

      {/* Card / Container */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border-hairline)] bg-white shadow-sm overflow-hidden focus-within:border-[var(--accent-emerald)]/60 transition-colors"
      >
        <div className="p-4 space-y-3">
          <label htmlFor="ai-prompt-textarea" className="sr-only">
            {t("aiPromptHeading")}
          </label>
          <Textarea
            id="ai-prompt-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t("aiPromptPlaceholder")}
            rows={2}
            className="border-0 p-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm sm:text-base bg-transparent min-h-[54px]"
          />

          {listening && <VoiceWaveformPill label={t("listeningNow")} />}
        </div>

        {/* Action Bar / Input Toolbar */}
        <div className="border-t border-[var(--border-hairline)] bg-[#fbf9f5]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleVoiceToggle}
                  aria-pressed={listening}
                  className={cn(
                    "rounded-xl min-h-[40px] px-3.5",
                    listening && "border-[#9e2a2b]/40 bg-[#fffafa] text-[#9e2a2b]"
                  )}
                >
                  {listening ? (
                    <MicOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Mic className="size-4 text-[var(--accent-emerald)]" aria-hidden="true" />
                  )}
                  <span>{listening ? t("stopListening") : t("speakInstead")}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("speakInsteadTooltip")}</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button
            type="submit"
            className="rounded-xl min-h-[40px] px-5 gap-2.5 bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-semibold"
          >
            <span>{t("askQuestionCta")}</span>
            <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      </form>

      {/* Inline Guided Answer */}
      {answer && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[var(--accent-emerald)]/25 bg-emerald-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 kg-animate-enter"
        >
          <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
            {answer.summary}
          </p>
          <Link
            href={answer.actionHref}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-emerald)] px-4 min-h-[40px] text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-emerald-hover)] transition-colors"
          >
            <ActionIcon className="size-4" aria-hidden="true" />
            <span>{answer.actionLabel}</span>
          </Link>
        </div>
      )}

      {/* Bottom Helper Text / Disclaimer */}
      <p className="text-xs text-[var(--ink-muted)] px-1">
        {t("aiPromptBottomHelper")}
      </p>
    </section>
  );
}
