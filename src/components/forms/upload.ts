"use client";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { dHashFromGray } from "@/lib/security/imageHash";
import type { ErrorsDict } from "@/lib/i18n/ns/errors";
import { apiErrorMessage } from "./post-json";

/**
 * Upload flow: ask our API for a one-time signed URL (it picks the path and checks auth, type, size
 * and rate limit), then PUT the file straight to the private bucket. The client never chooses a path.
 */
export async function uploadEvidence(file: File, purpose: "report" | "corrective" | "claim" | "checkin", errors: ErrorsDict): Promise<string> {
  const res = await fetch("/api/uploads/sign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ purpose, mime: file.type, size: file.size }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(apiErrorMessage(res.status, body, errors) || errors.upload_refused);
  const { error } = await createBrowserSupabase().storage.from("evidence-raw").uploadToSignedUrl(body.path, body.token, file, { contentType: file.type });
  if (error) throw new Error(errors.upload_failed);
  return body.path as string;
}

/** 64-bit difference hash computed in the browser, used to spot re-uploads of the same photo. */
export async function dHashOf(file: File): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 9;
    canvas.height = 8;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(bmp, 0, 0, 9, 8);
    const px = ctx.getImageData(0, 0, 9, 8).data;
    const gray: number[] = [];
    for (let i = 0; i < px.length; i += 4) gray.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    return dHashFromGray(gray);
  } catch {
    return undefined;
  }
}
