import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/**
 * Supabase client for PUBLIC data (brands, cities, approved ads) on the server.
 * It never reads cookies, so it acts as a logged-out visitor and its results
 * can be cached and shared between visitors with "use cache".
 */
export function createPublicClient() {
  return createSupabaseClient(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
