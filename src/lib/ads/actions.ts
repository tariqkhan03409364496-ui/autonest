"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { allow } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { adSchema, isOwnPhotoPath, type AdField, type AdFormState } from "./schema";

const generic = "Sorry, your ad could not be saved. Please try again in a few minutes.";

/* ------------------------------------------------------------ Post an ad */

function parseAd(formData: FormData) {
  const parsed = adSchema.safeParse({
    carId: formData.get("carId"),
    brandId: formData.get("brandId"),
    modelId: formData.get("modelId"),
    categoryId: formData.get("categoryId") || null,
    year: formData.get("year"),
    condition: formData.get("condition"),
    fuelType: formData.get("fuelType"),
    transmission: formData.get("transmission"),
    assembly: formData.get("assembly"),
    mileageKm: formData.get("mileageKm"),
    engineCc: formData.get("engineCc") ?? "",
    color: formData.get("color") ?? "",
    registeredCity: formData.get("registeredCity") ?? "",
    cityId: formData.get("cityId"),
    price: String(formData.get("price") ?? "").replace(/[,\s]/g, ""),
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    features: formData.getAll("features"),
    photos: formData.getAll("photos"),
    phone: formData.get("phone") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<AdField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as AdField;
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false as const, state: { status: "error" as const, message: "Please check the highlighted fields.", fieldErrors } };
  }
  return { ok: true as const, data: parsed.data };
}




export async function createAd(_prev: AdFormState, formData: FormData): Promise<AdFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Your session has ended. Please log in again." };
  if (user.isBanned) return { status: "error", message: "This account is suspended and cannot post ads." };
  if (user.role === "buyer") return { status: "error", message: "Please switch to a seller account first." };
  // 10 new ads per seller per day stops spam posting.
  if (!(await allow("create-ad", 10, 86400, { id: user.id }))) {
    return { status: "error", message: "You have posted many ads today. Please try again tomorrow or contact support." };
  }

  const parsed = parseAd(formData);
  if (!parsed.ok) return parsed.state;
  const v = parsed.data;
  if (!v.photos.every((p) => isOwnPhotoPath(p, user.id, v.carId))) {
    return { status: "error", message: "Some photos could not be checked. Please remove them and upload again." };
  }

  const supabase = await createClient();

  // 1. Seller phone number (kept private until a buyer unlocks it).
  const { error: contactError } = await supabase
    .from("seller_contacts")
    .upsert({ seller_id: user.id, phone: v.phone, whatsapp: v.whatsapp });
  if (contactError) {
    console.error("seller contact save failed:", contactError.message);
    return { status: "error", message: generic };
  }

  // 2. The ad itself. The database always sets it to "waiting for review".
  const { error: carError } = await supabase.from("cars").insert({
    id: v.carId,
    seller_id: user.id,
    brand_id: v.brandId,
    model_id: v.modelId,
    category_id: v.categoryId,
    city_id: v.cityId,
    title: v.title,
    condition: v.condition,
    year: v.year,
    price: v.price,
    mileage_km: v.condition === "new" ? 0 : v.mileageKm,
    fuel_type: v.fuelType,
    transmission: v.transmission,
    engine_cc: v.engineCc,
    color: v.color,
    assembly: v.assembly,
    registered_city: v.registeredCity,
    description: v.description,
    features: [...new Set(v.features)],
    status: "pending_review",
  });

  if (carError) {
    // Already saved (for example the button was pressed twice).
    if (carError.code === "23505") redirect("/dashboard/listings?posted=1");
    if (carError.code === "23503") {
      return { status: "error", message: "Please check the brand, model and city.", fieldErrors: { modelId: "Please choose the model again." } };
    }
    console.error("car insert failed:", carError.code, carError.message);
    return { status: "error", message: generic };
  }

  // 3. Photos, in the order the seller chose. The first one is the cover.
  const { error: photoError } = await supabase
    .from("car_images")
    .insert(v.photos.map((storage_path, position) => ({ car_id: v.carId, storage_path, position })));
  if (photoError) {
    console.error("photo rows insert failed:", photoError.message);
    await supabase.from("cars").delete().eq("id", v.carId);
    return { status: "error", message: generic };
  }

  redirect("/dashboard/listings?posted=1");
}

/* ------------------------------------------------- Seller: sold / delete */

const idSchema = z.uuid();

export async function markAdSold(formData: FormData) {
  const id = idSchema.safeParse(formData.get("carId"));
  if (!id.success) redirect("/dashboard/listings");
  const supabase = await createClient();
  // RLS limits this to the seller's own ads; the database only allows live ads to become "sold".
  const { error } = await supabase.from("cars").update({ status: "sold" }).eq("id", id.data);
  if (error) console.error("mark sold failed:", error.message);
  updateTag("cars");
  redirect(error ? "/dashboard/listings?error=sold" : "/dashboard/listings?sold=1");
}

export async function deleteAd(formData: FormData) {
  const id = idSchema.safeParse(formData.get("carId"));
  if (!id.success) redirect("/dashboard/listings");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/listings");

  const supabase = await createClient();
  const { data: images } = await supabase.from("car_images").select("storage_path").eq("car_id", id.data);
  const { error, count } = await supabase
    .from("cars")
    .delete({ count: "exact" })
    .eq("id", id.data)
    .eq("seller_id", user.id);
  if (error || !count) {
    if (error) console.error("delete ad failed:", error.message);
    redirect("/dashboard/listings?error=delete");
  }

  // Remove the photo files too (the seller may delete files in their own folder).
  const paths = (images ?? []).map((i) => i.storage_path).filter((p) => p.startsWith(`${user.id}/`));
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from("car-images").remove(paths);
    if (storageError) console.error("photo delete failed:", storageError.message);
  }

  updateTag("cars");
  redirect("/dashboard/listings?deleted=1");
}

/* ------------------------------------------------------------ Edit an ad */

export async function updateAd(_prev: AdFormState, formData: FormData): Promise<AdFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Your session has ended. Please log in again." };
  if (user.isBanned) return { status: "error", message: "This account is suspended and cannot edit ads." };

  const parsed = parseAd(formData);
  if (!parsed.ok) return parsed.state;
  const v = parsed.data;
  if (!v.photos.every((p) => isOwnPhotoPath(p, user.id, v.carId))) {
    return { status: "error", message: "Some photos could not be checked. Please remove them and upload again." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("cars")
    .select("id, status, seller_id, images:car_images(id, storage_path)")
    .eq("id", v.carId)
    .eq("seller_id", user.id)
    .maybeSingle<{ id: string; status: string; seller_id: string; images: { id: string; storage_path: string }[] }>();
  if (!existing) return { status: "error", message: "This ad was not found." };
  if (existing.status === "sold") return { status: "error", message: "Sold ads cannot be edited." };

  const { error: contactError } = await supabase
    .from("seller_contacts")
    .upsert({ seller_id: user.id, phone: v.phone, whatsapp: v.whatsapp });
  if (contactError) {
    console.error("seller contact save failed:", contactError.message);
    return { status: "error", message: generic };
  }

  // The database sends the ad back for review if anything other than the price changed.
  const { error: carError } = await supabase
    .from("cars")
    .update({
      brand_id: v.brandId,
      model_id: v.modelId,
      category_id: v.categoryId,
      city_id: v.cityId,
      title: v.title,
      condition: v.condition,
      year: v.year,
      price: v.price,
      mileage_km: v.condition === "new" ? 0 : v.mileageKm,
      fuel_type: v.fuelType,
      transmission: v.transmission,
      engine_cc: v.engineCc,
      color: v.color,
      assembly: v.assembly,
      registered_city: v.registeredCity,
      description: v.description,
      features: [...new Set(v.features)],
      // A rejected or expired ad goes back into the review queue after editing.
      ...(existing.status === "rejected" || existing.status === "expired" || existing.status === "draft"
        ? { status: "pending_review" }
        : {}),
    })
    .eq("id", v.carId);
  if (carError) {
    if (carError.code === "23503") {
      return { status: "error", message: "Please check the brand, model and city.", fieldErrors: { modelId: "Please choose the model again." } };
    }
    console.error("car update failed:", carError.code, carError.message);
    return { status: "error", message: generic };
  }

  // Photos: remove the ones taken out, add new ones, then save the order.
  const keep = new Set(v.photos);
  const removed = existing.images.filter((i) => !keep.has(i.storage_path));
  const known = new Set(existing.images.map((i) => i.storage_path));
  const added = v.photos.filter((p) => !known.has(p));

  if (removed.length) {
    const { error } = await supabase.from("car_images").delete().in("id", removed.map((r) => r.id));
    if (error) console.error("photo delete failed:", error.message);
    else await supabase.storage.from("car-images").remove(removed.map((r) => r.storage_path));
  }
  if (added.length) {
    const { error } = await supabase
      .from("car_images")
      .insert(added.map((storage_path) => ({ car_id: v.carId, storage_path, position: v.photos.indexOf(storage_path) })));
    if (error) {
      console.error("photo insert failed:", error.message);
      return { status: "error", message: "Your changes were saved, but some new photos could not be added. Please try again." };
    }
  }
  await Promise.all(
    v.photos
      .filter((p) => known.has(p))
      .map((p) => supabase.from("car_images").update({ position: v.photos.indexOf(p) }).eq("car_id", v.carId).eq("storage_path", p)),
  );

  updateTag("cars");
  redirect("/dashboard/listings?updated=1");
}
