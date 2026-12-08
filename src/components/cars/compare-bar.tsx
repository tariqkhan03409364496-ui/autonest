"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { CompareIcon } from "@/components/ui/icons";
import { MAX_COMPARE, useCompareList } from "./compare-store";

/** Floating bar shown while cars are chosen for comparison. */
export function CompareBar() {
  const { ids, clear } = useCompareList();
  const pathname = usePathname();
  if (ids.length === 0 || pathname === "/compare") return null;

  return (
    <>
      {/* Empty space so the bar never hides the bottom of the page. */}
      <div aria-hidden className="h-24 bg-navy-950" />
      <div
        className="fixed inset-x-0 bottom-4 z-30 px-4"
        role="region"
        aria-label="Compare cars"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl bg-navy-900 px-4 py-3 text-white shadow-2xl ring-1 ring-white/10">
          <p className="flex items-center gap-2 text-sm">
            <CompareIcon width={20} height={20} className="text-accent-400" />
            {ids.length} of {MAX_COMPARE} cars selected
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clear}
              className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
            >
              Clear
            </button>
            <Link
              href={`/compare?ids=${ids.join(",")}`}
              aria-disabled={ids.length < 2}
              className={buttonClasses({
                size: "sm",
                className:
                  ids.length < 2 ? "pointer-events-none opacity-60" : "",
              })}
            >
              {ids.length < 2 ? "Add 1 more" : "Compare now"}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
