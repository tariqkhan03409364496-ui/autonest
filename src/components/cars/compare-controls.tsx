"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { useCompareList } from "./compare-store";

/** Opens the compare page with the cars saved in this browser when no list is in the address. */
export function CompareSync({ hasIds }: { hasIds: boolean }) {
  const { ids } = useCompareList();
  const router = useRouter();
  useEffect(() => {
    if (!hasIds && ids.length > 0) router.replace(`/compare?ids=${ids.join(",")}`);
  }, [hasIds, ids, router]);
  return null;
}

export function RemoveFromCompare({ carId, allIds }: { carId: string; allIds: string[] }) {
  const { remove } = useCompareList();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        remove(carId);
        const rest = allIds.filter((x) => x !== carId);
        router.replace(rest.length ? `/compare?ids=${rest.join(",")}` : "/compare");
      }}
      className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-red-600"
    >
      <CloseIcon width={14} height={14} /> Remove
    </button>
  );
}
