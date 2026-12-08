"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/** Counts one view per ad per browser session. The seller's own visits are not counted. */
export function ViewTracker({ carId }: { carId: string }) {
  useEffect(() => {
    const key = `viewed:${carId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    void createClient().rpc("record_car_view", { p_car_id: carId });
  }, [carId]);
  return null;
}
