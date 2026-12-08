"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { slugify } from "@/lib/format";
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

// ----------------------------------------------------------------------------
// Users
// ----------------------------------------------------------------------------

const userOps = ["verify", "unverify", "ban", "unban", "make-buyer", "make-seller", "make-admin"] as const;
const userSchema = z.object({ userId: z.uuid(), op: z.enum(userOps) });

/** Keeps the admin on the same search/filter page after an action. */
function backTo(base: string, formData: FormData, extra: string) {
  const back = String(formData.get("back") ?? "");
  const qs = back.startsWith("?") && back.length < 300 ? back.slice(1) : "";
  const params = new URLSearchParams(qs);
  for (const k of ["done", "error"]) params.delete(k);
  return `${base}?${params.toString() ? `${params.toString()}&` : ""}${extra}`;
}

export async function updateUser(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = userSchema.safeParse({ userId: formData.get("userId"), op: formData.get("op") });
  if (!parsed.success) redirect("/admin/users?error=1");
  const { userId, op } = parsed.data;
  if (userId === admin.id && ["ban", "make-buyer", "make-seller"].includes(op)) {
    redirect(backTo("/admin/users", formData, "error=self"));
  }

  const patch: Record<string, unknown> = {
    verify: { is_verified_seller: true },
    unverify: { is_verified_seller: false },
    ban: { is_banned: true },
    unban: { is_banned: false },
    "make-buyer": { role: "buyer", is_verified_seller: false },
    "make-seller": { role: "seller" },
    "make-admin": { role: "admin" },
  }[op];

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) {
    console.error("update user failed:", error.message);
    redirect(backTo("/admin/users", formData, "error=1"));
  }

  // A suspended seller's ads come off the website straight away.
  if (op === "ban") {
    const { error: adsError } = await supabase
      .from("cars")
      .update({ status: "rejected", rejection_reason: "This account has been suspended. Contact support for help." })
      .eq("seller_id", userId)
      .in("status", ["approved", "pending_review"]);
    if (adsError) console.error("take down banned ads failed:", adsError.message);
    updateTag("cars");
  }
  redirect(backTo("/admin/users", formData, `done=${op}`));
}

// ----------------------------------------------------------------------------
// Support inbox
// ----------------------------------------------------------------------------

const supportSchema = z.object({
  id: z.uuid(),
  status: z.enum(["new", "in_progress", "resolved", "spam"]),
  note: z.string().trim().max(1000),
});

export async function updateSupport(formData: FormData) {
  await requireAdmin();
  const parsed = supportSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) redirect(backTo("/admin/support", formData, "error=1"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("support_messages")
    .update({ status: parsed.data.status, admin_note: parsed.data.note || null })
    .eq("id", parsed.data.id);
  if (error) console.error("update support failed:", error.message);
  redirect(backTo("/admin/support", formData, error ? "error=1" : "done=saved"));
}

const takeDownSchema = z.object({ carId: z.uuid(), reason: z.string().trim().min(5).max(500) });

/** Removes a live ad (for example after a fraud report). The seller sees the reason. */
export async function takeDownAd(formData: FormData) {
  await requireAdmin();
  const parsed = takeDownSchema.safeParse({ carId: formData.get("carId"), reason: formData.get("reason") });
  if (!parsed.success) redirect(backTo("/admin/support", formData, "error=reason"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("cars")
    .update({ status: "rejected", rejection_reason: parsed.data.reason })
    .eq("id", parsed.data.carId)
    .in("status", ["approved", "pending_review"]);
  if (error) console.error("take down failed:", error.message);
  updateTag("cars");
  redirect(backTo("/admin/support", formData, error ? "error=1" : "done=removed"));
}

// ----------------------------------------------------------------------------
// Brands and models
// ----------------------------------------------------------------------------

const brandSchema = z.object({ name: z.string().trim().min(1).max(40), popular: z.boolean() });

export async function addBrand(formData: FormData) {
  await requireAdmin();
  const parsed = brandSchema.safeParse({ name: formData.get("name"), popular: formData.get("popular") === "on" });
  const slug = parsed.success ? slugify(parsed.data.name).slice(0, 40) : "";
  if (!parsed.success || !slug) redirect("/admin/catalog?error=name");
  const supabase = await createClient();
  const { error } = await supabase.from("brands").insert({ name: parsed.data.name, slug, is_popular: parsed.data.popular });
  if (error) console.error("add brand failed:", error.message);
  updateTag("catalog");
  redirect(error ? (error.code === "23505" ? "/admin/catalog?error=exists" : "/admin/catalog?error=1") : "/admin/catalog?done=brand");
}

const modelSchema = z.object({
  brandId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(1).max(60),
});

export async function addModel(formData: FormData) {
  await requireAdmin();
  const parsed = modelSchema.safeParse({
    brandId: formData.get("brandId"),
    categoryId: formData.get("categoryId") || undefined,
    name: formData.get("name"),
  });
  const slug = parsed.success ? slugify(parsed.data.name).slice(0, 60) : "";
  if (!parsed.success || !slug) redirect("/admin/catalog?error=name");
  const supabase = await createClient();
  const { error } = await supabase.from("models").insert({
    brand_id: parsed.data.brandId,
    category_id: parsed.data.categoryId ?? null,
    name: parsed.data.name,
    slug,
  });
  if (error) console.error("add model failed:", error.message);
  updateTag("catalog");
  redirect(
    error
      ? error.code === "23505" ? `/admin/catalog?brand=${parsed.data.brandId}&error=exists` : "/admin/catalog?error=1"
      : `/admin/catalog?brand=${parsed.data.brandId}&done=model`,
  );
}

const toggleSchema = z.object({
  kind: z.enum(["brand", "model"]),
  id: z.coerce.number().int().positive(),
  active: z.enum(["true", "false"]),
});

/** Brands and models are switched off, never deleted: old ads still point to them. */
export async function toggleCatalogItem(formData: FormData) {
  await requireAdmin();
  const parsed = toggleSchema.safeParse({ kind: formData.get("kind"), id: formData.get("id"), active: formData.get("active") });
  if (!parsed.success) redirect("/admin/catalog?error=1");
  const supabase = await createClient();
  const { error } = await supabase
    .from(parsed.data.kind === "brand" ? "brands" : "models")
    .update({ is_active: parsed.data.active === "true" })
    .eq("id", parsed.data.id);
  if (error) console.error("toggle catalog failed:", error.message);
  updateTag("catalog");
  const brand = String(formData.get("brand") ?? "");
  redirect(`/admin/catalog?${/^\d+$/.test(brand) ? `brand=${brand}&` : ""}${error ? "error=1" : "done=saved"}`);
}

// ----------------------------------------------------------------------------
// Contact package prices
// ----------------------------------------------------------------------------

const packageSchema = z.object({
  id: z.coerce.number().int().positive(),
  price: z.coerce.number().int().min(10).max(1_000_000),
  active: z.enum(["true", "false"]),
});

/** Changes a package price. New orders use it at once; paid orders keep their price. */
export async function updatePackage(formData: FormData) {
  await requireAdmin();
  const parsed = packageSchema.safeParse({
    id: formData.get("id"),
    price: formData.get("price"),
    active: formData.get("active") ?? "true",
  });
  if (!parsed.success) redirect("/admin/packages?error=price");
  const supabase = await createClient();
  const { error } = await supabase
    .from("communication_packages")
    .update({ price: parsed.data.price, is_active: parsed.data.active === "true" })
    .eq("id", parsed.data.id);
  if (error) console.error("update package failed:", error.message);
  updateTag("catalog");
  redirect(error ? "/admin/packages?error=1" : "/admin/packages?done=1");
}
