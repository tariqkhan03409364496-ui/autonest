import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { SUMMARY_COLUMNS, toSummary, type CarSummary, type Row } from "./cars";
import { getBrands, getCategories, getModels } from "./catalog";

export const PAGE_SIZE = 24;

import { sortOptions, type SortValue } from "./search-options";
import type { CarFilters } from "./search-types";
export type { CarFilters };
export { sortOptions, type SortValue };

const fuels = ["petrol", "diesel", "hybrid", "electric", "cng", "lpg"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const int = (v: string | undefined, min: number, max: number) => {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};

/** Reads and cleans the address-bar filters. Anything invalid is ignored. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): CarFilters {
  const budget = one(sp.budget)?.split("-");
  const slug = (v?: string) => (v && /^[a-z0-9-]{1,60}$/.test(v) ? v : undefined);
  const sort = one(sp.sort);
  const condition = one(sp.condition);
  const fuel = one(sp.fuel);
  const transmission = one(sp.transmission);
  return {
    q: one(sp.q)?.slice(0, 80),
    brand: slug(one(sp.brand)),
    model: slug(one(sp.model)),
    category: slug(one(sp.category)),
    city: int(one(sp.city), 1, 32767),
    priceMin: int(one(sp.price_min) ?? budget?.[0], 0, 2_000_000_000),
    priceMax: int(one(sp.price_max) ?? budget?.[1], 0, 2_000_000_000),
    yearMin: int(one(sp.year_min), 1950, 2100),
    yearMax: int(one(sp.year_max), 1950, 2100),
    condition: condition === "new" || condition === "used" ? condition : undefined,
    fuel: fuel && fuels.includes(fuel) ? fuel : undefined,
    transmission: transmission === "manual" || transmission === "automatic" ? transmission : undefined,
    sort: sortOptions.some((o) => o.value === sort) ? (sort as SortValue) : "newest",
    page: int(one(sp.page), 1, 1000) ?? 1,
  };
}

export type SearchResult = { cars: CarSummary[]; total: number; page: number; pages: number };

/** Approved ads matching the filters. Cached per filter combination for a few minutes. */
export async function searchCars(f: CarFilters): Promise<SearchResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars");

  const [brands, models, categories] = await Promise.all([getBrands(), getModels(), getCategories()]);
  const brand = f.brand ? brands.find((b) => b.slug === f.brand) : undefined;
  const model = brand && f.model ? models.find((m) => m.brand_id === brand.id && m.slug === f.model) : undefined;
  const category = f.category ? categories.find((c) => c.slug === f.category) : undefined;

  // A filter that names something unknown (e.g. a deleted brand) matches nothing.
  if ((f.brand && !brand) || (f.model && brand && !model) || (f.category && !category)) {
    return { cars: [], total: 0, page: 1, pages: 0 };
  }

  let q = createPublicClient()
    .from("cars")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("status", "approved");

  if (brand) q = q.eq("brand_id", brand.id);
  if (model) q = q.eq("model_id", model.id);
  if (category) q = q.eq("category_id", category.id);
  if (f.city) q = q.eq("city_id", f.city);
  if (f.priceMin) q = q.gte("price", f.priceMin);
  if (f.priceMax) q = q.lte("price", f.priceMax);
  if (f.yearMin) q = q.gte("year", f.yearMin);
  if (f.yearMax) q = q.lte("year", f.yearMax);
  if (f.condition) q = q.eq("condition", f.condition);
  if (f.fuel) q = q.eq("fuel_type", f.fuel);
  if (f.transmission) q = q.eq("transmission", f.transmission);
  if (f.q) q = q.textSearch("search", f.q, { type: "websearch", config: "simple" });

  switch (f.sort) {
    case "price-asc":
      q = q.order("price", { ascending: true });
      break;
    case "price-desc":
      q = q.order("price", { ascending: false });
      break;
    case "year-desc":
      q = q.order("year", { ascending: false });
      break;
    case "mileage-asc":
      q = q.order("mileage_km", { ascending: true });
      break;
  }
  q = q.order("published_at", { ascending: false }).order("id");

  const from = (f.page - 1) * PAGE_SIZE;
  const { data, error, count } = await q.range(from, from + PAGE_SIZE - 1).returns<Row[]>();
  if (error) {
    // Asking for a page past the end is not an outage.
    if (error.code === "PGRST103") return { cars: [], total: 0, page: f.page, pages: 0 };
    throw new Error(`searchCars failed: ${error.message}`);
  }
  const total = count ?? 0;
  return { cars: data.map(toSummary), total, page: f.page, pages: Math.ceil(total / PAGE_SIZE) };
}

/* ------------------------------------------------------------- Details */

export type CarDetails = {
  id: string;
  sellerId: string;
  title: string;
  year: number;
  price: number;
  mileageKm: number;
  fuelType: string;
  transmission: string;
  condition: "new" | "used";
  engineCc: number | null;
  color: string | null;
  assembly: "local" | "imported";
  registeredCity: string | null;
  description: string;
  features: string[];
  isFeatured: boolean;
  publishedAt: string | null;
  viewsCount: number;
  brand: { name: string; slug: string } | null;
  model: { name: string; slug: string } | null;
  category: { name: string; slug: string } | null;
  city: { id: number; name: string } | null;
  photos: string[];
  seller: { fullName: string; isVerified: boolean; memberSince: string } | null;
};

type DetailsRow = {
  id: string;
  seller_id: string;
  title: string;
  year: number;
  price: number;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  condition: "new" | "used";
  engine_cc: number | null;
  color: string | null;
  assembly: "local" | "imported";
  registered_city: string | null;
  description: string;
  features: string[];
  is_featured: boolean;
  published_at: string | null;
  views_count: number;
  brand: { name: string; slug: string } | null;
  model: { name: string; slug: string } | null;
  category: { name: string; slug: string } | null;
  city: { id: number; name: string } | null;
  images: { storage_path: string; position: number }[];
  seller: { full_name: string; is_verified_seller: boolean; created_at: string } | null;
};

export async function getCarDetails(id: string): Promise<CarDetails | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars", `car-${id}`);

  const { data, error } = await createPublicClient()
    .from("cars")
    .select(
      `id, seller_id, title, year, price, mileage_km, fuel_type, transmission, condition, engine_cc, color, assembly,
       registered_city, description, features, is_featured, published_at, views_count,
       brand:brands(name, slug), model:models(name, slug), category:categories(name, slug), city:cities(id, name),
       images:car_images(storage_path, position),
       seller:public_profiles!cars_seller_id_fkey(full_name, is_verified_seller, created_at)`,
    )
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle<DetailsRow>();
  if (error) throw new Error(`getCarDetails failed: ${error.message}`);
  if (!data) return null;

  return {
    id: data.id,
    sellerId: data.seller_id,
    title: data.title,
    year: data.year,
    price: data.price,
    mileageKm: data.mileage_km,
    fuelType: data.fuel_type,
    transmission: data.transmission,
    condition: data.condition,
    engineCc: data.engine_cc,
    color: data.color,
    assembly: data.assembly,
    registeredCity: data.registered_city,
    description: data.description,
    features: data.features,
    isFeatured: data.is_featured,
    publishedAt: data.published_at,
    viewsCount: data.views_count,
    brand: data.brand,
    model: data.model,
    category: data.category,
    city: data.city,
    photos: [...data.images].sort((a, b) => a.position - b.position).map((i) => i.storage_path),
    seller: data.seller
      ? { fullName: data.seller.full_name, isVerified: data.seller.is_verified_seller, memberSince: data.seller.created_at }
      : null,
  };
}

/** Up to 4 other live ads of the same model (or brand). */
export async function getSimilarCars(car: CarDetails): Promise<CarSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars");

  if (!car.brand) return [];
  const result = await searchCars({
    brand: car.brand.slug,
    model: car.model?.slug,
    sort: "newest",
    page: 1,
  });
  return result.cars.filter((c) => c.id !== car.id).slice(0, 4);
}

/** Public summaries for a list of ids (compare page, saved cars). */
export async function getCarsByIds(ids: string[]): Promise<CarSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars");

  if (ids.length === 0) return [];
  const { data, error } = await createPublicClient()
    .from("cars")
    .select(SUMMARY_COLUMNS)
    .in("id", ids)
    .eq("status", "approved")
    .returns<Row[]>();
  if (error) throw new Error(`getCarsByIds failed: ${error.message}`);
  const byId = new Map(data.map((r) => [r.id, toSummary(r)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
