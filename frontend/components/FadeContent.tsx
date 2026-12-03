"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FadeContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  blur?: boolean;
  duration?: number;
  delay?: number;
  threshold?: number;
  initialOpacity?: number;
  yOffset?: number;
  trigger?: "scroll" | "mount";
  once?: boolean;
}

/**
 * Lightweight, reduced-motion-aware FadeContent wrapper inspired by @react-bits/FadeContent-TS-TW.
 * Animates only opacity, transform, and optional subtle blur with GPU-friendly transitions.
 */
export function FadeContent({
  children,
  blur = false,
  duration = 550,
  delay = 0,
  threshold = 0.12,
  initialOpacity = 0,
  yOffset = 10,
  trigger = "scroll",
  once = true,
  className,
  style,
  ...props
}: FadeContentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || trigger === "mount") {
      const timer = window.setTimeout(() => setVisible(true), reduced ? 0 : delay);
      return () => window.clearTimeout(timer);
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, once, threshold, trigger]);

  return (
    <div
      ref={ref}
      className={cn(className)}
      style={{
        opacity: visible ? 1 : initialOpacity,
        transform: visible ? "translate3d(0, 0, 0)" : `translate3d(0, ${yOffset}px, 0)`,
        filter: blur ? (visible ? "blur(0px)" : "blur(6px)") : undefined,
        transitionProperty: blur ? "opacity, transform, filter" : "opacity, transform",
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export default FadeContent;
