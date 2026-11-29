"use client";

export type PostResult = { ok: true; data: Record<string, unknown> } | { ok: false; message: string };

/** POSTs JSON to one of our API routes and returns a user-facing message on failure. */
export async function postJson(url: string, body: unknown): Promise<PostResult> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) return { ok: false, message: "Your session has ended. Sign in again." };
    if (!res.ok) {
      const field = Array.isArray(data.fields) && data.fields[0] ? ` (${data.fields[0].path}: ${data.fields[0].message})` : "";
      return { ok: false, message: `${data.error ?? "Request failed."}${field}` };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, message: "Network error. Check your connection." };
  }
}
