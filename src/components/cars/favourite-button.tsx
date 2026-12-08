"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { HeartIcon } from "@/components/ui/icons";
import { setFavourite } from "@/lib/ads/favourites";

/** Heart button. Logged-out visitors are sent to log in first. */
export function FavouriteButton({
  carId,
  saved,
  variant = "overlay",
}: {
  carId: string;
  saved: boolean;
  variant?: "overlay" | "full";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, startTransition] = useTransition();

  function toggle() {
    const next = !optimistic;
    startTransition(async () => {
      setOptimistic(next);
      const res = await setFavourite(carId, next);
      if (res.status === "login") {
        router.push(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
        return;
      }
      router.refresh();
    });
  }

  const label = optimistic ? "Remove from saved cars" : "Save this car";
  const heart = <HeartIcon width={20} height={20} fill={optimistic ? "currentColor" : "none"} />;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={optimistic}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-ink hover:border-navy-800 aria-pressed:border-accent-500 aria-pressed:text-accent-600"
      >
        {heart}
        {optimistic ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={optimistic}
      aria-label={label}
      title={label}
      className="relative z-10 flex size-9 items-center justify-center rounded-full bg-white/95 text-ink shadow transition-colors hover:text-red-500 aria-pressed:text-red-500"
    >
      {heart}
    </button>
  );
}
