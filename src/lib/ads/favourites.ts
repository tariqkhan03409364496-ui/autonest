"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type FavouriteResult = { status: "saved" | "removed" | "login" | "error" };

/** Save or un-save a car for the logged-in user. */
export async function setFavourite(carId: string, save: boolean): Promise<FavouriteResult> {
  const id = z.uuid().safeParse(carId);
  if (!id.success) return { status: "error" };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { status: "login" };

  if (save) {
    const { error } = await supabase.from("favourites").upsert({ user_id: userId, car_id: id.data }, { ignoreDuplicates: true });
    if (error) {
      console.error("save favourite failed:", error.message);
      return { status: "error" };
    }
    return { status: "saved" };
  }

  const { error } = await supabase.from("favourites").delete().eq("user_id", userId).eq("car_id", id.data);
  if (error) {
    console.error("remove favourite failed:", error.message);
    return { status: "error" };
  }
  return { status: "removed" };
}
