"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ShieldCheck,
  HomeIcon as Home,
  FileText,
  Camera,
  ArrowLeftRight,
  Languages,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { getAccessToken, clearSession } from "@/lib/auth";
import { deleteAccount } from "@/lib/api";
import { DeleteAccountDialog } from "@/components/DeleteAccountDialog";

export function AppHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const { locale, toggleLocale } = useAppLocale();
  const isAckPage = pathname?.startsWith("/ack");
  const [signedIn, setSignedIn] = useState(false);
  const [headerError, setHeaderError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    setSignedIn(!!getAccessToken());
  }, [pathname]);

  const handleLogout = () => {
    clearSession();
    setSignedIn(false);
    window.location.href = "/";
  };

  const handleConfirmDeleteAccount = async () => {
    setHeaderError(null);
    await deleteAccount();
    clearSession();
    setSignedIn(false);
    setDeleteDialogOpen(false);
    window.location.href = "/";
  };

  const [tracker, setTracker] = useState({
    deposit: "PKR 120,000",
    agreementDone: false,
    roomsDone: 0,
    landlordAck: false,
  });

  useEffect(() => {
    const readTracker = () => {
      try {
        const rawCases = localStorage.getItem("kg_cases");
        const cases: any[] = rawCases ? JSON.parse(rawCases) : [];
        let agreementDone = false;
        let roomsDone = 0;
        let landlordAck = false;
        let deposit = localStorage.getItem("kg_deposit_amount") || "PKR 120,000";

        for (const c of cases) {
          const detailRaw = localStorage.getItem(`kg_case_${c.id}`);
          const detail = detailRaw ? JSON.parse(detailRaw) : null;
          if (detail?.endpoint === "/agreement" && detail?.result) {
            agreementDone = true;
            const dep = detail.result?.data?.deposit || detail.result?.deposit;
            if (dep && typeof dep === "string") deposit = dep;
          }
          if (detail?.endpoint === "/inspect") roomsDone += 1;
          if (detail?.acknowledged) landlordAck = true;
        }
        setTracker({ deposit, agreementDone, roomsDone: Math.min(roomsDone, 6), landlordAck });
      } catch {}
    };
    readTracker();
    window.addEventListener("storage", readTracker);
    return () => window.removeEventListener("storage", readTracker);
  }, [pathname]);

  const navItems = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/agreement", label: t("agreement"), icon: FileText },
    { href: "/inspect", label: t("inspect"), icon: Camera },
    { href: "/moveout", label: t("moveout"), icon: ArrowLeftRight },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-md print:hidden">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          <Link
            href={isAckPage ? "#" : "/"}
            className="flex items-center gap-2 group min-h-[44px] rounded-lg px-1 shrink-0"
          >
            <div className="h-9 w-9 rounded-lg bg-[var(--accent-emerald)] text-[#fbf9f5] flex items-center justify-center shadow-sm group-hover:bg-[var(--accent-emerald-hover)] transition-colors shrink-0">
              <ShieldCheck className="h-5 w-5 text-[#e6c280]" aria-hidden="true" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
              {t("appName")}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {!isAckPage && (
              <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1">
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0",
                        active
                          ? "bg-[var(--accent-emerald)] text-white shadow-sm"
                          : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-black/5"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={locale === "ur" ? "Switch language to English" : "زبان اردو میں تبدیل کریں"}
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--ink-primary)] hover:bg-black/5 transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <Languages className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
              <span>{t("switchLanguage")}</span>
            </button>

            {signedIn && !isAckPage && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2.5 min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-black/5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Log out
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="px-2.5 min-h-[40px] rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Delete account
                </button>
              </div>
            )}
          </div>
        </div>
        {headerError && (
          <div
            role="alert"
            aria-live="assertive"
            className="border-t border-[#9e2a2b]/20 bg-[#fffafa] px-4 py-2 text-xs text-[#7c1d1e]"
          >
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
              <span>{headerError}</span>
              <button
                type="button"
                onClick={() => setHeaderError(null)}
                className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
              >
                {t("close")}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar (360px friendly) */}
      {!isAckPage && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-hairline)] bg-white/95 backdrop-blur-md print:hidden"
        >
          <div className="grid grid-cols-4 h-16">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors",
                    active
                      ? "text-[var(--accent-emerald)]"
                      : "text-[var(--ink-muted)]"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="truncate max-w-[76px]">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      <DeleteAccountDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirmDelete={handleConfirmDeleteAccount}
      />
    </>
  );
}
