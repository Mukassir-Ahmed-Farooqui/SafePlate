/**
 * Make free text safe inside a PostgREST or() filter: drop the characters that
 * would split or break the filter, collapse spaces, then escape LIKE wildcards
 * so the term is matched literally.
 */
export function orSafe(input: string): string {
  return input
    .replace(/[,()"'*:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\%_]/g, (c) => `\\${c}`);
}
