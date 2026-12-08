import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { storageUrl } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";

// Public advertisement lists. Only approved ads are visible to visitors (RLS).

export type CarSummary = {
  id: string;
  title: string;
  year: number;
  price: number;
  mileageKm: number;
  fuelType: string;
  transmission: string;
  condition: "new" | "used";
  isFeatured: boolean;
  publishedAt: string | null;
  brand: string;
  model: string;
  city: string;
  imageUrl: string | null;
  photoCount: number;
  sellerVerified: boolean;
};

export const SUMMARY_COLUMNS = `
  id, title, year, price, mileage_km, fuel_type, transmission, condition,
  is_featured, featured_until, published_at,
  brand:brands(name), model:models(name), city:cities(name),
  images:car_images(storage_path, position),
  seller:public_profiles!cars_seller_id_fkey(is_verified_seller)
`;

export type Row = {
  id: string;
  title: string;
  year: number;
  price: number;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  condition: "new" | "used";
  is_featured: boolean;
  featured_until: string | null;
  published_at: string | null;
  brand: { name: string } | null;
  model: { name: string } | null;
  city: { name: string } | null;
  images: { storage_path: string; position: number }[];
  seller: { is_verified_seller: boolean } | null;
};

export function toSummary(row: Row): CarSummary {
  const cover = [...row.images].sort((a, b) => a.position - b.position)[0];
  return {
    id: row.id,
    title: row.title,
    year: row.year,
    price: row.price,
    mileageKm: row.mileage_km,
    fuelType: row.fuel_type,
    transmission: row.transmission,
    condition: row.condition,
    isFeatured: row.is_featured,
    publishedAt: row.published_at,
    brand: row.brand?.name ?? "",
    model: row.model?.name ?? "",
    city: row.city?.name ?? "",
    imageUrl: cover ? storageUrl("car-images", cover.storage_path) : null,
    photoCount: row.images.length,
    sellerVerified: row.seller?.is_verified_seller ?? false,
  };
}

export async function getFeaturedCars(limit = 8): Promise<CarSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars");

  const { data, error } = await createPublicClient()
    .from("cars")
    .select(SUMMARY_COLUMNS)
    .eq("status", "approved")
    .eq("is_featured", true)
    .or(`featured_until.is.null,featured_until.gt.${new Date().toISOString()}`)
    .order("published_at", { ascending: false })
    .limit(limit)
    .returns<Row[]>();
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getFeaturedCars failed: ${error.message}`);
  }
  return data.map(toSummary);
}

export async function getLatestCars(limit = 8): Promise<CarSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cars");

  const { data, error } = await createPublicClient()
    .from("cars")
    .select(SUMMARY_COLUMNS)
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .limit(limit)
    .returns<Row[]>();
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getLatestCars failed: ${error.message}`);
  }
  return data.map(toSummary);
}
