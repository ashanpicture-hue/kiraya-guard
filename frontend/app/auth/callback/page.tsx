"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { completeOAuthFromHash } from "@/lib/supabase";
import { identifyUser } from "@/lib/analytics";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;

    // OAuth PKCE / implicit flow — tokens come back in hash
    if (hash && hash.includes("access_token")) {
      completeOAuthFromHash(hash)
        .then((session) => {
          identifyUser(session.user);
          router.replace("/");
        })
        .catch((err) => setError(err.message));
      return;
    }

    // Error from Supabase in query string
    const params = new URLSearchParams(search);
    const errorDesc = params.get("error_description") || params.get("error");
    if (errorDesc) {
      setError(errorDesc);
      return;
    }

    // No token and no error — redirect to login
    router.replace("/login");
  }, [router]);

  if (error) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm font-semibold text-red-600">Authentication failed</p>
        <p className="text-xs text-muted-foreground max-w-xs">{error}</p>
        <a href="/login" className="text-sm underline underline-offset-4">
          Try again
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3 p-6">
      <span className="h-6 w-6 rounded-full border-2 border-[var(--accent-emerald)]/30 border-t-[var(--accent-emerald)] animate-spin" />
      <p className="text-sm text-muted-foreground">Signing you in…</p>
    </div>
  );
}
