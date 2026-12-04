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
  ChevronDown,
  LogOut,
  Trash2,
  User,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/components/IntlProviderWrapper";
import { getAccessToken, clearSession } from "@/lib/auth";
import { deleteAccount } from "@/lib/api";
import { DeleteAccountDialog } from "@/components/DeleteAccountDialog";
import { LoginButton } from "@/components/LoginButton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const { locale, toggleLocale } = useAppLocale();
  const isAckPage = pathname?.startsWith("/ack");
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const [signedIn, setSignedIn] = useState(false);
  const [headerError, setHeaderError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    const syncAuth = () => setSignedIn(!!getAccessToken());
    syncAuth();
    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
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

  const navItems = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/agreement", label: t("agreement"), icon: FileText },
    { href: "/inspect", label: t("inspect"), icon: Camera },
    { href: "/moveout", label: t("moveout"), icon: ArrowLeftRight },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-md print:hidden">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link
            href={isAckPage ? "#" : "/"}
            className="flex items-center gap-2.5 group min-h-[44px] rounded-lg px-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)]"
          >
            <div className="size-9 rounded-lg bg-[var(--accent-emerald)] text-[#fbf9f5] flex items-center justify-center shadow-sm group-hover:bg-[var(--accent-emerald-hover)] transition-colors shrink-0">
              <ShieldCheck className="size-5 text-[#e6c280]" aria-hidden="true" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
              {t("appName")}
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isAckPage && (
              <>
                <nav
                  aria-label="Main navigation"
                  className="hidden md:flex items-center gap-1"
                >
                  {navItems.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Button
                        key={item.href}
                        asChild
                        variant={active ? "default" : "ghost"}
                        size="sm"
                        className={cn(
                          "h-9 px-3 text-sm",
                          !active && "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        )}
                      >
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                        >
                          <Icon data-icon="inline-start" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </Button>
                    );
                  })}
                </nav>
                <Separator
                  orientation="vertical"
                  className="hidden md:block h-5"
                />
              </>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleLocale}
                aria-label={
                  locale === "ur"
                    ? "Switch language to English"
                    : "زبان اردو میں تبدیل کریں"
                }
                className="h-9 px-2.5 sm:px-3 font-semibold"
              >
                <Languages
                  data-icon="inline-start"
                  className="text-[var(--accent-emerald)]"
                  aria-hidden="true"
                />
                <span>{t("switchLanguage")}</span>
              </Button>

              {!isAckPage &&
                (signedIn ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={t("account")}
                        className="h-9 px-2.5 sm:px-3 font-semibold"
                      >
                        <User
                          data-icon="inline-start"
                          className="text-[var(--accent-emerald)]"
                          aria-hidden="true"
                        />
                        <span className="hidden sm:inline">{t("account")}</span>
                        <ChevronDown
                          data-icon="inline-end"
                          className="text-[var(--ink-muted)]"
                          aria-hidden="true"
                        />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>{t("signedIn")}</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={handleLogout}>
                          <LogOut aria-hidden="true" />
                          <span>{t("logOut")}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteDialogOpen(true)}
                        >
                          <Trash2 aria-hidden="true" />
                          <span>{t("deleteAccount")}</span>
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  !isAuthPage && <LoginButton className="h-9 px-3" />
                ))}
            </div>
          </div>
        </div>

        {headerError && (
          <div
            role="alert"
            aria-live="assertive"
            className="border-t border-[#9e2a2b]/20 bg-[#fffafa] px-4 py-2 text-xs text-[#7c1d1e]"
          >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <span>{headerError}</span>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => setHeaderError(null)}
                className="text-[#7c1d1e] font-semibold"
              >
                {t("close")}
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      {!isAckPage && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md print:hidden"
        >
          <div className="grid grid-cols-4 h-16 max-w-xl mx-auto">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors",
                    active
                      ? "text-[var(--accent-emerald)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[var(--accent-emerald)]"
                    />
                  )}
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-lg px-3 py-1 transition-colors",
                      active && "bg-[var(--accent-emerald)]/10"
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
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
