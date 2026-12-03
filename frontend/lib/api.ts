import { authHeaders } from "@/lib/auth";
import { refreshAuthSession } from "@/lib/supabase";

const rawApiUrl = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
)
  .trim()
  .replace(/\/+$/, "");

const API_URL = /^https?:\/\//i.test(rawApiUrl)
  ? rawApiUrl
  : `https://${rawApiUrl}`;

export interface CheckerResponse<T = any> {
  approved: boolean;
  rejected_items: string[];
  reason: string;
  data: T;
}

export interface ApiCaseResponse<T = any> {
  case_id: string;
  result: CheckerResponse<T>;
}

export interface CaseSummary {
  id: string;
  title: string;
  endpoint?: string;
  acknowledged?: boolean;
  acknowledged_at?: string | null;
  server_timestamp?: string;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  let msg = `${fallback}: ${res.status}`;
  try {
    const body = await res.json();
    console.error("[KirayaGuard API Error]", {
      url: res.url,
      status: res.status,
      body,
    });
    if (body?.detail) {
      msg =
        typeof body.detail === "string"
          ? body.detail
          : JSON.stringify(body.detail);
    }
  } catch (e) {
    console.error("[KirayaGuard API Error - non-JSON]", {
      url: res.url,
      status: res.status,
      error: e,
    });
  }
  return msg;
}

async function loggedFetch(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const method = init?.method || "GET";
  console.log(`[KirayaGuard API] -> ${method} ${input}`);
  try {
    let res = await fetch(input, init);
    if (res.status === 401 && init?.headers && "Authorization" in (init.headers as Record<string, string>)) {
      const refreshed = await refreshAuthSession(true);
      if (refreshed?.access_token) {
        const nextHeaders = {
          ...(init.headers as Record<string, string>),
          Authorization: `Bearer ${refreshed.access_token}`,
        };
        res = await fetch(input, { ...init, headers: nextHeaders });
      }
    }
    console.log(`[KirayaGuard API] <- ${res.status} ${method} ${input}`);
    return res;
  } catch (err) {
    console.error(`[KirayaGuard API Network Error] ${method} ${input}`, err);
    throw err;
  }
}

export async function getHealth(): Promise<{ status: string }> {
  const res = await loggedFetch(`${API_URL}/health`, { cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res, "Health check failed"));
  return res.json();
}

export async function getCases(): Promise<{ cases: CaseSummary[] }> {
  const res = await loggedFetch(`${API_URL}/cases`, {
    cache: "no-store",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await parseError(res, "Failed to load cases"));
  return res.json();
}

export async function getCase(caseId: string, shareToken?: string | null): Promise<any> {
  const qs = shareToken ? `?token=${encodeURIComponent(shareToken)}` : "";
  const res = await loggedFetch(`${API_URL}/cases/${encodeURIComponent(caseId)}${qs}`, {
    cache: "no-store",
    headers: shareToken ? {} : { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await parseError(res, "Failed to load case"));
  return res.json();
}

export async function ackCase(
  caseId: string,
  landlordNote?: string,
  shareToken?: string | null
): Promise<{
  case_id: string;
  acknowledged: boolean;
  acknowledged_at: string;
  landlord_note?: string | null;
}> {
  const qs = shareToken ? `?token=${encodeURIComponent(shareToken)}` : "";
  const res = await loggedFetch(
    `${API_URL}/cases/${encodeURIComponent(caseId)}/ack${qs}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(shareToken ? {} : authHeaders()),
      },
      body: JSON.stringify(landlordNote ? { landlord_note: landlordNote } : {}),
    }
  );
  if (!res.ok) throw new Error(await parseError(res, "Acknowledge failed"));
  return res.json();
}

export async function postAgreement(body: {
  agreement_text?: string;
  image_base64?: string;
}): Promise<ApiCaseResponse> {
  const res = await loggedFetch(`${API_URL}/agreement`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, "Agreement request failed"));
  return res.json();
}

export async function streamAgreement(
  body: { agreement_text?: string; image_base64?: string; cf_turnstile_token?: string },
  options: {
    onStage?: (stage: string, message: string) => void;
    signal?: AbortSignal;
  } = {}
): Promise<ApiCaseResponse> {
  const res = await loggedFetch(`${API_URL}/agreement/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: options.signal,
  });
  if (!res.ok) throw new Error(await parseError(res, "Agreement stream failed"));
  if (!res.body) throw new Error("Streaming not supported by browser");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: ApiCaseResponse | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() || "";

    for (const chunk of chunks) {
      let eventName = "message";
      let dataLine = "";
      for (const line of chunk.split("\n")) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
      }
      if (!dataLine) continue;
      const parsed = JSON.parse(dataLine);

      if (eventName === "stage") {
        console.log("[KirayaGuard SSE] stage:", parsed);
        options.onStage?.(parsed.stage, parsed.message);
      } else if (eventName === "result") {
        console.log("[KirayaGuard SSE] result:", parsed);
        finalResult = parsed as ApiCaseResponse;
      } else if (eventName === "error") {
        console.error("[KirayaGuard SSE] error:", parsed);
        throw new Error(parsed.message || "Agreement analysis failed");
      } else if (eventName === "cancelled") {
        console.warn("[KirayaGuard SSE] cancelled");
        throw new DOMException("Request cancelled", "AbortError");
      }
    }
  }

  if (!finalResult) throw new Error("Stream ended without a result");
  return finalResult;
}

export async function postInspect(body: {
  room: string;
  frames: string[];
  narration?: string;
}): Promise<ApiCaseResponse> {
  const res = await loggedFetch(`${API_URL}/inspect`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, "Inspect request failed"));
  return res.json();
}

export async function postMoveout(body: {
  move_in_record: any;
  move_out_record: any;
}): Promise<ApiCaseResponse> {
  const res = await loggedFetch(`${API_URL}/moveout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, "Moveout request failed"));
  return res.json();
}

export async function updateCase(
  caseId: string,
  body: {
    title?: string;
    property_location?: string;
    google_maps_url?: string;
  }
): Promise<{
  case_id: string;
  title?: string;
  property_location?: string;
  google_maps_url?: string;
}> {
  const res = await loggedFetch(`${API_URL}/cases/${encodeURIComponent(caseId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, "Update case failed"));
  return res.json();
}

export async function deleteCase(caseId: string): Promise<{ deleted: boolean; case_id: string }> {
  const res = await loggedFetch(`${API_URL}/cases/${encodeURIComponent(caseId)}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await parseError(res, "Delete case failed"));
  return res.json();
}

export async function deleteAccount(): Promise<{ deleted: boolean; user_id: string }> {
  const res = await loggedFetch(`${API_URL}/account`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await parseError(res, "Delete account failed"));
  return res.json();
}

export function removeCaseLocally(caseId: string) {
  try {
    const existingRaw = localStorage.getItem("kg_cases");
    const existing: CaseSummary[] = existingRaw ? JSON.parse(existingRaw) : [];
    localStorage.setItem(
      "kg_cases",
      JSON.stringify(existing.filter((c) => c.id !== caseId))
    );
    localStorage.removeItem(`kg_case_${caseId}`);
  } catch {}
}

export function saveCaseLocally(
  caseId: string,
  title: string,
  payload: Record<string, any>
) {
  try {
    const existingRaw = localStorage.getItem("kg_cases");
    const existing: CaseSummary[] = existingRaw ? JSON.parse(existingRaw) : [];
    const filtered = existing.filter((c) => c.id !== caseId);
    localStorage.setItem(
      "kg_cases",
      JSON.stringify([{ id: caseId, title }, ...filtered])
    );
    localStorage.setItem(
      `kg_case_${caseId}`,
      JSON.stringify({ case_id: caseId, ...payload })
    );
  } catch {}
}
