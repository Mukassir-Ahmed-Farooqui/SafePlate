/** Up to two initials for the avatar: from the display name, else the email's local part, else "?". */
export function initials(displayName: string | null | undefined, email: string | null | undefined): string {
  const name = displayName?.trim();
  if (name) {
    const parts = name.split(/\s+/u).filter(Boolean);
    const chars = (parts.length > 1 ? [parts[0], parts.at(-1)!] : [parts[0]]).map((p) => [...p][0]);
    return chars.join("").toLocaleUpperCase();
  }
  const local = email?.split("@")[0]?.replace(/[^\p{L}\p{N}]/gu, "");
  return local ? [...local][0].toLocaleUpperCase() : "?";
}
