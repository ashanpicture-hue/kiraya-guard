"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Camera as CameraIcon, Square, ArrowRight } from "./icons";
import { Button } from "./ui/button";
import { useTranslations } from "next-intl";
import { downscaleImage, cn } from "@/lib/utils";

interface CameraFrameProps {
  onFrameCaptured: (dataUrl: string) => void;
  disabled?: boolean;
  className?: string;
}

export function CameraFrame({ onFrameCaptured, disabled, className }: CameraFrameProps) {
  const t = useTranslations();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1024 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraOn(true);
    } catch {
      setCameraError(t("cameraDeniedHint"));
    }
  }, [t]);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setCapturing(false);
  }, []);

  // Automatically stop camera when user switches tabs, closes/leaves page, unmounts, or component is disabled
  useEffect(() => {
    if (disabled && isCameraOn) {
      stopCamera();
    }
  }, [disabled, isCameraOn, stopCamera]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopCamera();
      }
    };
    const handlePageHide = () => {
      stopCamera();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      stopCamera();
    };
  }, [stopCamera]);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    onFrameCaptured(dataUrl);
  }, [onFrameCaptured]);

  const toggleCapture = useCallback(() => {
    if (capturing) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setCapturing(false);
    } else {
      captureFrame();
      intervalRef.current = window.setInterval(() => {
        captureFrame();
      }, 3000);
      setCapturing(true);
    }
  }, [capturing, captureFrame]);

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      const dataUrl = await downscaleImage(files[i]);
      onFrameCaptured(dataUrl);
    }
  };

  return (
    <div
      className={cn(
        "relative rounded-2xl overflow-hidden border-2 border-dashed border-[var(--border-hairline)] bg-[#fbf9f5]",
        isCameraOn ? "aspect-video" : "p-5 sm:p-6",
        className
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className={cn("w-full h-full object-cover", !isCameraOn && "hidden")}
      />
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          handleGalleryUpload(e.target.files);
          e.target.value = "";
        }}
      />

      {!isCameraOn && (
        <div className="flex flex-col items-center justify-center text-center gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
            {/* Primary Gallery Upload Option */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="kg-press flex items-center justify-center gap-2.5 px-4 min-h-[52px] rounded-xl bg-[var(--accent-emerald)] text-white shadow-sm hover:bg-[var(--accent-emerald-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                <circle cx="9" cy="9" r="2" />
                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
              </svg>
              <span>{t("uploadPhotosPrimary")}</span>
            </button>

            {/* Equal Secondary Live Camera Option */}
            <button
              type="button"
              disabled={disabled}
              onClick={startCamera}
              className="kg-press flex items-center justify-center gap-2.5 px-4 min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] shadow-xs hover:bg-[#f3efe6] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold"
            >
              <CameraIcon className="h-4 w-4 text-[var(--accent-emerald)]" aria-hidden="true" />
              <span>{t("useLiveCamera")}</span>
            </button>
          </div>

          <p className="text-xs text-[var(--ink-muted)] max-w-sm leading-relaxed">
            {cameraError ? (
              <span className="text-amber-900 font-medium">{cameraError}</span>
            ) : (
              t("cameraOrGalleryHint")
            )}
          </p>
        </div>
      )}

      {isCameraOn && (
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
          <Button
            type="button"
            onClick={stopCamera}
            className="h-10 px-3 rounded-xl bg-black/65 text-white text-xs font-semibold hover:bg-black/80"
          >
            {t("stopCamera")}
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={captureFrame}
              className="h-10 px-4 rounded-xl bg-[var(--accent-emerald)] text-white text-xs font-bold shadow-md hover:bg-[var(--accent-emerald-hover)]"
            >
              <CameraIcon className="h-4 w-4 me-1.5" aria-hidden="true" />
              {t("captureFrame")}
            </Button>
            <Button
              type="button"
              aria-label={capturing ? t("stopCapture") : t("autoCapture")}
              onClick={toggleCapture}
              className="h-10 px-3 rounded-xl text-xs font-semibold"
              style={{ background: capturing ? "#ef4444" : "rgba(0,0,0,0.65)", color: "#fff" }}
            >
              {capturing ? (
                <>
                  <Square className="h-3.5 w-3.5 me-1 fill-current" aria-hidden="true" />
                  {t("stopAuto")}
                </>
              ) : (
                t("autoCapture")
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
