import type { Metadata } from "next";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a Kiraya Guard account to save and protect your security deposit records.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SignupPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <a href="/" className="flex items-center gap-2 self-center font-bold text-[var(--accent-emerald)]">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-emerald)] text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L4 6v6c0 5.5 3.6 10.7 8 12 4.4-1.3 8-6.5 8-12V6L12 2z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </div>
          Kiraya Guard
        </a>
        <SignupForm />
      </div>
    </div>
  );
}
