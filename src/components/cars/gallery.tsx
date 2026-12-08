"use client";

import Image from "next/image";
import { useState } from "react";
import { CarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

/** Photo viewer: big photo with arrows, and thumbnails below. */
export function Gallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const count = photos.length;

  if (count === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
        <CarIcon width={80} height={80} />
      </div>
    );
  }

  const go = (d: number) => setIndex((i) => (i + d + count) % count);
  const arrow =
    "absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg hover:bg-white";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Photos"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-navy-950">
        <Image
          key={photos[index]}
          src={photos[index]}
          alt={`${alt}, photo ${index + 1} of ${count}`}
          fill
          priority={index === 0}
          sizes="(min-width: 1024px) 760px, 100vw"
          className="object-contain"
        />
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className={`${arrow} left-3`} aria-label="Previous photo">
              <ChevronLeftIcon width={22} height={22} />
            </button>
            <button type="button" onClick={() => go(1)} className={`${arrow} right-3`} aria-label="Next photo">
              <ChevronRightIcon width={22} height={22} />
            </button>
          </>
        )}
        <span className="absolute bottom-3 right-3 rounded-md bg-navy-950/70 px-2 py-1 text-xs font-medium text-white" aria-live="polite">
          {index + 1} / {count}
        </span>
      </div>

      {count > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className="relative block h-16 w-24 overflow-hidden rounded-lg opacity-70 ring-2 ring-transparent transition hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-accent-500"
              >
                <Image src={src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
