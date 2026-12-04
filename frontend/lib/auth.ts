/**
 * Auth helpers — client-side only.
 * The server is the source of truth; this is just a convenience layer
 * for attaching the JWT to outgoing API calls.
 */

export interface KgSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
}

/** Read the stored session from localStorage. Returns null if none. */
export function getSession(): KgSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("kg_session");
    if (!raw) return null;
    const parsed: KgSession = JSON.parse(raw);
    if (!parsed?.access_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Returns the access_token string, or null. */
export function getAccessToken(): string | null {
  return getSession()?.access_token ?? null;
}

/** Build Authorization header object, or empty object if not signed in. */
export function authHeaders(): Record<string, string> {
  const token = getAccessToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

/** Clear the stored session and all cached user rental data (sign out). */
export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [
      "kg_session",
      "kg_cases",
      "kg_letter",
      "kg_deposit_amount",
    ];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("kg_case_") || k.startsWith("sb-"))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
    sessionStorage.removeItem("kg_draft_inspect");
    sessionStorage.removeItem("kg_draft_agreement");
    sessionStorage.removeItem("kg_draft_moveout");
    window.dispatchEvent(new Event("storage"));
  } catch {}
}

const RETURN_TO_KEY = "kg_return_to";

function isSafeRelativePath(path: string | null | undefined): path is string {
  if (!path) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (path.startsWith("/login") || path.startsWith("/signup") || path.startsWith("/auth/")) {
    return false;
  }
  return true;
}

/** Save the current path so login/signup/OAuth returns the user where they left off. */
export function saveReturnUrl(path?: string): void {
  if (typeof window === "undefined") return;
  const target = path ?? `${window.location.pathname}${window.location.search}`;
  if (!isSafeRelativePath(target)) return;
  try {
    sessionStorage.setItem(RETURN_TO_KEY, target);
  } catch {}
}

/** Read the saved return URL (checking ?next= first, then sessionStorage). */
export function getReturnUrl(): string {
  if (typeof window === "undefined") return "/";
  try {
    const nextParam = new URLSearchParams(window.location.search).get("next");
    if (isSafeRelativePath(nextParam)) return nextParam;
    const stored = sessionStorage.getItem(RETURN_TO_KEY);
    if (isSafeRelativePath(stored)) return stored;
  } catch {}
  return "/";
}

/** Read and clear the saved return URL. */
export function consumeReturnUrl(): string {
  const target = getReturnUrl();
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(RETURN_TO_KEY);
    } catch {}
  }
  return target;
}
