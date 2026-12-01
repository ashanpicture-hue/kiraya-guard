"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CookieConsent } from "@/components/cookie-consent";
import {
  enableTracking,
  hasTrackingConsent,
  setTrackingConsent,
  trackEvent,
} from "@/lib/analytics";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const enteredAt = useRef<number>(Date.now());
  const maxScroll = useRef<number>(0);

  useEffect(() => {
    if (hasTrackingConsent()) {
      enableTracking();
    }
  }, []);

  useEffect(() => {
    enteredAt.current = Date.now();
    maxScroll.current = 0;

    if (hasTrackingConsent()) {
      trackEvent("page_view", { path: pathname });
    }

    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const pct = Math.round((window.scrollY / docHeight) * 100);
        if (pct > maxScroll.current) maxScroll.current = pct;
      }
    };

    const reportLeave = () => {
      if (!hasTrackingConsent()) return;
      const timeSpentSec = Math.round((Date.now() - enteredAt.current) / 1000);
      trackEvent("page_leave", {
        path: pathname,
        time_spent_sec: timeSpentSec,
        scroll_depth_pct: maxScroll.current,
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        reportLeave();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", reportLeave);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", reportLeave);
    };
  }, [pathname]);

  return (
    <CookieConsent
      variant="small"
      learnMoreHref="/cookies"
      onAcceptCallback={() => {
        setTrackingConsent(true);
        trackEvent("cookie_consent_accepted", { path: pathname });
        trackEvent("page_view", { path: pathname });
      }}
      onDeclineCallback={() => {
        setTrackingConsent(false);
      }}
    />
  );
}
