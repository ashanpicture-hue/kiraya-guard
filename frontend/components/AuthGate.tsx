"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { saveReturnUrl } from "@/lib/auth";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [checked, setChecked] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kg_session");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.access_token) {
          setAuthed(true);
        }
      }
    } catch {}
    setChecked(true);
  }, []);

  if (!checked) return null;

  if (!authed) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--accent-emerald)] text-white flex items-center justify-center shadow-sm">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[var(--ink-primary)]">
            Sign in to continue
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Agreement checks are free without an account. Sign in to save room
            inspections, move-out comparisons, and demand letters.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/login" onClick={() => saveReturnUrl()} className="flex-1">
            <Button className="w-full h-11 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-semibold">
              Sign in
            </Button>
          </Link>
          <Link href="/signup" onClick={() => saveReturnUrl()} className="flex-1">
            <Button className="w-full h-11 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] font-semibold">
              Create account
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
