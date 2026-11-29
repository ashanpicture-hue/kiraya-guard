"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { signUpWithEmail } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signUpWithEmail(email, password, fullName);
      router.push("/login");
    } catch (err: any) {
      setError(err.message || "Unable to create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-bold text-[var(--accent-emerald)]">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-emerald)] text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          Kiraya Guard
        </Link>

        <Card className="border-[var(--border-hairline)] shadow-sm">
          <CardHeader className="text-center space-y-1">
            <CardTitle className="text-xl font-bold text-[var(--ink-primary)]">Create your account</CardTitle>
            <p className="text-xs text-[var(--ink-muted)]">
              Protect your security deposit with timestamped records
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="full-name" className="text-sm font-medium leading-none">Full Name</label>
                <Input
                  id="full-name"
                  type="text"
                  required
                  placeholder="Ayesha Khan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium leading-none">Email</label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium leading-none">Password</label>
                <Input
                  id="password"
                  type="password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <TurnstileWidget
                onVerify={(t) => setTurnstileToken(t)}
                onExpire={() => setTurnstileToken("")}
              />

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
                className="w-full h-11 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-semibold"
              >
                {loading ? "Creating account…" : "Create account"}
              </Button>

              <p className="text-center text-xs text-[var(--ink-muted)]">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-[var(--accent-emerald)] underline">
                  Sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
