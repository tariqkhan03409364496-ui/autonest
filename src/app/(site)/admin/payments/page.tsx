import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, adminSelectClasses } from "@/components/admin/admin-nav";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth/session";
import { formatPriceExact } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payments", robots: { index: false } };

type Pay = {
  order_ref: string;
  amount: number;
  provider: string;
  mode: "sandbox" | "live";
  status: string;
  receipt_no: string | null;
  provider_txn_id: string | null;
  failure_reason: string | null;
  paid_at: string | null;
  created_at: string;
  user: { full_name: string } | null;
  package: { name: string } | null;
};

const providerNames: Record<string, string> = { jazzcash: "JazzCash", easypaisa: "Easypaisa", card: "Card" };
const when = (s: string) =>
  new Date(s).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

async function Payments({ searchParams }: { searchParams: PageProps<"/admin/payments">["searchParams"] }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin" || me.isBanned) notFound();
  const sp = await searchParams;
  const status = ["all", "paid", "pending", "failed", "cancelled", "refunded"].includes(String(sp.status)) ? String(sp.status) : "all";
  const mode = sp.mode === "sandbox" ? "sandbox" : sp.mode === "all" ? "all" : "live";

  const supabase = await createClient();
  let q = supabase
    .from("payments")
    .select("order_ref, amount, provider, mode, status, receipt_no, provider_txn_id, failure_reason, paid_at, created_at, user:profiles(full_name), package:communication_packages(name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") q = q.eq("status", status);
  if (mode !== "all") q = q.eq("mode", mode);

  // Money actually received (live, paid) this month and in total.
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [{ data }, { data: paid }] = await Promise.all([
    q,
    supabase.from("payments").select("amount, paid_at").eq("mode", "live").eq("status", "paid"),
  ]);
  const rows = (data ?? []) as unknown as Pay[];
  const all = paid ?? [];
  const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + Number(x.amount), 0);
  const month = all.filter((p) => p.paid_at && new Date(p.paid_at) >= monthStart);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Received this month", formatPriceExact(sum(month)), `${month.length} payments`],
          ["Received in total", formatPriceExact(sum(all)), `${all.length} payments`],
          ["Mode right now", process.env.PAYMENTS_MODE === "live" ? "Live" : "Test mode", process.env.PAYMENTS_MODE === "live" ? "Real money" : "No real money is taken"],
        ].map(([label, value, note]) => (
          <div key={label} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <p className="text-sm font-medium text-muted">{label}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-ink">{value}</p>
            <p className="mt-1 text-xs text-muted">{note}</p>
          </div>
        ))}
      </div>

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row">
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${adminSelectClasses} flex-1`}>
          <option value="all">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
        <label className="sr-only" htmlFor="mode">Type</label>
        <select id="mode" name="mode" defaultValue={mode} className={`${adminSelectClasses} flex-1`}>
          <option value="live">Real payments</option>
          <option value="sandbox">Test payments</option>
          <option value="all">Both</option>
        </select>
        <Button type="submit">Show</Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No payments" description="No payments match this filter yet." />
      ) : (
        <ul className="space-y-3">
          {rows.map((p) => (
            <li key={p.order_ref} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {formatPriceExact(Number(p.amount))}
                    <Badge tone={p.status === "paid" ? "green" : "neutral"}>{p.status}</Badge>
                    {p.mode === "sandbox" && <Badge>Test</Badge>}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {p.user?.full_name || "Unknown user"} · {p.package?.name ?? "Package"} · {providerNames[p.provider] ?? p.provider}
                  </p>
                  {p.failure_reason && <p className="mt-1 text-xs text-red-700">{p.failure_reason}</p>}
                </div>
                <div className="text-left text-xs text-muted sm:text-right">
                  <p>Order {p.order_ref}</p>
                  {p.receipt_no && <p>Receipt {p.receipt_no}</p>}
                  {p.provider_txn_id && <p className="break-all">Gateway ref {p.provider_txn_id}</p>}
                  <p>{when(p.paid_at ?? p.created_at)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminPaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <>
      <PageHeader title="Payments" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Payments" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/payments" />
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Payments searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
