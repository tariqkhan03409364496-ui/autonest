import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "buyer" | "seller" | "admin";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isVerifiedSeller: boolean;
  isBanned: boolean;
};

/**
 * The logged-in user, or null. Checked once per request (React cache).
 * getClaims() validates the login token, so this is safe to trust on the server.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_verified_seller, is_banned")
    .eq("id", data.claims.sub)
    .maybeSingle();

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : "",
    fullName: profile?.full_name ?? "",
    role: (profile?.role as UserRole | undefined) ?? "buyer",
    isVerifiedSeller: profile?.is_verified_seller ?? false,
    isBanned: profile?.is_banned ?? false,
  };
});

/** First name for greetings, e.g. "Ali" from "Ali Khan". */
export function firstName(user: Pick<CurrentUser, "fullName" | "email">) {
  return user.fullName.trim().split(/\s+/)[0] || user.email.split("@")[0] || "there";
}
