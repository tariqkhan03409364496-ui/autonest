import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, adminSelectClasses } from "@/components/admin/admin-nav";
import { FormAlert, inputClasses } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { addBrand, addModel, toggleCatalogItem } from "@/lib/admin/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Brands and models", robots: { index: false } };

type BrandRow = { id: number; name: string; is_active: boolean; is_popular: boolean };
type ModelRow = { id: number; name: string; is_active: boolean; category: { name: string } | null };

function Toggle({ kind, id, active, brand }: { kind: "brand" | "model"; id: number; active: boolean; brand?: number }) {
  return (
    <form action={toggleCatalogItem}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={String(!active)} />
      {brand && <input type="hidden" name="brand" value={brand} />}
      <Button type="submit" size="sm" variant="outline">{active ? "Hide" : "Show"}</Button>
    </form>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/admin/catalog">["searchParams"] }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin" || me.isBanned) notFound();
  const sp = await searchParams;
  const supabase = await createClient();
  // Admins see hidden brands and models too (RLS allows admins everything here).
  const [{ data: brands }, { data: categories }] = await Promise.all([
    supabase.from("brands").select("id, name, is_active, is_popular").order("name"),
    supabase.from("categories").select("id, name").order("sort_order"),
  ]);
  const list = (brands ?? []) as BrandRow[];
  const brandId = Number(sp.brand) || 0;
  const brand = list.find((b) => b.id === brandId);
  const { data: models } = brand
    ? await supabase.from("models").select("id, name, is_active, category:categories(name)").eq("brand_id", brand.id).order("name")
    : { data: [] };

  return (
    <div className="space-y-6">
      {sp.done === "brand" && <FormAlert tone="success">Brand added. It now appears in the Sell form and filters.</FormAlert>}
      {sp.done === "model" && <FormAlert tone="success">Model added.</FormAlert>}
      {sp.done === "saved" && <FormAlert tone="success">Saved.</FormAlert>}
      {sp.error === "exists" && <FormAlert>That name already exists.</FormAlert>}
      {sp.error === "name" && <FormAlert>Please type a valid name.</FormAlert>}
      {sp.error === "1" && <FormAlert>That did not work. Please try again.</FormAlert>}
      <p className="text-sm text-muted">
        Hidden brands and models no longer show in the Sell form or search filters. Existing ads are not affected.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6" aria-labelledby="brands-title">
          <h2 id="brands-title" className="text-lg font-bold text-ink">Brands ({list.length})</h2>
          <form action={addBrand} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor="brand-name">New brand name</label>
            <input id="brand-name" name="name" required maxLength={40} placeholder="New brand, e.g. Haval" className={`${inputClasses} flex-1`} />
            <label className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" name="popular" className="accent-accent-500" /> Popular
            </label>
            <Button type="submit">Add</Button>
          </form>
          <ul className="mt-4 divide-y divide-slate-100">
            {list.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <Link
                  href={`/admin/catalog?brand=${b.id}`}
                  aria-current={b.id === brandId ? "true" : undefined}
                  className={`min-w-0 truncate text-sm font-medium hover:underline ${b.id === brandId ? "text-accent-600" : b.is_active ? "text-ink" : "text-muted line-through"}`}
                >
                  {b.name} {b.is_popular && <span className="text-xs text-muted">(popular)</span>}
                </Link>
                <Toggle kind="brand" id={b.id} active={b.is_active} />
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6" aria-labelledby="models-title">
          <h2 id="models-title" className="text-lg font-bold text-ink">
            {brand ? `${brand.name} models (${models?.length ?? 0})` : "Models"}
          </h2>
          {!brand ? (
            <p className="mt-3 text-sm text-muted">Choose a brand on the left to see and add its models.</p>
          ) : (
            <>
              <form action={addModel} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input type="hidden" name="brandId" value={brand.id} />
                <label className="sr-only" htmlFor="model-name">New model name</label>
                <input id="model-name" name="name" required maxLength={60} placeholder="New model, e.g. H6" className={`${inputClasses} flex-1`} />
                <label className="sr-only" htmlFor="model-cat">Body type</label>
                <select id="model-cat" name="categoryId" className={adminSelectClasses} defaultValue="">
                  <option value="">Body type</option>
                  {(categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <Button type="submit">Add</Button>
              </form>
              <ul className="mt-4 divide-y divide-slate-100">
                {((models ?? []) as unknown as ModelRow[]).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                    <span className={`min-w-0 truncate text-sm ${m.is_active ? "text-ink" : "text-muted line-through"}`}>
                      {m.name} {m.category && <span className="text-xs text-muted">· {m.category.name}</span>}
                    </span>
                    <Toggle kind="model" id={m.id} active={m.is_active} brand={brand.id} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminCatalogPage({ searchParams }: PageProps<"/admin/catalog">) {
  return (
    <>
      <PageHeader title="Brands and models" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Brands and models" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/catalog" />
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Catalog searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
