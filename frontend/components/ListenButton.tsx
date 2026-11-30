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
}

export function ListenButton({ text, lang, className, label }: ListenButtonProps) {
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
      aria-label={label || t("listen")}
      aria-pressed={speaking}
      onClick={toggle}
      className={cn(
        label ? "h-11 px-3.5 rounded-xl gap-2" : "h-12 w-12 rounded-full",
        className
      )}
    >
      {speaking ? <SpeakerOff className="h-6 w-6 shrink-0" /> : <Speaker className="h-6 w-6 shrink-0" />}
      {label && <span className="text-sm font-semibold">{speaking ? "Stop" : label}</span>}
    </Button>
  );
}
