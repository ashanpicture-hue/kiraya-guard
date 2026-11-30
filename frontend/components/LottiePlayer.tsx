"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface LottiePlayerProps {
  src: string;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function LottiePlayer({
  src,
  loop = true,
  autoplay = true,
  className,
  ariaLabel,
}: LottiePlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let instance: { destroy?: () => void } | null = null;
    let cancelled = false;

    (async () => {
      try {
        const cdnUrl = "https://esm.sh/@lottiefiles/dotlottie-web@0.39.0";
        const mod = await import(/* webpackIgnore: true */ cdnUrl);
        if (cancelled || !canvasRef.current) return;
        const { DotLottie } = mod;
        instance = new DotLottie({
          canvas: canvasRef.current,
          src,
          loop: prefersReducedMotion ? false : loop,
          autoplay: prefersReducedMotion ? false : autoplay,
          renderConfig: { autoResize: true },
        });
      } catch {
        // Gracefully degrade if offline or CDN blocked
      }
    })();

    return () => {
      cancelled = true;
      try {
        instance?.destroy?.();
      } catch {}
    };
  }, [src, loop, autoplay]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      className={cn("block shrink-0", className)}
    />
  );
}
