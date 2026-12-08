import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormAlert } from "@/components/forms/field";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { BadgeCheckIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { approveAd, rejectAd } from "@/lib/admin/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { formatMileage, formatPriceExact, fuelLabels, storageUrl, transmissionLabels } from "@/lib/format";
import { formatPkMobile } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Review ads", robots: { index: false } };

type PendingAd = {
  id: string;
  seller_id: string;
  title: string;
  price: number;
  year: number;
  condition: string;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  engine_cc: number | null;
  color: string | null;
  assembly: string;
  registered_city: string | null;
  description: string;
  features: string[];
  created_at: string;
  brand: { name: string } | null;
  model: { name: string } | null;
  city: { name: string } | null;
  category: { name: string } | null;
  images: { storage_path: string; position: number }[];
  seller: { full_name: string; is_verified_seller: boolean; created_at: string } | null;
};

const textareaClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30";

const notices: Record<string, [string, "success" | "error"]> = {
  approved: ["Ad approved. It is now live and the seller has been notified.", "success"],
  rejected: ["Ad rejected. The seller can see your reason in their dashboard.", "success"],
  reason: ["Please write a reason of at least 5 characters so the seller knows what to fix.", "error"],
  error: ["That did not work. The ad may already have been reviewed. Please refresh.", "error"],
};

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/ads">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.isBanned) notFound();
  const sp = await searchParams;
  const noticeKey = Object.keys(notices).find((k) => sp[k]);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cars")
    .select(
      `id, seller_id, title, price, year, condition, mileage_km, fuel_type, transmission, engine_cc, color, assembly,
       registered_city, description, features, created_at,
       brand:brands(name), model:models(name), city:cities(name), category:categories(name),
       images:car_images(storage_path, position),
       seller:profiles!cars_seller_id_fkey(full_name, is_verified_seller, created_at)`,
    )
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .limit(50)
    .returns<PendingAd[]>();

  if (error) {
    console.error("review queue failed:", error.message);
    return <FormAlert>The review queue could not be loaded. Please refresh the page.</FormAlert>;
  }

  const sellerIds = [...new Set(data.map((a) => a.seller_id))];
  const { data: contacts } = sellerIds.length
    ? await supabase.from("seller_contacts").select("seller_id, phone, whatsapp").in("seller_id", sellerIds)
    : { data: [] };
  const phoneOf = new Map((contacts ?? []).map((c) => [c.seller_id, c]));

  return (
    <div className="space-y-6">
      {noticeKey && <FormAlert tone={notices[noticeKey][1]}>{notices[noticeKey][0]}</FormAlert>}
      <p className="text-sm text-muted">
        {data.length} {data.length === 1 ? "ad is" : "ads are"} waiting for review (oldest first).
      </p>

      {data.length === 0 ? (
        <EmptyState icon={<ShieldCheckIcon width={24} height={24} />} title="All caught up" description="There are no ads waiting for review." />
      ) : (
        <ul className="space-y-6">
          {data.map((ad) => {
            const photos = [...ad.images].sort((a, b) => a.position - b.position);
            const contact = phoneOf.get(ad.seller_id);
            const specs = [
              ["Make / model", `${ad.brand?.name ?? "?"} ${ad.model?.name ?? ""}`],
              ["Year", ad.year],
              ["Condition", ad.condition === "new" ? "New" : "Used"],
              ["Mileage", formatMileage(ad.mileage_km)],
              ["Fuel", fuelLabels[ad.fuel_type]],
              ["Transmission", transmissionLabels[ad.transmission]],
              ["Engine", ad.engine_cc ? `${ad.engine_cc} cc` : "—"],
              ["Body type", ad.category?.name ?? "—"],
              ["Assembly", ad.assembly === "local" ? "Local" : "Imported"],
              ["Colour", ad.color ?? "—"],
              ["Registered in", ad.registered_city ?? "—"],
              ["City", ad.city?.name ?? "—"],
            ];
            return (
              <li key={ad.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-ink">{ad.title}</h2>
                    <p className="mt-1 text-xl font-extrabold text-accent-600">{formatPriceExact(ad.price)}</p>
                  </div>
                  <p className="text-xs text-muted">
                    Submitted {new Date(ad.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>

                {photos.length > 0 && (
                  <ul className="mt-4 flex gap-2 overflow-x-auto pb-2">
                    {photos.map((p, i) => (
                      <li key={p.storage_path} className="relative h-28 w-36 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <a href={storageUrl("car-images", p.storage_path)} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 1} in a new tab`}>
                          <Image src={storageUrl("car-images", p.storage_path)} alt="" fill sizes="144px" className="object-cover" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}

                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
                  {specs.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-muted">{k}</dt>
                      <dd className="font-medium text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>

                {ad.description && (
                  <p className="mt-4 whitespace-pre-line rounded-xl bg-surface p-4 text-sm leading-relaxed text-ink">{ad.description}</p>
                )}
                {ad.features.length > 0 && <p className="mt-3 text-sm text-muted">Features: {ad.features.join(", ")}</p>}

                <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    Seller: {ad.seller?.full_name || "(no name)"}
                    {ad.seller?.is_verified_seller && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <BadgeCheckIcon width={16} height={16} /> Verified
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-muted">
                    Phone: {contact ? formatPkMobile(contact.phone) : "—"}
                    {contact?.whatsapp && ` · WhatsApp: ${formatPkMobile(contact.whatsapp)}`}
                    {ad.seller && ` · Member since ${new Date(ad.seller.created_at).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", month: "short", year: "numeric" })}`}
                  </p>
                </div>

                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 lg:grid-cols-[auto_1fr] lg:items-start">
                  <form action={approveAd}>
                    <input type="hidden" name="carId" value={ad.id} />
                    <Button type="submit" className="w-full lg:w-auto">
                      Approve and publish
                    </Button>
                  </form>
                  <form action={rejectAd} className="flex flex-col gap-2 sm:flex-row">
                    <input type="hidden" name="carId" value={ad.id} />
                    <label htmlFor={`reason-${ad.id}`} className="sr-only">
                      Reason for rejection
                    </label>
                    <textarea
                      id={`reason-${ad.id}`}
                      name="reason"
                      rows={2}
                      required
                      minLength={5}
                      maxLength={500}
                      placeholder="Reason for rejection, shown to the seller (e.g. photos are not of a real car)"
                      className={textareaClasses}
                    />
                    <Button type="submit" variant="outline" className="shrink-0">
                      Reject
                    </Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ReviewAdsPage({ searchParams }: PageProps<"/admin/ads">) {
  return (
    <>
      <PageHeader title="Review ads" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Review ads" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/ads" />
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Queue searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
