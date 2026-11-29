/**
 * Byte-level image checks shared by upload routes. Pure functions (no decoder), unit-tested.
 * - sniffMime: trust magic bytes, never the client's Content-Type or file extension.
 * - stripMetadata: removes EXIF/XMP/IPTC/comments (incl. GPS) from JPEG, PNG and WebP without re-encoding.
 */
export type SniffedMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export function sniffMime(b: Uint8Array): SniffedMime | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a)
    return "image/png";
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "image/webp";
  if (b.length >= 5 && ascii(b, 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

function ascii(b: Uint8Array, at: number, len: number): string {
  return String.fromCharCode(...b.subarray(at, at + len));
}

export class ImageFormatError extends Error {}

export function stripMetadata(b: Uint8Array): Uint8Array {
  switch (sniffMime(b)) {
    case "image/jpeg":
      return stripJpeg(b);
    case "image/png":
      return stripPng(b);
    case "image/webp":
      return stripWebp(b);
    default:
      throw new ImageFormatError("unsupported image format");
  }
}

/**
 * Keeps only what decoding needs: APP0 (JFIF), APP2 ICC_PROFILE and APP14 (Adobe colour transform); drops every
 * other APPn (EXIF/XMP/MPF/IPTC/maker notes) and COM. Stops at EOI, so data appended after the image (e.g. the
 * MPF secondary images phones append, each with its own EXIF/GPS block) is never copied.
 */
function stripJpeg(b: Uint8Array): Uint8Array {
  const out: number[] = [0xff, 0xd8];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new ImageFormatError("corrupt JPEG marker");
    const marker = b[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
      continue;
    }
    if (marker === 0xd9) {
      out.push(0xff, 0xd9);
      return Uint8Array.from(out);
    }
    if (marker >= 0xd0 && marker <= 0xd7) {
      out.push(0xff, marker);
      i += 2;
      continue;
    }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) throw new ImageFormatError("corrupt JPEG segment");
    if (keepJpegSegment(marker, b.subarray(i + 4, i + 2 + len))) for (let j = i; j < i + 2 + len; j += 1) out.push(b[j]);
    i += 2 + len;
    if (marker === 0xda) {
      // Entropy-coded scan data: runs until the next marker that is not byte stuffing (FF00) or a restart (FFD0-D7).
      while (i < b.length && !(b[i] === 0xff && i + 1 < b.length && b[i + 1] !== 0x00 && !(b[i + 1] >= 0xd0 && b[i + 1] <= 0xd7))) {
        out.push(b[i]);
        i += 1;
      }
    }
  }
  throw new ImageFormatError("JPEG has no end-of-image marker");
}

function keepJpegSegment(marker: number, data: Uint8Array): boolean {
  if (marker === 0xfe) return false; // COM
  if (marker < 0xe0 || marker > 0xef) return true; // not APPn: tables, frame, scan headers
  if (marker === 0xe0 || marker === 0xee) return true; // JFIF, Adobe
  return marker === 0xe2 && ascii(data, 0, 12) === "ICC_PROFILE\0";
}

const PNG_DROP = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

function stripPng(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const type = ascii(b, i + 4, 4);
    const end = i + 12 + len;
    if (end > b.length) throw new ImageFormatError("corrupt PNG chunk");
    if (!PNG_DROP.has(type)) parts.push(b.subarray(i, end));
    i = end;
    if (type === "IEND") break;
  }
  return concat(parts);
}

function stripWebp(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const type = ascii(b, i, 4);
    const size = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | ((b[i + 7] << 24) >>> 0);
    const end = i + 8 + size + (size % 2);
    if (i + 8 + size > b.length) throw new ImageFormatError("corrupt WebP chunk");
    if (type !== "EXIF" && type !== "XMP ") {
      const chunk = b.slice(i, Math.min(end, b.length));
      if (type === "VP8X") {
        chunk[8] &= ~(0x08 | 0x04); // clear EXIF and XMP presence flags
      }
      parts.push(chunk);
    }
    i = end;
  }
  const body = concat(parts);
  const header = new Uint8Array(12);
  header.set(b.subarray(0, 12));
  const riffSize = body.length + 4;
  header[4] = riffSize & 0xff;
  header[5] = (riffSize >> 8) & 0xff;
  header[6] = (riffSize >> 16) & 0xff;
  header[7] = (riffSize >>> 24) & 0xff;
  return concat([header, body]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
