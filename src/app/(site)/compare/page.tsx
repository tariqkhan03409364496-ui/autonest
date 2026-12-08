import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CompareSync, RemoveFromCompare } from "@/components/cars/compare-controls";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { CarIcon, CompareIcon } from "@/components/ui/icons";
import { getCarDetails, type CarDetails } from "@/lib/data/search";
import { carHref, formatMileage, formatPrice, fuelLabels, storageUrl, transmissionLabels } from "@/lib/format";

export const metadata: Metadata = { title: "Compare cars", robots: { index: false } };

const rows: [string, (c: CarDetails) => string][] = [
  ["Price", (c) => formatPrice(c.price)],
  ["Year", (c) => String(c.year)],
  ["Condition", (c) => (c.condition === "new" ? "New" : "Used")],
  ["Mileage", (c) => formatMileage(c.mileageKm)],
  ["Fuel", (c) => fuelLabels[c.fuelType] ?? c.fuelType],
  ["Transmission", (c) => transmissionLabels[c.transmission] ?? c.transmission],
  ["Engine", (c) => (c.engineCc ? `${c.engineCc} cc` : "—")],
  ["Body type", (c) => c.category?.name ?? "—"],
  ["Assembly", (c) => (c.assembly === "local" ? "Local" : "Imported")],
  ["Colour", (c) => c.color ?? "—"],
  ["Registered in", (c) => c.registeredCity ?? "—"],
  ["City", (c) => c.city?.name ?? "—"],
  ["Seller", (c) => (c.seller?.isVerified ? "Verified seller" : "Seller")],
  ["Features", (c) => (c.features.length ? c.features.join(", ") : "—")],
];

async function CompareContent({ searchParams }: { searchParams: PageProps<"/compare">["searchParams"] }) {
  const raw = (await searchParams).ids;
  const ids = [...new Set((Array.isArray(raw) ? raw[0] : raw ?? "").split(","))]
    .filter((x) => /^[0-9a-f-]{36}$/.test(x))
    .slice(0, 3);
  const cars = (await Promise.all(ids.map((id) => getCarDetails(id)))).filter((c): c is CarDetails => c !== null);

  if (cars.length === 0) {
    return (
      <>
        <CompareSync hasIds={ids.length > 0} />
        <EmptyState
          icon={<CompareIcon width={24} height={24} />}
          title="No cars to compare yet"
          description="Tick “Compare” on up to 3 cars while browsing, then come back here."
          action={<ButtonLink href="/cars">Browse cars</ButtonLink>}
        />
      </>
    );
  }

  const shownIds = cars.map((c) => c.id);
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
      <table className="w-full min-w-[40rem] table-fixed text-sm">
        <caption className="sr-only">Comparison of {cars.length} cars</caption>
        <thead>
          <tr>
            <th scope="col" className="w-36 p-4 text-left align-bottom text-xs font-semibold uppercase tracking-wide text-muted">
              Car
            </th>
            {cars.map((c) => (
              <th key={c.id} scope="col" className="p-4 text-left align-top font-normal">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                  {c.photos[0] ? (
                    <Image src={storageUrl("car-images", c.photos[0])} alt="" fill sizes="280px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <CarIcon width={40} height={40} />
                    </div>
                  )}
                </div>
                <Link href={carHref(c)} className="mt-3 block font-semibold text-ink hover:underline">
                  {c.title}
                </Link>
                <div className="mt-2">
                  <RemoveFromCompare carId={c.id} allIds={shownIds} />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-t border-slate-100 even:bg-surface/60">
              <th scope="row" className="p-4 text-left font-medium text-muted">
                {label}
              </th>
              {cars.map((c) => (
                <td key={c.id} className={`p-4 align-top text-ink ${label === "Price" ? "font-bold text-accent-600" : ""}`}>
                  {value(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <>
      <PageHeader title="Compare cars" description="See up to 3 cars side by side." breadcrumb={[{ label: "Buy cars", href: "/cars" }, { label: "Compare" }]} />
      <div className="bg-surface">
        <Container className="py-10">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />}>
            <CompareContent searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
