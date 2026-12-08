import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CarGrid, CarGridSkeleton } from "@/components/cars/car-card";
import { PageHeader } from "@/components/layout/page-header";
import { FilterForm } from "@/components/search/filter-form";
import { Pagination } from "@/components/search/pagination";
import { SortSelect } from "@/components/search/sort-select";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { CloseIcon, FilterIcon, SearchIcon } from "@/components/ui/icons";
import { getBrands, getCategories, getCities, getModels } from "@/lib/data/catalog";
import { getSavedIds } from "@/lib/data/favourites";
import { parseFilters, searchCars, type CarFilters } from "@/lib/data/search";
import { formatPrice, fuelLabels, transmissionLabels } from "@/lib/format";

export const metadata: Metadata = {
  title: "Cars for sale in Pakistan",
  description: "Browse new and used cars for sale across Pakistan. Filter by make, model, city, price and year.",
};

type SP = Record<string, string | string[] | undefined>;

/** "Remove this filter" chips above the results. */
function activeChips(f: CarFilters, sp: SP, names: { brand?: string; model?: string; city?: string; category?: string }) {
  const without = (...keys: string[]) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (!val || k === "page" || keys.includes(k)) continue;
      next.set(k, val);
    }
    const qs = next.toString();
    return qs ? `/cars?${qs}` : "/cars";
  };
  const chips: { label: string; href: string }[] = [];
  if (f.q) chips.push({ label: `“${f.q}”`, href: without("q") });
  if (names.brand) chips.push({ label: names.brand, href: without("brand", "model") });
  if (names.model) chips.push({ label: names.model, href: without("model") });
  if (names.city) chips.push({ label: names.city, href: without("city") });
  if (f.priceMin || f.priceMax) {
    const text = f.priceMin && f.priceMax ? `${formatPrice(f.priceMin)} – ${formatPrice(f.priceMax)}` : f.priceMin ? `From ${formatPrice(f.priceMin)}` : `Up to ${formatPrice(f.priceMax!)}`;
    chips.push({ label: text, href: without("price_min", "price_max", "budget") });
  }
  if (f.yearMin || f.yearMax) chips.push({ label: `Year ${f.yearMin ?? "…"} – ${f.yearMax ?? "…"}`, href: without("year_min", "year_max") });
  if (f.condition) chips.push({ label: f.condition === "new" ? "New" : "Used", href: without("condition") });
  if (names.category) chips.push({ label: names.category, href: without("category") });
  if (f.fuel) chips.push({ label: fuelLabels[f.fuel], href: without("fuel") });
  if (f.transmission) chips.push({ label: transmissionLabels[f.transmission], href: without("transmission") });
  return chips;
}

async function CarsContent({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [brands, models, cities, categories, result, savedIds] = await Promise.all([
    getBrands(),
    getModels(),
    getCities(),
    getCategories(),
    searchCars(filters),
    getSavedIds(),
  ]);

  const brand = brands.find((b) => b.slug === filters.brand);
  const names = {
    brand: brand?.name,
    model: brand ? models.find((m) => m.brand_id === brand.id && m.slug === filters.model)?.name : undefined,
    city: cities.find((c) => c.id === filters.city)?.name,
    category: categories.find((c) => c.slug === filters.category)?.name,
  };
  const chips = activeChips(filters, sp, names);
  const form = <FilterForm filters={filters} brands={brands} models={models} cities={cities} categories={categories} />;
  const heading = [names.model ? `${names.brand} ${names.model}` : names.brand, names.city ? `in ${names.city}` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      {/* Filters: a side panel on large screens, a fold-out panel on phones. */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-ink">
            <FilterIcon width={18} height={18} /> Filters
          </h2>
          {form}
        </div>
      </aside>

      <div className="min-w-0">
        <details className="group mb-5 rounded-2xl bg-white ring-1 ring-slate-200 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <FilterIcon width={18} height={18} /> Filters {chips.length > 0 && `(${chips.length})`}
            </span>
            <span className="text-sm text-accent-600 group-open:hidden">Show</span>
            <span className="hidden text-sm text-accent-600 group-open:inline">Hide</span>
          </summary>
          <div className="border-t border-slate-100 p-5">{form}</div>
        </details>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-ink" aria-live="polite">
            {result.total.toLocaleString("en-PK")} {result.total === 1 ? "car" : "cars"} for sale{heading && ` · ${heading}`}
          </h2>
          <SortSelect value={filters.sort} />
        </div>

        {chips.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 py-1.5 pl-3 pr-2 text-sm font-medium text-white hover:bg-navy-700"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label}
                  <CloseIcon width={14} height={14} />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/cars" className="inline-flex items-center py-1.5 text-sm font-semibold text-accent-600 hover:underline">
                Clear all
              </Link>
            </li>
          </ul>
        )}

        <div className="mt-6">
          {result.cars.length === 0 ? (
            <EmptyState
              icon={<SearchIcon width={24} height={24} />}
              title="No cars match your search"
              description="Try removing a filter or widening the price range. New cars are added every day."
              action={<ButtonLink href="/cars" variant="outline">See all cars</ButtonLink>}
            />
          ) : (
            <>
              <CarGrid cars={result.cars} savedIds={savedIds} narrow />
              <div className="mt-10">
                <Pagination page={result.page} pages={result.pages} params={sp} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CarsPage({ searchParams }: PageProps<"/cars">) {
  return (
    <>
      <PageHeader
        title="Cars for sale"
        description="Every ad is checked by our team before it goes live."
        breadcrumb={[{ label: "Buy cars" }]}
      />
      <div className="bg-surface">
        <Container className="py-8 sm:py-10">
          <Suspense
            fallback={
              <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
                <div className="hidden h-[36rem] animate-pulse rounded-2xl bg-white ring-1 ring-slate-200 lg:block" />
                <CarGridSkeleton count={6} />
              </div>
            }
          >
            <CarsContent searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
