"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[KirayaGuard Global Error]", error);
  }, [error]);

  return (
    <html lang="en" dir="ltr">
      <body className="min-h-[100dvh] bg-[#fbf9f5] text-[#161b18] flex items-center justify-center p-4 font-sans antialiased">
        <main
          role="alert"
          aria-live="assertive"
          className="w-full max-w-lg rounded-2xl border border-[#e4dfd5] bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9e2a2b]">
              Kiraya Guard
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#161b18]">
              Something unexpected happened
            </h1>
            <p className="text-sm text-[#525d56] leading-relaxed">
              Your saved rental records in this browser are safe. You can retry or return to the home screen.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center justify-center rounded-xl bg-[#0f3d2e] px-5 min-h-[44px] text-sm font-semibold text-white hover:bg-[#16523e] cursor-pointer"
            >
              Try again
            </button>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-[#e4dfd5] bg-white px-5 min-h-[44px] text-sm font-semibold text-[#161b18] hover:bg-[#fbf9f5]"
            >
              Go to Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
