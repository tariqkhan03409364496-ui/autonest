"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { fuelOptions, transmissionOptions, yearOptions } from "@/config/car-options";
import type { Brand, Category, City, Model } from "@/lib/data/catalog";
import type { CarFilters } from "@/lib/data/search-types";
import { formatPrice } from "@/lib/format";

const priceSteps = [
  500_000, 1_000_000, 1_500_000, 2_000_000, 2_500_000, 3_000_000, 4_000_000, 5_000_000, 6_000_000, 7_500_000,
  10_000_000, 15_000_000, 20_000_000, 30_000_000, 50_000_000,
];

const label = "mb-1.5 block text-sm font-semibold text-ink";

/** Search filters. A plain GET form, so it also works before JavaScript loads. */
export function FilterForm({
  filters,
  brands,
  models,
  cities,
  categories,
}: {
  filters: CarFilters;
  brands: Brand[];
  models: Model[];
  cities: City[];
  categories: Category[];
}) {
  const [brand, setBrand] = useState(filters.brand ?? "");
  const brandId = brands.find((b) => b.slug === brand)?.id;
  const brandModels = brandId ? models.filter((m) => m.brand_id === brandId) : [];
  const years = yearOptions();
  // Keep a price that is not in the list (e.g. from a homepage budget link) selectable.
  const prices = (v?: number) => (v && !priceSteps.includes(v) ? [...priceSteps, v].sort((a, b) => a - b) : priceSteps);

  return (
    <form action="/cars" method="get" className="space-y-5">
      {filters.sort !== "newest" && <input type="hidden" name="sort" value={filters.sort} />}

      <div>
        <label htmlFor="f-q" className={label}>
          Keyword
        </label>
        <input
          id="f-q"
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={80}
          placeholder="e.g. GLi, first owner"
          className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-ink placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30"
        />
      </div>

      <div>
        <label htmlFor="f-brand" className={label}>
          Make
        </label>
        <Select id="f-brand" name="brand" value={brand} onChange={(e) => setBrand(e.target.value)}>
          <option value="">Any make</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor="f-model" className={label}>
          Model
        </label>
        <Select
          key={brand}
          id="f-model"
          name="model"
          defaultValue={brand === filters.brand ? (filters.model ?? "") : ""}
          disabled={!brandId}
        >
          <option value="">{brandId ? "Any model" : "Choose a make first"}</option>
          {brandModels.map((m) => (
            <option key={m.id} value={m.slug}>
              {m.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor="f-city" className={label}>
          City
        </label>
        <Select id="f-city" name="city" defaultValue={filters.city ? String(filters.city) : ""}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <fieldset>
        <legend className={label}>Price (PKR)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Select name="price_min" aria-label="Minimum price" defaultValue={filters.priceMin ? String(filters.priceMin) : ""}>
            <option value="">Min</option>
            {prices(filters.priceMin).map((p) => (
              <option key={p} value={p}>
                {formatPrice(p).replace("PKR ", "")}
              </option>
            ))}
          </Select>
          <Select name="price_max" aria-label="Maximum price" defaultValue={filters.priceMax ? String(filters.priceMax) : ""}>
            <option value="">Max</option>
            {prices(filters.priceMax).map((p) => (
              <option key={p} value={p}>
                {formatPrice(p).replace("PKR ", "")}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>

      <fieldset>
        <legend className={label}>Year</legend>
        <div className="grid grid-cols-2 gap-2">
          <Select name="year_min" aria-label="From year" defaultValue={filters.yearMin ? String(filters.yearMin) : ""}>
            <option value="">From</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
          <Select name="year_max" aria-label="To year" defaultValue={filters.yearMax ? String(filters.yearMax) : ""}>
            <option value="">To</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>

      <fieldset>
        <legend className={label}>Condition</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["", "Any"],
            ["used", "Used"],
            ["new", "New"],
          ].map(([value, text]) => (
            <label
              key={value}
              className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-medium has-checked:border-accent-500 has-checked:bg-accent-500/10 has-focus-visible:outline-2 has-focus-visible:outline-accent-500"
            >
              <input type="radio" name="condition" value={value} defaultChecked={(filters.condition ?? "") === value} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="f-category" className={label}>
          Body type
        </label>
        <Select id="f-category" name="category" defaultValue={filters.category ?? ""}>
          <option value="">Any body type</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="f-fuel" className={label}>
            Fuel
          </label>
          <Select id="f-fuel" name="fuel" defaultValue={filters.fuel ?? ""}>
            <option value="">Any</option>
            {fuelOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="f-transmission" className={label}>
            Gearbox
          </label>
          <Select id="f-transmission" name="transmission" defaultValue={filters.transmission ?? ""}>
            <option value="">Any</option>
            {transmissionOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Link href="/cars" className={buttonClasses({ variant: "outline" })}>
          Clear all
        </Link>
        <Button type="submit">Show cars</Button>
      </div>
    </form>
  );
}
