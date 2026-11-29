"use client";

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

export function AppHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const { locale, toggleLocale } = useAppLocale();

  const navItems = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/agreement", label: t("agreement"), icon: FileText },
    { href: "/inspect", label: t("inspect"), icon: Camera },
    { href: "/moveout", label: t("moveout"), icon: ArrowLeftRight },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-md print:hidden">
      <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 group min-h-[44px] rounded-lg px-1 shrink-0"
        >
          <div className="h-9 w-9 rounded-lg bg-[var(--accent-emerald)] text-[#fbf9f5] flex items-center justify-center shadow-sm group-hover:bg-[var(--accent-emerald-hover)] transition-colors shrink-0">
            <ShieldCheck className="h-5 w-5 text-[#e6c280]" aria-hidden="true" />
          </div>
          <span className="font-bold text-base sm:text-lg tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
            {t("appName")}
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <nav aria-label="Main navigation" className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0",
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

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={
              locale === "ur"
                ? "Switch language to English"
                : "زبان اردو میں تبدیل کریں"
            }
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs sm:text-sm font-semibold text-[var(--ink-primary)] hover:bg-black/5 transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            <Languages className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
            <span>{t("switchLanguage")}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
