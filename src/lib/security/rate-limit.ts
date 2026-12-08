import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** The visitor's IP address as Vercel reports it. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Emails are hashed so the counter table never stores personal data. */
const hash = (s: string) => createHash("sha256").update(s.toLowerCase()).digest("hex").slice(0, 24);

/**
 * Counts one attempt. Returns 0 if it is allowed, otherwise how many seconds
 * the visitor must wait. `parts` identify who is acting (network, account...).
 * If the counter cannot be reached the action is allowed (Supabase's own
 * limits still apply), so an outage never locks everyone out.
 */
export async function waitSeconds(
  action: string,
  limit: number,
  windowSeconds: number,
  parts: { ip?: boolean; id?: string } = { ip: true },
): Promise<number> {
  const key = [action, parts.ip ? await clientIp() : "", parts.id ? hash(parts.id) : ""].join(":");
  const args = { p_key: key, p_limit: limit, p_window_seconds: windowSeconds };
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("rate_limit_hit", args);
    if (!error) return Math.max(0, Number(data) || 0);
    if (error.code === "PGRST202") {
      // Older database without the countdown function.
      const old = await admin.rpc("hit_rate_limit", args);
      if (!old.error) return old.data === false ? windowSeconds : 0;
    }
    console.error("rate limit check failed:", error.code, error.message);
    return 0;
  } catch (e) {
    console.error("rate limit check failed:", e instanceof Error ? e.message : e);
    return 0;
  }
}

/** True if the attempt is allowed. */
export async function allow(...args: Parameters<typeof waitSeconds>): Promise<boolean> {
  return (await waitSeconds(...args)) === 0;
}

/** "3 minutes", "45 seconds" */
export function waitText(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const m = Math.ceil(seconds / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}
