import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type PlatformReview = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorName: string;
};

/** Approved reviews of AutoNest itself, newest first. */
export async function getPlatformReviews(limit = 6): Promise<PlatformReview[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");

  const { data, error } = await createPublicClient()
    .from("reviews")
    .select("id, rating, comment, created_at, author:public_profiles!reviews_author_id_fkey(full_name)")
    .eq("is_approved", true)
    .is("seller_id", null)
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<
      { id: string; rating: number; comment: string; created_at: string; author: { full_name: string } | null }[]
    >();
  if (error) {
    // Throw instead of returning [] so an outage is never cached.
    throw new Error(`getPlatformReviews failed: ${error.message}`);
  }
  return data.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.created_at,
    authorName: r.author?.full_name || "AutoNest customer",
  }));
}
