import "server-only";
import { headers } from "next/headers";

/**
 * The website address used in email links (confirm email, reset password).
 * Production uses NEXT_PUBLIC_SITE_URL. Preview and local builds use the
 * address the visitor is on. Supabase only accepts addresses that are in its
 * "Redirect URLs" list, so a fake Host header cannot send links elsewhere.
 */
export async function getSiteOrigin(): Promise<string> {
  if (process.env.VERCEL_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
