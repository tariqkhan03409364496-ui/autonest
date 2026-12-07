import { buttonClasses } from "@/components/ui/button";
import { SearchIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { budgetRanges } from "@/config/site";
import type { Brand, City } from "@/lib/data/catalog";

/** Search box. A plain HTML form: it works even before JavaScript loads. */
export function HeroSearch({ brands, cities }: { brands: Brand[]; cities: City[] }) {
  const majorCities = cities.filter((c) => c.is_major);
  const otherCities = cities.filter((c) => !c.is_major);

  return (
    <form
      action="/cars"
      method="get"
      role="search"
      aria-label="Search cars"
      className="mt-8 rounded-2xl bg-white p-3 shadow-2xl shadow-black/30 sm:p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted">Brand</span>
          <Select name="brand" defaultValue="">
            <option value="">Any brand</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </Select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted">City</span>
          <Select name="city" defaultValue="">
            <option value="">All Pakistan</option>
            <optgroup label="Major cities">
              {majorCities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            {otherCities.length > 0 && (
              <optgroup label="Other cities">
                {otherCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
        </label>

        <label className="block sm:col-span-2 lg:col-span-1">
          <span className="mb-1 block text-xs font-semibold text-muted">Budget</span>
          <Select name="budget" defaultValue="">
            <option value="">Any budget</option>
            {budgetRanges.map((r) => (
              <option key={r.label} value={`${r.min ?? ""}-${r.max ?? ""}`}>
                {r.label}
              </option>
            ))}
          </Select>
        </label>

        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <button type="submit" className={buttonClasses({ size: "lg", className: "w-full lg:w-auto" })}>
            <SearchIcon width={20} height={20} />
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
