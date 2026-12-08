import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PhoneIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiries", robots: { index: false } };

type Row = { id: string; granted_at: string; car_id: string; car: { title: string } | null; buyer: { full_name: string } | null };

async function Enquiries() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/enquiries");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_access")
    .select("id, granted_at, car_id, car:cars(title), buyer:public_profiles!contact_access_buyer_id_fkey(full_name)")
    .eq("seller_id", user.id)
    .order("granted_at", { ascending: false })
    .limit(200)
    .returns<Row[]>();
  if (error) console.error("enquiries failed:", error.message);
  const rows = data ?? [];

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<PhoneIcon width={24} height={24} />}
        title="No enquiries yet"
        description="When a buyer unlocks your phone number, they appear here so you know to expect a call."
        action={<ButtonLink href="/dashboard/listings" variant="outline">My ads</ButtonLink>}
      />
    );
  }
  return (
    <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-semibold text-ink">{r.buyer?.full_name || "A buyer"} unlocked your number</p>
            <p className="truncate text-sm text-muted">
              For{" "}
              <Link href={`/cars/${r.car_id}`} className="hover:underline">
                {r.car?.title ?? "your ad"}
              </Link>
            </p>
          </div>
          <p className="shrink-0 text-sm text-muted">
            {new Date(r.granted_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function EnquiriesPage() {
  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Buyers who paid to see your phone number. Expect a call or WhatsApp message from them."
        breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Enquiries" }]}
      />
      <div className="bg-surface">
        <Container size="3xl" className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Enquiries />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
