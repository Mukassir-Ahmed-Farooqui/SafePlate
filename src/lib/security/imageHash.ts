/** Hex-encoded 64-bit perceptual hashes (dHash). */
export function hammingDistanceHex(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

export const DHASH_DUPLICATE_THRESHOLD = 6;

export function isNearDuplicate(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return hammingDistanceHex(a, b) <= DHASH_DUPLICATE_THRESHOLD;
}

/**
 * dHash from a 9x8 grayscale matrix (row-major, 72 values). The browser computes the matrix with
 * a canvas; this pure function is shared so the server can recompute it if a decoder is available.
 */
export function dHashFromGray(gray: number[]): string {
  if (gray.length !== 72) throw new Error("dHash expects 9x8 = 72 grayscale values");
  let bits = "";
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits += gray[y * 9 + x] > gray[y * 9 + x + 1] ? "1" : "0";
    }
  }
  let hex = "";
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

export async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
