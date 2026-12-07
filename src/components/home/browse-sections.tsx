import { logEmpty } from "@/lib/data/safe";
import Link from "next/link";
import { Section, SectionHeader } from "@/components/ui/section";
import { TagIcon } from "@/components/ui/icons";
import { budgetRanges } from "@/config/site";
import { getBrands, getCategories } from "@/lib/data/catalog";

export async function PopularBrands() {
  const brands = (await getBrands().catch(logEmpty)).filter((b) => b.is_popular);
  if (brands.length === 0) return null;

  return (
    <Section tone="surface" aria-labelledby="brands-heading">
      <SectionHeader
        id="brands-heading"
        eyebrow="Brands"
        title="Popular brands"
        description="The makes Pakistani buyers search for most."
        action={{ label: "All brands", href: "/cars" }}
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {brands.map((brand) => (
          <li key={brand.id}>
            <Link
              href={`/cars?brand=${brand.slug}`}
              className="flex h-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-accent-500 hover:shadow-md"
            >
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 font-display text-lg font-bold text-accent-400"
              >
                {brand.name.charAt(0)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{brand.name}</span>
                <span className="block text-xs text-muted">View cars</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function BrowseByBudget() {
  return (
    <Section aria-labelledby="budget-heading">
      <SectionHeader
        id="budget-heading"
        eyebrow="Budget"
        title="Browse by budget"
        description="Start with what you want to spend. Prices in Pakistani Rupees."
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {budgetRanges.map((range) => (
          <li key={range.label} className="last:col-span-2 lg:last:col-span-1">
            <Link
              href={`/cars?budget=${range.min ?? ""}-${range.max ?? ""}`}
              className="group flex h-full flex-col justify-between gap-6 rounded-2xl bg-navy-900 p-5 text-white transition-colors hover:bg-navy-800"
            >
              <TagIcon width={22} height={22} className="text-accent-400" />
              <span>
                <span className="block text-lg font-bold">{range.label}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-sm text-slate-400 group-hover:text-accent-300">
                  See cars <span aria-hidden>→</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export async function BrowseByBodyType() {
  const categories = await getCategories().catch(logEmpty);
  if (categories.length === 0) return null;

  return (
    <Section tone="surface" aria-labelledby="body-heading">
      <SectionHeader
        id="body-heading"
        eyebrow="Body type"
        title="Browse by body type"
        description="From city hatchbacks to family SUVs."
      />
      <ul className="flex flex-wrap gap-3">
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={`/cars?category=${c.slug}`}
              className="inline-flex h-11 items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-accent-500 hover:bg-accent-500/10"
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
