"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { WifiOff } from "@/components/icons";

export function OfflineBanner() {
  const t = useTranslations();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    setOffline(!navigator.onLine);

    const handleOffline = () => setOffline(true);
    const handleOnline = () => setOffline(false);

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#b47b2b]/30 bg-[#fdf8ee] px-4 py-2.5 text-xs sm:text-sm text-[var(--ink-primary)] print:hidden"
    >
      <div className="max-w-3xl mx-auto flex items-center justify-center gap-2 text-center">
        <WifiOff className="h-4 w-4 text-[#b47b2b] shrink-0" aria-hidden="true" />
        <span className="font-medium">{t("offlineNotice")}</span>
      </div>
    </div>
  );
}
