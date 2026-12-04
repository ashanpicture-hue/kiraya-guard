"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trash2, X } from "@/components/icons";

export interface PreviewFrame {
  dataUrl: string;
  timestamp: string;
  room: string;
}

interface FramePreviewGridProps {
  frames: PreviewFrame[];
  onRemove: (index: number) => void;
  label?: string;
}

export function FramePreviewGrid({
  frames,
  onRemove,
  label,
}: FramePreviewGridProps) {
  const t = useTranslations();
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  if (frames.length === 0) return null;

  const activeFrame =
    previewIndex !== null && frames[previewIndex] ? frames[previewIndex] : null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
        <span>{label ?? t("capturedPhotos")}</span>
        <span className="tabular-nums text-[var(--accent-emerald)]">
          {frames.length}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {frames.map((frame, idx) => (
          <div
            key={`${frame.timestamp}-${idx}`}
            className="group relative overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5]"
          >
            <button
              type="button"
              onClick={() => setPreviewIndex(idx)}
              aria-label={`${t("photoPreview")}: ${frame.room} #${idx + 1}`}
              className="block w-full aspect-[4/3] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frame.dataUrl}
                alt={`${frame.room} #${idx + 1}`}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </button>

            <Button
              type="button"
              variant="destructive"
              size="icon-sm"
              onClick={() => {
                if (previewIndex === idx) setPreviewIndex(null);
                onRemove(idx);
              }}
              aria-label={`${t("removePhoto")} ${frame.room} #${idx + 1}`}
              className="absolute top-1.5 end-1.5 size-7 rounded-full shadow-md"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>

            <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-primary)] truncate border-t border-[var(--border-hairline)] bg-white">
              {frame.room} #{idx + 1}
            </div>
          </div>
        ))}
      </div>

      <Dialog
        open={activeFrame !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewIndex(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {activeFrame
                ? `${activeFrame.room} #${(previewIndex ?? 0) + 1}`
                : t("photoPreview")}
            </DialogTitle>
          </DialogHeader>

          {activeFrame && (
            <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeFrame.dataUrl}
                alt={`${activeFrame.room} #${(previewIndex ?? 0) + 1}`}
                className="w-full max-h-[60vh] object-contain"
              />
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (previewIndex !== null) {
                  onRemove(previewIndex);
                  setPreviewIndex(null);
                }
              }}
            >
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              <span>{t("removePhoto")}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewIndex(null)}
            >
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
