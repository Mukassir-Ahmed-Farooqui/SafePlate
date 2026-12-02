"use client";
import type { ErrorsDict } from "@/lib/i18n/ns/errors";

export type PostResult = { ok: true; data: Record<string, unknown> } | { ok: false; message: string };

/**
 * The reader's-language message for a failed API call: the route's own error by its `code`, else a
 * message for the HTTP status, else the server's English text. Field names are kept so a form can point at them.
 */
export function apiErrorMessage(status: number, data: { code?: string; error?: string; fields?: { path: string }[] }, errors: ErrorsDict): string {
  if (status === 401) return errors.session_ended;
  const byCode = data.code && data.code in errors ? errors[data.code as keyof ErrorsDict] : undefined;
  const byStatus = errors[`s${status}` as keyof ErrorsDict] as string | undefined;
  const base = byCode ?? byStatus ?? data.error ?? errors.request_failed;
  const field = Array.isArray(data.fields) && data.fields[0] ? ` (${data.fields[0].path})` : "";
  return `${base}${field}`;
}

/** POSTs JSON to one of our API routes and returns a user-facing message on failure. */
export async function postJson(url: string, body: unknown, errors: ErrorsDict): Promise<PostResult> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, message: apiErrorMessage(res.status, data, errors) };
    return { ok: true, data };
  } catch {
    return { ok: false, message: errors.network };
  }
}
