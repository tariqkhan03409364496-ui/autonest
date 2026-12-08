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
 * Counts one attempt and says whether it is allowed.
 * `parts` identify who is acting, for example ["ip"] or ["ip", email].
 * If the counter cannot be reached the action is allowed (Supabase's own
 * limits still apply), so an outage never locks everyone out.
 */
export async function allow(
  action: string,
  limit: number,
  windowSeconds: number,
  parts: { ip?: boolean; id?: string } = { ip: true },
): Promise<boolean> {
  const key = [action, parts.ip ? await clientIp() : "", parts.id ? hash(parts.id) : ""].join(":");
  try {
    const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("rate limit check failed:", error.code, error.message);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.error("rate limit check failed:", e instanceof Error ? e.message : e);
    return true;
  }
}
