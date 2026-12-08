import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  BadgeCheckIcon,
  CalendarIcon,
  CameraIcon,
  CarIcon,
  FuelIcon,
  GaugeIcon,
  GearIcon,
  MapPinIcon,
} from "@/components/ui/icons";
import type { CarSummary } from "@/lib/data/cars";
import { CompareButton } from "./compare-button";
import { FavouriteButton } from "./favourite-button";
import { carHref, formatMileage, formatPrice, fuelLabels, transmissionLabels } from "@/lib/format";

/** Advertisement card. Every card has the same photo shape and text layout. */
export function CarCard({
  car,
  priority = false,
  actions,
}: {
  car: CarSummary;
  priority?: boolean;
  /** Show Save and Compare buttons. `saved` is whether the visitor has saved this car. */
  actions?: { saved: boolean };
}) {
  const specs = [
    { icon: CalendarIcon, label: "Year", value: String(car.year) },
    { icon: GaugeIcon, label: "Mileage", value: formatMileage(car.mileageKm) },
    { icon: FuelIcon, label: "Fuel", value: fuelLabels[car.fuelType] ?? car.fuelType },
    { icon: GearIcon, label: "Transmission", value: transmissionLabels[car.transmission] ?? car.transmission },
  ];

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {car.imageUrl ? (
          <Image
            src={car.imageUrl}
            alt={`${car.year} ${car.brand} ${car.model}`}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300">
            <CarIcon width={56} height={56} />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          {car.isFeatured && <Badge tone="accent">Featured</Badge>}
          {car.condition === "new" && <Badge tone="navy">New</Badge>}
        </div>
        {actions && (
          <div className="absolute right-3 top-3">
            <FavouriteButton carId={car.id} saved={actions.saved} />
          </div>
        )}
        {car.photoCount > 0 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-navy-950/70 px-2 py-1 text-xs font-medium text-white">
            <CameraIcon width={14} height={14} />
            {car.photoCount}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-semibold text-ink">
          <Link href={carHref(car)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {car.title}
          </Link>
        </h3>
        <p className="mt-1 text-lg font-bold text-accent-600">{formatPrice(car.price)}</p>

        <dl className="mb-3 mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-muted">
          {specs.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex min-w-0 items-center gap-1.5">
              <dt className="sr-only">{label}</dt>
              <Icon width={16} height={16} className="shrink-0 text-slate-400" />
              <dd className="truncate">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
          <span className="flex min-w-0 items-center gap-1.5 text-muted">
            <MapPinIcon width={16} height={16} className="shrink-0 text-slate-400" />
            <span className="truncate">{car.city}</span>
          </span>
          {car.sellerVerified && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
              <BadgeCheckIcon width={16} height={16} />
              Verified
            </span>
          )}
        </div>
        {actions && (
          <div className="mt-3 flex border-t border-slate-100 pt-3">
            <CompareButton carId={car.id} />
          </div>
        )}
      </div>
    </article>
  );
}

export function CarGrid({
  cars,
  savedIds,
  narrow = false,
}: {
  cars: CarSummary[];
  savedIds?: Set<string>;
  /** Use at most 3 columns (when a side panel takes some of the width). */
  narrow?: boolean;
}) {
  return (
    <ul className={`grid gap-5 sm:grid-cols-2 ${narrow ? "xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4"}`}>
      {cars.map((car, i) => (
        <li key={car.id}>
          <CarCard car={car} priority={i < 2} actions={savedIds ? { saved: savedIds.has(car.id) } : undefined} />
        </li>
      ))}
    </ul>
  );
}

export function CarGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading cars">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="aspect-[4/3] animate-pulse bg-slate-200" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-10 animate-pulse rounded bg-slate-100" />
          </div>
        </li>
      ))}
    </ul>
  );
}
