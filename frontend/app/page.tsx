"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  FileText,
  Camera,
  ArrowLeftRight,
  ArrowRight,
  ShieldCheck,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { ListenButton } from "@/components/ListenButton";
import { FadeContent } from "@/components/FadeContent";
import { CaseSummary } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

type SituationId = "about_to_rent" | "already_renting" | "moving_out";

const SITUATION_NEXT: Record<
  SituationId,
  { href: string; titleKey: string; descKey: string; icon: typeof FileText }
> = {
  about_to_rent: {
    href: "/agreement",
    titleKey: "nextActionAboutToRent",
    descKey: "nextActionAboutToRentDesc",
    icon: FileText,
  },
  already_renting: {
    href: "/inspect",
    titleKey: "nextActionAlreadyRenting",
    descKey: "nextActionAlreadyRentingDesc",
    icon: Camera,
  },
  moving_out: {
    href: "/moveout",
    titleKey: "nextActionMovingOut",
    descKey: "nextActionMovingOutDesc",
    icon: ArrowLeftRight,
  },
};

export default function Home() {
  const t = useTranslations();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [micText, setMicText] = useState("");
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [situation, setSituation] = useState<SituationId | null>(null);

  useEffect(() => {
    const syncCases = () => {
      if (!getAccessToken()) {
        setCases([]);
        return;
      }
      try {
        const raw = localStorage.getItem("kg_cases");
        setCases(raw ? JSON.parse(raw) : []);
      } catch {
        setCases([]);
      }
    };
    syncCases();
    window.addEventListener("storage", syncCases);
    return () => window.removeEventListener("storage", syncCases);
  }, []);

  const selectedAction = situation ? SITUATION_NEXT[situation] : null;

  return (
    <div className="relative overflow-hidden">
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-10">
        {/* Hero — Asymmetric Split with Stamp-Paper Evidence Artifact */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-4 text-center sm:text-start">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[var(--ink-primary)] leading-[1.15]">
              {t("heroTitle")}
            </h1>
            <p className="text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed max-w-xl">
              {t("heroSubtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                onClick={() => setShowQuestionnaire((v) => !v)}
                className="h-12 px-6 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold text-base shadow-sm flex items-center justify-center gap-2"
              >
                <span>{t("getStarted")}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
              <Link href="/agreement?sample=1" className="inline-flex">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto h-12 px-5 rounded-xl border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] font-semibold text-sm"
              >
                Try with a sample agreement
              </Button>
            </Link>
            </div>
          </div>

          {/* Stamp-Paper Evidence Artifact */}
          <FadeContent className="lg:col-span-5" trigger="mount" delay={120} yOffset={12}>
            <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    Case File · Gulberg III, Lahore
                  </div>
                  <div className="text-base font-bold text-[var(--ink-primary)] tabular-nums">
                    Deposit: PKR 150,000
                  </div>
                </div>
                <span className="stamp-seal inline-block rounded border-2 border-[var(--seal-crimson)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--seal-crimson)]">
                  Verified Evidence
                </span>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-amber-900">
                    Flagged Clause
                  </span>
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                    Critical
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-primary)] leading-relaxed">
                  &ldquo;Security deposit is non-refundable in case of early termination.&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] pt-1">
                <span>4 rooms timestamped</span>
                <span className="font-mono tabular-nums text-[var(--accent-emerald)] font-semibold">
                  EN / اردو
                </span>
              </div>
            </div>
          </FadeContent>
        </section>

        {/* 3-Step Questionnaire (opened from Get Started) */}
        {showQuestionnaire && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-4 shadow-sm kg-animate-pop">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              Where are you in your rental journey?
            </h2>
            <div className="grid gap-2.5">
              {(Object.keys(SITUATION_NEXT) as SituationId[]).map((id) => {
                const item = SITUATION_NEXT[id];
                const Icon = item.icon;
                const active = situation === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSituation(id)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                      active
                        ? "border-[var(--accent-emerald)] bg-emerald-50/70"
                        : "border-[var(--border-hairline)] bg-[#fbf9f5] hover:border-[var(--accent-emerald)]/40"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-[var(--ink-primary)]">{t(item.titleKey)}</div>
                      <div className="text-sm text-[var(--ink-muted)]">{t(item.descKey)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedAction && (
              <Link href={selectedAction.href} className="block pt-1">
                <Button className="w-full h-12 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-bold">
                  Continue to {t(selectedAction.titleKey)}
                </Button>
              </Link>
            )}
          </section>
        )}

        {/* Prominent Voice Feature */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-white p-5 space-y-3 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                Ask in Urdu or English
              </h2>
              <p className="text-sm text-[var(--ink-muted)]">
                Tap the mic to speak your rental question or listen to your rights.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <MicButton
                onResult={(txt) => setMicText(txt)}
                label="Speak"
                className="bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)]"
              />
              <ListenButton
                text={micText || t("heroSubtitle")}
                label="Listen"
                className="border border-[var(--border-hairline)] bg-[#fbf9f5] text-[var(--ink-primary)] hover:bg-[#f3efe6]"
              />
            </div>
          </div>
          {micText && (
            <div className="rounded-xl bg-[#fbf9f5] border border-[var(--border-hairline)] p-3 text-sm text-[var(--ink-primary)]">
              &ldquo;{micText}&rdquo;
            </div>
          )}
        </section>

        {/* Non-clickable "What happens" Timeline */}
        <FadeContent delay={60} yOffset={10}>
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            What happens
          </h2>
          <ol className="relative border-s-2 border-[var(--accent-emerald)]/30 ms-3 space-y-5 ps-5">
            <li>
              <span className="absolute -start-[9px] mt-1 h-4 w-4 rounded-full bg-[var(--accent-emerald)] border-2 border-white" />
              <div className="text-sm font-bold text-[var(--ink-primary)]">
                1. Check your agreement
              </div>
              <p className="text-sm text-[var(--ink-muted)]">
                Spot illegal deposit, notice, or eviction clauses in seconds — explained in Urdu.
              </p>
            </li>
            <li>
              <span className="absolute -start-[9px] mt-1 h-4 w-4 rounded-full bg-[var(--accent-emerald)] border-2 border-white" />
              <div className="text-sm font-bold text-[var(--ink-primary)]">
                2. Record move-in condition
              </div>
              <p className="text-sm text-[var(--ink-muted)]">
                Capture timestamped room photos and get landlord acknowledgment.
              </p>
            </li>
            <li>
              <span className="absolute -start-[9px] mt-1 h-4 w-4 rounded-full bg-[var(--accent-emerald)] border-2 border-white" />
              <div className="text-sm font-bold text-[var(--ink-primary)]">
                3. Compare at move-out &amp; claim deposit
              </div>
              <p className="text-sm text-[var(--ink-muted)]">
                Prove normal wear-and-tear and generate a demand letter if needed.
              </p>
            </li>
          </ol>
        </section>
        </FadeContent>

        {/* Saved Records (only shown when user has records) */}
        {cases.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              Your saved records
            </h2>
            <div className="grid gap-2">
              {cases.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`/ack/${c.id}`}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[var(--border-hairline)] bg-white hover:border-[var(--accent-emerald)]/40 text-sm font-medium text-[var(--ink-primary)]"
                >
                  <span>{c.title}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--ink-muted)] rtl:rotate-180" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
