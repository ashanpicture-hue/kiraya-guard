"use client";

import posthog from "posthog-js";
import { getSession } from "@/lib/auth";

const CONSENT_KEY = "kg_cookie_consent";
const GTM_ID = "GTM-NKGQ2ZXW";

let googleTagManagerInitialized = false;
let posthogInitialized = false;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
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

function initializePostHog(): void {
  if (posthogInitialized) return;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) {
    if (process.env.NODE_ENV !== "production") {
      console.error(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured"
      );
    }
    return;
  }

  posthog.init(token, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: true,
    capture_pageleave: true,
    capture_exceptions: true,
    logs: {
      serviceName: "kiraya-guard-frontend",
      environment: process.env.NODE_ENV || "production",
    },
  });
  posthogInitialized = true;
}

export function identifyUser(user?: { id?: string; email?: string }): void {
  if (!hasTrackingConsent() || !posthogInitialized || !user?.id) return;

  posthog.identify(user.id, user.email ? { email: user.email } : undefined);
}

function identifyStoredUser(): void {
  identifyUser(getSession()?.user);
}

export function resetTracking(): void {
  if (posthogInitialized) posthog.reset();
}

export function enableTracking(): void {
  if (typeof window === "undefined" || !hasTrackingConsent()) return;

  // 1. Load Google Tag Manager (GTM-NKGQ2ZXW) only after consent
  if (!googleTagManagerInitialized) {
    googleTagManagerInitialized = true;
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

  // 2. Initialize the shared PostHog client only after consent.
  initializePostHog();
  if (posthogInitialized) {
    posthog.opt_in_capturing();
    identifyStoredUser();
  }
}

export function disableTracking(): void {
  if (typeof window === "undefined" || !posthogInitialized) return;
  posthog.opt_out_capturing();
}

export function captureException(error: Error): void {
  if (!hasTrackingConsent()) return;
  if (!posthogInitialized) enableTracking();
  if (posthogInitialized) posthog.captureException(error);
}

export function logProductWorkflow(
  workflow: "agreement" | "room_inspection" | "moveout_comparison",
  attributes: Record<string, unknown>
): void {
  if (!hasTrackingConsent() || !posthogInitialized) return;

  posthog.logger.info("product_workflow_completed", {
    workflow,
    ...attributes,
  });
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
): void {
  if (!hasTrackingConsent()) return;
  if (!posthogInitialized) enableTracking();

  try {
    window.dataLayer?.push({ event: eventName, ...properties });
    window.gtag?.("event", eventName, properties);
  } catch {}

  if (posthogInitialized) {
    posthog.capture(eventName, properties);
  }
}
