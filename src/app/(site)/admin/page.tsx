import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin panel", robots: { index: false } };

type CountQuery = { label: string; table: string; filter?: [string, string]; note: string; href?: string };

const counters: CountQuery[] = [
  { label: "Ads waiting for review", table: "cars", filter: ["status", "pending_review"], note: "Open the review queue →", href: "/admin/ads" },
  { label: "Live ads", table: "cars", filter: ["status", "approved"], note: "Visible on the website" },
  { label: "Registered users", table: "profiles", note: "Buyers, sellers and admins" },
  { label: "New support messages", table: "support_messages", filter: ["status", "new"], note: "From the Contact page" },
  { label: "Open fraud reports", table: "reports", filter: ["status", "open"], note: "Reported by users" },
];

async function AdminContent() {
  // The proxy already blocks non-admins; this is a second check on the server.
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.isBanned) notFound();

  const supabase = await createClient();
  // Admin access comes from the database rules (RLS), not from a secret key.
  const results = await Promise.all(
    counters.map(async (c) => {
      let q = supabase.from(c.table).select("*", { count: "exact", head: true });
      if (c.filter) q = q.eq(c.filter[0], c.filter[1]);
      const { count, error } = await q;
      if (error) console.error(`admin count ${c.table} failed:`, error.message);
      return { ...c, count: error ? null : (count ?? 0) };
    }),
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((r) => (
          <div key={r.label} className="relative rounded-2xl bg-white p-6 ring-1 ring-slate-200 has-[a]:hover:ring-accent-500">
            <p className="text-sm font-medium text-muted">{r.label}</p>
            <p className="mt-2 font-display text-4xl font-extrabold text-ink">{r.count ?? "—"}</p>
            {r.href ? (
              <Link href={r.href} className="mt-1 block text-xs font-semibold text-accent-600 after:absolute after:inset-0">
                {r.note}
              </Link>
            ) : (
              <p className="mt-1 text-xs text-muted">{r.note}</p>
            )}
          </div>
        ))}
      </div>
      <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-muted">
        Tools to manage users, verify payments and answer support messages are added in Stage 10.
      </p>
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Admin panel" breadcrumb={[{ label: "Admin" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense
            fallback={
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
                {counters.map((c) => (
                  <div key={c.label} className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
                ))}
              </div>
            }
          >
            <AdminContent />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
