import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdStatusBadge } from "@/components/ads/status-badge";
import { ConfirmButton } from "@/components/ads/confirm-button";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { CarIcon, EditIcon } from "@/components/ui/icons";
import { deleteAd, markAdSold } from "@/lib/ads/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { carHref, formatPrice, storageUrl } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My ads", robots: { index: false } };

type MyAd = {
  id: string;
  title: string;
  price: number;
  status: string;
  rejection_reason: string | null;
  views_count: number;
  created_at: string;
  city: { name: string } | null;
  images: { storage_path: string; position: number }[];
};

const notices: [string, string, "success" | "error"][] = [
  ["posted", "Your ad has been submitted. We will review it soon and let you know when it is live.", "success"],
  ["sold", "Your ad is marked as sold and no longer shown to buyers.", "success"],
  ["deleted", "Your ad has been deleted.", "success"],
  ["updated", "Your changes have been saved. If you changed more than the price, our team will check the ad again.", "success"],
];

async function Listings({ searchParams }: { searchParams: PageProps<"/dashboard/listings">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/listings");
  const sp = await searchParams;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cars")
    .select("id, title, price, status, rejection_reason, views_count, created_at, city:cities(name), images:car_images(storage_path, position)")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false })
    .returns<MyAd[]>();

  const ids = (data ?? []).map((a) => a.id);
  const [unlocks, chats] = ids.length
    ? await Promise.all([
        supabase.from("contact_access").select("car_id").in("car_id", ids),
        supabase.from("conversations").select("car_id").in("car_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const countBy = (rows: { car_id: string | null }[] | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (r.car_id) m.set(r.car_id, (m.get(r.car_id) ?? 0) + 1);
    return m;
  };
  const unlockCount = countBy(unlocks.data);
  const chatCount = countBy(chats.data);

  const notice = notices.find(([key]) => sp[key]);
  const errorText = sp.error ? "That did not work. Please try again." : null;

  if (error) {
    console.error("my ads failed:", error.message);
    return <FormAlert>Your ads could not be loaded. Please refresh the page.</FormAlert>;
  }

  return (
    <div className="space-y-6">
      {notice && <FormAlert tone={notice[2]}>{notice[1]}</FormAlert>}
      {errorText && <FormAlert>{errorText}</FormAlert>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {data.length} {data.length === 1 ? "ad" : "ads"}
        </p>
        {user.role !== "buyer" && <ButtonLink href="/sell">Post a new ad</ButtonLink>}
      </div>

      {data.length === 0 ? (
        <EmptyState
          title="You have no ads yet"
          description={user.role === "buyer" ? "Switch to a seller account to post your first ad." : "Post your first car. It only takes a few minutes."}
          action={<ButtonLink href="/sell">Sell your car</ButtonLink>}
        />
      ) : (
        <ul className="space-y-4">
          {data.map((ad) => {
            const cover = [...ad.images].sort((a, b) => a.position - b.position)[0];
            return (
              <li key={ad.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:p-5">
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-44">
                  {cover ? (
                    <Image src={storageUrl("car-images", cover.storage_path)} alt="" fill sizes="(min-width: 640px) 176px, 100vw" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <CarIcon width={40} height={40} />
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdStatusBadge status={ad.status} />
                    <span className="text-xs text-muted">
                      Posted {new Date(ad.created_at).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <h2 className="mt-2 truncate font-semibold text-ink">
                    {ad.status === "approved" ? (
                      <Link href={carHref(ad)} className="hover:underline">
                        {ad.title}
                      </Link>
                    ) : (
                      ad.title
                    )}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    <span className="font-semibold text-ink">{formatPrice(ad.price)}</span>
                    {ad.city && ` · ${ad.city.name}`} · {ad.images.length} photos
                  </p>
                  <dl className="mt-3 grid max-w-sm grid-cols-3 gap-2 text-center">
                    {[
                      ["Views", ad.views_count],
                      ["Number unlocks", unlockCount.get(ad.id) ?? 0],
                      ["Chats", chatCount.get(ad.id) ?? 0],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-lg bg-surface px-2 py-2">
                        <dd className="text-lg font-bold text-ink">{value}</dd>
                        <dt className="text-[11px] leading-tight text-muted">{label}</dt>
                      </div>
                    ))}
                  </dl>
                  {ad.status === "rejected" && ad.rejection_reason && (
                    <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                      <span className="font-semibold">Reason: </span>
                      {ad.rejection_reason}
                    </p>
                  )}
                  {ad.status === "pending_review" && (
                    <p className="mt-3 text-sm text-muted">Our team is checking this ad. It will go live once approved.</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2 sm:mt-auto sm:pt-4">
                    {ad.status === "approved" && (
                      <form action={markAdSold}>
                        <input type="hidden" name="carId" value={ad.id} />
                        <ConfirmButton size="sm" variant="secondary" message="Mark this car as sold? It will be removed from search results.">
                          Mark as sold
                        </ConfirmButton>
                      </form>
                    )}
                    {ad.status !== "sold" && (
                      <ButtonLink href={`/dashboard/listings/${ad.id}/edit`} size="sm" variant="outline">
                        <EditIcon width={16} height={16} /> Edit
                      </ButtonLink>
                    )}
                    <form action={deleteAd}>
                      <input type="hidden" name="carId" value={ad.id} />
                      <ConfirmButton size="sm" variant="outline" message="Delete this ad and its photos? This cannot be undone.">
                        Delete
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function MyAdsPage({ searchParams }: PageProps<"/dashboard/listings">) {
  return (
    <>
      <PageHeader title="My ads" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "My ads" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Listings searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
