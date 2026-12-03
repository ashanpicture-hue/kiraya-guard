"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Speaker, SpeakerOff } from "./icons";
import { Button } from "./ui/button";
import { useTranslations } from "next-intl";
import { voice } from "@/lib/voice";
import { cn } from "@/lib/utils";

interface ListenButtonProps {
  text: string;
  lang?: string;
  className?: string;
  label?: string;
  stopLabel?: string;
  ariaLabel?: string;
}

export function ListenButton({
  text,
  lang,
  className,
  label,
  stopLabel = "Stop",
  ariaLabel,
}: ListenButtonProps) {
  const t = useTranslations();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (speaking) {
        voice.stopSpeaking();
      }
    };
  }, [speaking]);

  const toggle = useCallback(() => {
    if (speaking || voice.isSpeaking()) {
      voice.stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      voice.speak(text, lang, {
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    }
  }, [text, lang, speaking]);

  return (
    <Button
      type="button"
      variant={label ? "outline" : "default"}
      size={label ? "sm" : "icon"}
      aria-label={ariaLabel || label || t("listen")}
      aria-pressed={speaking}
      onClick={toggle}
      className={cn(
        label
          ? "h-8 px-2.5 rounded-lg gap-1.5 text-xs font-semibold bg-white text-[var(--ink-primary)] border-[var(--border-hairline)] hover:bg-[#fbf9f5]"
          : "h-10 w-10 rounded-full",
        speaking && "border-[#9e2a2b]/40 bg-[#fffafa] text-[#9e2a2b]",
        className
      )}
    >
      {speaking ? (
        <SpeakerOff className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Speaker className="size-3.5 shrink-0 text-[var(--accent-emerald)]" aria-hidden="true" />
      )}
      {label && <span>{speaking ? stopLabel : label}</span>}
    </Button>
  );
}
