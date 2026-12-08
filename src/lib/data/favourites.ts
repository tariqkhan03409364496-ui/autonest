import "server-only";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Ids of the cars the logged-in user has saved (empty when logged out). */
export async function getSavedIds(): Promise<Set<string>> {
  const user = await getCurrentUser();
  if (!user) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase.from("favourites").select("car_id").eq("user_id", user.id);
  if (error) console.error("favourites load failed:", error.message);
  return new Set((data ?? []).map((r) => r.car_id));
}
