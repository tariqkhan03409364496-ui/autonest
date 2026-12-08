/**
 * Only allow redirects to pages on this website.
 * Blocks tricks like "//evil.com" or "https://evil.com" in a ?next= link.
 */
export function safeNext(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.length > 300) return fallback;
  return value;
}
