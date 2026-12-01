"use client";

const CONSENT_KEY = "kg_cookie_consent";
const GTM_ID = "GTM-NKGQ2ZXW";

let initialized = false;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    posthog?: {
      init?: (key: string, opts: Record<string, unknown>) => void;
      capture?: (event: string, props?: Record<string, unknown>) => void;
      opt_out_capturing?: () => void;
      __loaded?: boolean;
    };
  }
}

export function hasTrackingConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

export function setTrackingConsent(accepted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CONSENT_KEY, accepted ? "accepted" : "declined");
  } catch {}
  if (accepted) {
    enableTracking();
  } else {
    disableTracking();
  }
}

export function enableTracking(): void {
  if (typeof window === "undefined" || initialized) return;
  if (!hasTrackingConsent()) return;
  initialized = true;

  // 1. Load Google Tag Manager (GTM-NKGQ2ZXW) only after consent
  if (!document.getElementById("kg-gtm-script")) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("js", new Date());

    const script = document.createElement("script");
    script.id = "kg-gtm-script";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
  }

  // 2. Load & initialize PostHog only after consent
  const phKey =
    process.env.NEXT_PUBLIC_POSTHOG_KEY ||
    "phc_CM6RJpMUWHtydTWbw23qieY2Tg9WMWN8vD6aCJffMV7X";
  if (phKey && !document.getElementById("kg-posthog-script")) {
    const phHost =
      process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
    const phScript = document.createElement("script");
    phScript.id = "kg-posthog-script";
    phScript.async = true;
    phScript.src = "https://us-assets.i.posthog.com/static/array.js";
    phScript.onload = () => {
      window.posthog?.init?.(phKey, {
        api_host: phHost,
        defaults: "2026-05-30",
        person_profiles: "identified_only",
        capture_pageview: true,
        capture_pageleave: true,
      });
    };
    document.head.appendChild(phScript);
  }
}

export function disableTracking(): void {
  if (typeof window === "undefined") return;
  try {
    window.posthog?.opt_out_capturing?.();
  } catch {}
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
): void {
  if (!hasTrackingConsent()) return;
  if (!initialized) enableTracking();

  try {
    window.dataLayer?.push({ event: eventName, ...properties });
    window.gtag?.("event", eventName, properties);
  } catch {}

  try {
    window.posthog?.capture?.(eventName, properties);
  } catch {}
}
