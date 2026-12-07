import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/**
 * DANGER: this client uses the SECRET key and ignores Row Level Security.
 *
 * Use it ONLY on the server, ONLY for jobs no user may do themselves
 * (recording a payment after the gateway has confirmed it), and ALWAYS after
 * checking who is asking. The "server-only" import above makes the build fail
 * if browser code ever imports this file.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "Missing SUPABASE_SECRET_KEY. Add it in Vercel -> Project -> Settings -> Environment Variables.",
    );
  }
  return createSupabaseClient(publicEnv.supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
