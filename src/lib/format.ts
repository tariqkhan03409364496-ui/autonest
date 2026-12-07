// Formatting helpers for Pakistani prices, distances and labels.

const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");

/** 5_000_000 -> "PKR 50 lacs", 12_500_000 -> "PKR 1.25 crore", 450_000 -> "PKR 4.5 lacs" */
export function formatPrice(pkr: number): string {
  if (pkr >= 10_000_000) return `PKR ${trim(pkr / 10_000_000)} crore`;
  if (pkr >= 100_000) return `PKR ${trim(pkr / 100_000)} lacs`;
  return `PKR ${pkr.toLocaleString("en-PK")}`;
}

/** Full amount with commas: 1_500_000 -> "PKR 1,500,000" */
export function formatPriceExact(pkr: number): string {
  return `PKR ${pkr.toLocaleString("en-PK")}`;
}

export function formatMileage(km: number): string {
  return `${km.toLocaleString("en-PK")} km`;
}

export const fuelLabels: Record<string, string> = {
  petrol: "Petrol",
  diesel: "Diesel",
  hybrid: "Hybrid",
  electric: "Electric",
  cng: "CNG",
  lpg: "LPG",
};

export const transmissionLabels: Record<string, string> = {
  manual: "Manual",
  automatic: "Automatic",
};

/** Public URL of a file in a public Supabase Storage bucket. */
export function storageUrl(bucket: string, path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${bucket}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

/** URL-friendly text: "Toyota Corolla 2021" -> "toyota-corolla-2021" */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Link to an advertisement: /cars/toyota-corolla-2021--<id> */
export function carHref(car: { id: string; title: string }): string {
  return `/cars/${slugify(car.title)}--${car.id}`;
}
