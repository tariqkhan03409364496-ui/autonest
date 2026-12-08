import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { carHref } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** A list of every public page, so Google can find all live ads. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("cars");

  const pages = ["", "/cars", "/sell", "/packages", "/about", "/contact", "/privacy", "/terms", "/refund-policy"];
  const { data } = await createPublicClient()
    .from("cars")
    .select("id, title, updated_at")
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .limit(5000);

  return [
    ...pages.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.7 })),
    ...(data ?? []).map((c) => ({
      url: `${siteUrl}${carHref(c)}`,
      lastModified: c.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
