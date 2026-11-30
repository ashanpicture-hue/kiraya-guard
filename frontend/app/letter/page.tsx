"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { AuthGate } from "@/components/AuthGate";

function PrinterIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </svg>
  );
}

function Share2Icon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
import { DemandLetter } from "@/components/DemandLetter";

export default function LetterPage() {
  const t = useTranslations();
  const [html, setHtml] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem("kg_letter");
      if (stored) setHtml(stored);
    } catch {}
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    const text = encodeURIComponent(html.replace(/<[^>]*>/g, " ").slice(0, 500));
    const url = `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  };

  return (
    <AuthGate>
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("letterTitle")}</h1>
        <div className="flex gap-3">
          <Button
            onClick={handlePrint}
            className="h-11 px-4 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] flex items-center gap-2"
            aria-label={t("printPdf")}
          >
            <PrinterIcon className="h-4 w-4" />
            <span>{t("printPdf")}</span>
          </Button>
          <Button
            onClick={handleShare}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] flex items-center gap-2"
            aria-label={t("shareWhatsApp")}
          >
            <Share2Icon className="h-4 w-4" />
            <span>{t("shareWhatsApp")}</span>
          </Button>
        </div>
      </div>

      <div id="letter-content" className="rounded-2xl border border-[var(--border-hairline)] bg-white p-6 shadow-sm">
        <DemandLetter html={html} />
      </div>
    </div>
    </AuthGate>
  );
}
