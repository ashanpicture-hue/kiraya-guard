const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export interface AuthSession {
  access_token: string;
  user: { id: string; email?: string };
}

export function isSupabaseConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthSession> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth is not configured yet.");
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || "Sign in failed");
  }
  try {
    localStorage.setItem("kg_session", JSON.stringify(data));
  } catch {}
  return data;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string
): Promise<any> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth is not configured yet.");
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({
      email,
      password,
      data: fullName ? { full_name: fullName } : undefined,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || "Sign up failed");
  }
  return data;
}
