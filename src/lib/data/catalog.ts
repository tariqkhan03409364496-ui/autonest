import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

// Lookup data that rarely changes. Cached for hours and shared by all visitors.
// Admin changes (Admin -> Brands and models) refresh it with updateTag("catalog").

export type Brand = { id: number; name: string; slug: string; is_popular: boolean };
export type City = { id: number; name: string; province: string; is_major: boolean };
export type Category = { id: number; name: string; slug: string };

export async function getBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const { data, error } = await createPublicClient()
    .from("brands")
    .select("id, name, slug, is_popular")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getBrands failed: ${error.message}`);
  }
  return data;
}

export async function getCities(): Promise<City[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const { data, error } = await createPublicClient()
    .from("cities")
    .select("id, name, province, is_major")
    .order("sort_order")
    .order("name");
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getCities failed: ${error.message}`);
  }
  return data;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const { data, error } = await createPublicClient()
    .from("categories")
    .select("id, name, slug")
    .order("sort_order");
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getCategories failed: ${error.message}`);
  }
  return data;
}

export type Model = { id: number; brand_id: number; category_id: number | null; name: string; slug: string };

export async function getModels(): Promise<Model[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const { data, error } = await createPublicClient()
    .from("models")
    .select("id, brand_id, category_id, name, slug")
    .eq("is_active", true)
    .order("name");
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getModels failed: ${error.message}`);
  }
  return data;
}
