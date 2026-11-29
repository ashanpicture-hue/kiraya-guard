"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Ambient aurora backdrop for hero & featured cards.
 */
export function AuroraBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="hf-aurora absolute -top-24 -end-20 h-64 w-64 rounded-full bg-[#e6c280]/20 blur-3xl" />
      <div
        className="hf-aurora absolute -bottom-24 -start-16 h-56 w-56 rounded-full bg-emerald-300/15 blur-3xl"
        style={{ animationDelay: "-4.5s" }}
      />
    </div>
  );
}

/**
 * Video-style scanning laser beam overlay shown while AI is analyzing.
 */
export function ScanGateOverlay({ active, label }: { active: boolean; label?: string }) {
  if (!active) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl bg-[var(--accent-emerald)]/10 backdrop-blur-[1px]"
    >
      <div className="hf-scan-beam h-12 w-full bg-gradient-to-b from-transparent via-[var(--accent-emerald)]/35 to-transparent border-b-2 border-[var(--accent-emerald)]/70" />
      {label && (
        <div className="absolute bottom-3 inset-x-0 flex justify-center">
          <span className="px-3 py-1 rounded-full bg-[var(--accent-emerald)] text-white text-xs font-semibold shadow-md">
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
