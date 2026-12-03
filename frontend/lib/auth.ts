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
    window.dispatchEvent(new Event("storage"));
  } catch {}
}
