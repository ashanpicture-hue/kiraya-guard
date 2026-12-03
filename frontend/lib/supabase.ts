const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export interface AuthSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  user?: { id: string; email?: string };
}

export function isSupabaseConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function saveSession(session: AuthSession): void {
  try {
    localStorage.setItem("kg_session", JSON.stringify(session));
  } catch {}
}

export async function signInWithEmail(
  email: string,
  password: string,
  captchaToken?: string
): Promise<AuthSession> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth is not configured yet.");
  }
  const body: Record<string, any> = { email, password };
  if (captchaToken) {
    body.gotrue_meta_security = { captcha_token: captchaToken };
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || "Sign in failed");
  }
  saveSession(data);
  return data;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string,
  captchaToken?: string
): Promise<any> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth is not configured yet.");
  }
  const body: Record<string, any> = {
    email,
    password,
    data: fullName ? { full_name: fullName } : undefined,
  };
  if (captchaToken) {
    body.gotrue_meta_security = { captcha_token: captchaToken };
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || "Sign up failed");
  }
  if (data?.access_token) {
    saveSession(data);
  }
  return data;
}

export function signInWithOAuth(provider: "google" | "github"): void {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth is not configured yet.");
  }
  const redirectTo = `${window.location.origin}/auth/callback`;
  const url = `${SUPABASE_URL}/auth/v1/authorize?provider=${encodeURIComponent(
    provider
  )}&redirect_to=${encodeURIComponent(redirectTo)}`;
  window.location.href = url;
}

export async function completeOAuthFromHash(hash: string): Promise<AuthSession> {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  const params = new URLSearchParams(clean);
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token") || undefined;
  const expiresIn = params.get("expires_in");
  const errorDesc = params.get("error_description") || params.get("error");

  if (errorDesc) {
    throw new Error(errorDesc);
  }
  if (!accessToken) {
    throw new Error("Missing access token in OAuth callback.");
  }

  let user: AuthSession["user"] | undefined;
  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        user = await res.json();
      }
    } catch {}
  }

  const session: AuthSession = {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: expiresIn ? Math.floor(Date.now() / 1000) + Number(expiresIn) : undefined,
    user,
  };
  saveSession(session);
  return session;
}

export async function refreshAuthSession(force = false): Promise<AuthSession | null> {
  if (typeof window === "undefined" || !isSupabaseConfigured()) return null;
  try {
    const raw = localStorage.getItem("kg_session");
    if (!raw) return null;
    const current: AuthSession = JSON.parse(raw);
    if (!current?.refresh_token) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (!force && current.expires_at && current.expires_at - 60 > nowSec) {
      return current;
    }

    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ refresh_token: current.refresh_token }),
    });
    if (!res.ok) return null;
    const data: AuthSession = await res.json();
    if (data?.access_token) {
      saveSession(data);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}
