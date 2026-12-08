"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Every admin action checks the role here and again in the database (RLS). */
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.isBanned) redirect("/");
  return user;
}

const idSchema = z.uuid();

export async function approveAd(formData: FormData) {
  await requireAdmin();
  const id = idSchema.safeParse(formData.get("carId"));
  if (!id.success) redirect("/admin/ads");

  const supabase = await createClient();
  const { error } = await supabase
    .from("cars")
    .update({ status: "approved" })
    .eq("id", id.data)
    .eq("status", "pending_review");
  if (error) console.error("approve failed:", error.message);

  updateTag("cars");
  redirect(error ? "/admin/ads?error=1" : "/admin/ads?approved=1");
}

const rejectSchema = z.object({
  carId: z.uuid(),
  reason: z.string().trim().min(5).max(500),
});

export async function rejectAd(formData: FormData) {
  await requireAdmin();
  const parsed = rejectSchema.safeParse({ carId: formData.get("carId"), reason: formData.get("reason") });
  if (!parsed.success) redirect("/admin/ads?error=reason");

  const supabase = await createClient();
  const { error } = await supabase
    .from("cars")
    .update({ status: "rejected", rejection_reason: parsed.data.reason })
    .eq("id", parsed.data.carId)
    .eq("status", "pending_review");
  if (error) console.error("reject failed:", error.message);

  updateTag("cars");
  redirect(error ? "/admin/ads?error=1" : "/admin/ads?rejected=1");
}
