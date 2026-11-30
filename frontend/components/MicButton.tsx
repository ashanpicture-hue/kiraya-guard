"use client";

import React from "react";
import { useCallback } from "react";
import { Mic, MicOff } from "./icons";
import { Button } from "./ui/button";
import { useTranslations } from "next-intl";
import { voice } from "@/lib/voice";
import { cn } from "@/lib/utils";

interface MicButtonProps {
  onResult?: (transcript: string) => void;
  className?: string;
  label?: string;
}

export function MicButton({ onResult, className, label }: MicButtonProps) {
  const t = useTranslations();
  const [listening, setListening] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const toggle = useCallback(() => {
    if (voice.isListening()) {
      voice.stopListening();
      setListening(false);
    } else {
      voice.startListening(
        (transcript, isFinal) => {
          if (isFinal && onResult) {
            onResult(transcript);
          }
        },
        (err) => {
          console.error(err);
          setListening(false);
        }
      );
      setListening(true);
    }
  }, [onResult]);

  if (!mounted || !voice.isSupported()) {
    return null;
  }

  return (
    <Button
      type="button"
      aria-label={label || t("mic")}
      onClick={toggle}
      className={cn(
        label ? "h-12 px-4 rounded-xl gap-2" : "h-14 w-14 rounded-full",
        className
      )}
      style={{ background: listening ? "#ef4444" : undefined }}
    >
      {listening ? <MicOff className="h-6 w-6 shrink-0" /> : <Mic className="h-6 w-6 shrink-0" />}
      {label && <span className="text-sm font-semibold">{listening ? "Listening…" : label}</span>}
    </Button>
  );
}
