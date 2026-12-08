import "server-only";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ActivePackage = {
  id: string;
  name: string;
  unlocksLeft: number | null; // null = unlimited
  messaging: boolean;
  expiresAt: string;
};

/** The logged-in user's packages that are still valid. */
export async function getActivePackages(): Promise<ActivePackage[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("buyer_packages")
    .select("id, unlocks_total, unlocks_used, messaging_enabled, expires_at, package:communication_packages(name)")
    .eq("user_id", user.id)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at")
    .returns<
      { id: string; unlocks_total: number | null; unlocks_used: number; messaging_enabled: boolean; expires_at: string; package: { name: string } | null }[]
    >();
  if (error) console.error("packages load failed:", error.message);
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.package?.name ?? "Package",
    unlocksLeft: p.unlocks_total === null ? null : p.unlocks_total - p.unlocks_used,
    messaging: p.messaging_enabled,
    expiresAt: p.expires_at,
  }));
}

export type ContactState =
  | { kind: "guest" }
  | { kind: "owner" }
  | { kind: "locked"; canUnlock: boolean; canMessage: boolean }
  | { kind: "unlocked"; phone: string; whatsapp: string | null; canMessage: boolean; conversationId: string | null };

/** What the "Contact the seller" box should show to this visitor for this ad. */
export async function getContactState(carId: string, sellerId: string): Promise<ContactState> {
  const user = await getCurrentUser();
  if (!user) return { kind: "guest" };
  if (user.id === sellerId) return { kind: "owner" };

  const supabase = await createClient();
  const [contact, packages, messaging, conversation] = await Promise.all([
    // Returns a row only if this buyer has unlocked this ad (checked in the database).
    supabase.rpc("get_seller_contact", { p_car_id: carId }).maybeSingle<{ phone: string; whatsapp: string | null }>(),
    getActivePackages(),
    supabase.rpc("has_messaging_access", { p_car_id: carId }),
    supabase.from("conversations").select("id").eq("car_id", carId).eq("buyer_id", user.id).maybeSingle(),
  ]);

  const canMessageAny = packages.some((p) => p.messaging);
  if (contact.data) {
    return {
      kind: "unlocked",
      phone: contact.data.phone,
      whatsapp: contact.data.whatsapp,
      canMessage: messaging.data === true,
      conversationId: conversation.data?.id ?? null,
    };
  }
  return {
    kind: "locked",
    canUnlock: packages.some((p) => p.unlocksLeft === null || p.unlocksLeft > 0),
    canMessage: canMessageAny,
  };
}
