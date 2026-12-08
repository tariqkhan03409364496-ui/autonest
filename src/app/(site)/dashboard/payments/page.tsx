import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { TagIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getActivePackages } from "@/lib/contact/state";
import { formatPriceExact } from "@/lib/format";
import { providerLabels, type Provider } from "@/lib/payments/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My payments", robots: { index: false } };

type Row = {
  order_ref: string;
  amount: number;
  provider: Provider;
  mode: "sandbox" | "live";
  status: string;
  receipt_no: string | null;
  paid_at: string | null;
  created_at: string;
  package: { name: string } | null;
};

const statusStyle: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  pending: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  failed: "bg-red-50 text-red-700 ring-1 ring-red-200",
  cancelled: "bg-slate-100 text-slate-600",
  refunded: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
};

async function Payments() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/payments");
  const supabase = await createClient();
  const [{ data, error }, active] = await Promise.all([
    supabase
      .from("payments")
      .select("order_ref, amount, provider, mode, status, receipt_no, paid_at, created_at, package:communication_packages(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<Row[]>(),
    getActivePackages(),
  ]);
  if (error) console.error("payments failed:", error.message);
  const rows = data ?? [];

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-bold text-ink">Active packages</h2>
        {active.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-muted ring-1 ring-slate-200">
            You have no active package.{" "}
            <Link href="/packages" className="font-semibold text-accent-600 hover:underline">
              See packages
            </Link>
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {active.map((p) => (
              <li key={p.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {p.unlocksLeft === null ? "Unlimited numbers" : `${p.unlocksLeft} ${p.unlocksLeft === 1 ? "number" : "numbers"} left`}
                  {p.messaging ? " · Chat included" : ""}
                </p>
                <p className="text-sm text-muted">Valid until {new Date(p.expiresAt).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium" })}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-ink">Payment history</h2>
        {rows.length === 0 ? (
          <EmptyState icon={<TagIcon width={24} height={24} />} title="No payments yet" action={<ButtonLink href="/packages">See packages</ButtonLink>} />
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            {rows.map((r) => (
              <li key={r.order_ref} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {r.package?.name ?? "Package"} · {formatPriceExact(r.amount)}
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusStyle[r.status] ?? statusStyle.cancelled}`}>
                      {r.status}
                    </span>
                    {r.mode === "sandbox" && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">TEST</span>
                    )}
                  </p>
                  <p className="text-sm text-muted">
                    {providerLabels[r.provider]} · Order {r.order_ref}
                    {r.receipt_no && ` · Receipt ${r.receipt_no}`}
                  </p>
                </div>
                <p className="shrink-0 text-sm text-muted">
                  {new Date(r.paid_at ?? r.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="My payments" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Payments" }]} />
      <div className="bg-surface">
        <Container size="4xl" className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Payments />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
