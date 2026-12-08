import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { FormAlert, inputClasses } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { updatePackage } from "@/lib/admin/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Package prices", robots: { index: false } };

type Pkg = {
  id: number;
  name: string;
  description: string;
  price: number;
  contact_unlocks: number | null;
  messaging_enabled: boolean;
  validity_days: number;
  is_active: boolean;
};

async function Packages({ searchParams }: { searchParams: PageProps<"/admin/packages">["searchParams"] }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin" || me.isBanned) notFound();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("communication_packages")
    .select("id, name, description, price, contact_unlocks, messaging_enabled, validity_days, is_active")
    .order("sort_order");
  const packages = (data ?? []) as Pkg[];

  return (
    <div className="space-y-6">
      {sp.done && <FormAlert tone="success">Saved. The new price is live on the Packages page now.</FormAlert>}
      {sp.error === "price" && <FormAlert>Please enter a whole number between 10 and 1,000,000.</FormAlert>}
      {sp.error === "1" && <FormAlert>That did not work. Please try again.</FormAlert>}
      <p className="text-sm text-muted">
        Prices are in Pakistani rupees. New orders use the new price straight away; payments already made keep their price.
      </p>
      <ul className="grid gap-4 lg:grid-cols-3">
        {packages.map((p) => (
          <li key={p.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
            <h2 className="text-lg font-bold text-ink">{p.name}</h2>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-2 text-xs text-muted">
              {p.contact_unlocks === null ? "Unlimited numbers" : `${p.contact_unlocks} numbers`} ·{" "}
              {p.messaging_enabled ? "chat included" : "no chat"} · {p.validity_days} days
            </p>
            <form action={updatePackage} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={p.id} />
              <label className="block text-sm font-medium text-ink" htmlFor={`price-${p.id}`}>
                Price (PKR)
              </label>
              <input
                id={`price-${p.id}`}
                name="price"
                type="number"
                inputMode="numeric"
                min={10}
                max={1000000}
                step={1}
                required
                defaultValue={p.price}
                className={inputClasses}
              />
              <label className="flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" name="active" value="true" defaultChecked={p.is_active} className="accent-accent-500" />
                Show this package to buyers
              </label>
              <input type="hidden" name="active" value="false" />
              <Button type="submit" className="w-full">Save</Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminPackagesPage({ searchParams }: PageProps<"/admin/packages">) {
  return (
    <>
      <PageHeader title="Package prices" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Package prices" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/packages" />
          <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Packages searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
