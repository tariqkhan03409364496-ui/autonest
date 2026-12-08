import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type ContactPackage = {
  id: number;
  code: string;
  name: string;
  description: string;
  price: number;
  contact_unlocks: number | null;
  messaging_enabled: boolean;
  validity_days: number;
};

export async function getPackages(): Promise<ContactPackage[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("communication_packages")
    .select("id, code, name, description, price, contact_unlocks, messaging_enabled, validity_days")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw new Error(`getPackages failed: ${error.message}`);
  return data;
}
