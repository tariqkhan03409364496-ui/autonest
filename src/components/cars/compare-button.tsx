"use client";

import { CompareIcon } from "@/components/ui/icons";
import { MAX_COMPARE, useCompareList } from "./compare-store";

export function CompareButton({ carId, variant = "small" }: { carId: string; variant?: "small" | "full" }) {
  const { has, toggle, ids } = useCompareList();
  const added = has(carId);
  const full = !added && ids.length >= MAX_COMPARE;
  const label = added ? "Remove from compare" : full ? `You can compare up to ${MAX_COMPARE} cars` : "Add to compare";

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => toggle(carId)}
        disabled={full}
        aria-pressed={added}
        title={label}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-ink hover:border-navy-800 disabled:opacity-50 aria-pressed:border-accent-500 aria-pressed:text-accent-600"
      >
        <CompareIcon width={20} height={20} />
        {added ? "In compare" : "Compare"}
      </button>
    );
  }

  return (
    <label
      title={label}
      className="relative z-10 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted hover:text-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
    >
      <input
        type="checkbox"
        checked={added}
        disabled={full}
        onChange={() => toggle(carId)}
        className="size-4 accent-accent-500"
      />
      Compare
    </label>
  );
}
