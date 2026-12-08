import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, adminSelectClasses } from "@/components/admin/admin-nav";
import { ConfirmButton } from "@/components/ads/confirm-button";
import { FormAlert, inputClasses } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { BadgeCheckIcon } from "@/components/ui/icons";
import { updateUser } from "@/lib/admin/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Users", robots: { index: false } };

const PAGE = 50;
const filters = [
  ["all", "Everyone"],
  ["buyers", "Buyers"],
  ["sellers", "Sellers"],
  ["unverified_sellers", "Sellers not verified"],
  ["admins", "Admins"],
  ["banned", "Suspended"],
] as const;

const doneText: Record<string, string> = {
  verify: "Seller verified. A green badge now shows on their ads.",
  unverify: "Verified badge removed.",
  ban: "Account suspended. Their live ads were taken down and they cannot post or message.",
  unban: "Account restored. Their old ads stay offline; they can edit and resubmit them.",
  "make-buyer": "Role changed to buyer.",
  "make-seller": "Role changed to seller.",
  "make-admin": "This person is now an administrator.",
};

type U = {
  id: string;
  email: string;
  full_name: string;
  role: "buyer" | "seller" | "admin";
  is_verified_seller: boolean;
  is_banned: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  ads_count: number;
  total_count: number;
};

const date = (s: string | null) =>
  s ? new Date(s).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }) : "never";

function OpButton({ user, op, label, back, variant = "outline", confirm }: { user: U; op: string; label: string; back: string; variant?: "outline" | "secondary"; confirm?: string }) {
  return (
    <form action={updateUser}>
      <input type="hidden" name="userId" value={user.id} />
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="back" value={back} />
      {confirm ? (
        <ConfirmButton message={confirm} size="sm" variant="outline">
          {label}
        </ConfirmButton>
      ) : (
        <Button type="submit" size="sm" variant={variant}>
          {label}
        </Button>
      )}
    </form>
  );
}

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin" || me.isBanned) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const filter = filters.some(([f]) => f === sp.filter) ? String(sp.filter) : "all";
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    p_search: q || null,
    p_filter: filter,
    p_limit: PAGE,
    p_offset: (page - 1) * PAGE,
  });
  const users = (data ?? []) as U[];
  const total = users[0]?.total_count ?? 0;
  const back = `?${new URLSearchParams({ ...(q && { q }), filter, page: String(page) }).toString()}`;
  const done = typeof sp.done === "string" ? doneText[sp.done] : undefined;

  return (
    <div className="space-y-6">
      {done && <FormAlert tone="success">{done}</FormAlert>}
      {sp.error === "self" && <FormAlert>You cannot suspend yourself or remove your own admin role.</FormAlert>}
      {sp.error === "1" && <FormAlert>That did not work. Please refresh and try again.</FormAlert>}
      {error && (
        <FormAlert>
          Could not load users. Has the Stage 10 database update (admin_tools.sql) been run in Supabase?
        </FormAlert>
      )}

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row" role="search">
        <label className="sr-only" htmlFor="q">Search users</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by name or email" className={`${inputClasses} flex-1`} />
        <label className="sr-only" htmlFor="filter">Show</label>
        <select id="filter" name="filter" defaultValue={filter} className={adminSelectClasses}>
          {filters.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <Button type="submit">Search</Button>
      </form>

      <p className="text-sm text-muted">{total} {total === 1 ? "person" : "people"} found</p>

      {users.length === 0 ? (
        <EmptyState title="No users found" description="Try a different name, email or filter." />
      ) : (
        <ul className="space-y-3">
          {users.map((u) => (
            <li key={u.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    <span className="truncate">{u.full_name || "(no name)"}</span>
                    <Badge>{u.role === "admin" ? "Admin" : u.role === "seller" ? "Seller" : "Buyer"}</Badge>
                    {u.is_verified_seller && (
                      <Badge tone="green"><BadgeCheckIcon width={14} height={14} /> Verified</Badge>
                    )}
                    {u.is_banned && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">Suspended</span>}
                    {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
                  </p>
                  <p className="mt-1 break-all text-sm text-muted">{u.email}</p>
                  <p className="mt-1 text-xs text-muted">
                    Joined {date(u.created_at)} · Last login {date(u.last_sign_in_at)} · {u.ads_count} ads
                  </p>
                </div>
                {u.id !== me.id && (
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {u.role === "seller" &&
                      (u.is_verified_seller ? (
                        <OpButton user={u} op="unverify" label="Remove verified" back={back} />
                      ) : (
                        <OpButton user={u} op="verify" label="Verify seller" back={back} variant="secondary" />
                      ))}
                    {u.role === "buyer" && <OpButton user={u} op="make-seller" label="Make seller" back={back} />}
                    {u.role !== "admin" && (
                      <OpButton user={u} op="make-admin" label="Make admin" back={back}
                        confirm={`Make ${u.full_name || u.email} an administrator? They will be able to approve ads, see all payments and manage users.`} />
                    )}
                    {u.role === "admin" && (
                      <OpButton user={u} op="make-buyer" label="Remove admin" back={back}
                        confirm="Remove admin rights from this person?" />
                    )}
                    {u.is_banned ? (
                      <OpButton user={u} op="unban" label="Restore account" back={back} />
                    ) : (
                      <OpButton user={u} op="ban" label="Suspend" back={back}
                        confirm={`Suspend ${u.full_name || u.email}? Their live ads will be taken down and they cannot post ads or send messages.`} />
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {total > PAGE && (
        <div className="flex justify-between">
          {page > 1 ? (
            <Link className="font-semibold text-accent-600" href={`?${new URLSearchParams({ ...(q && { q }), filter, page: String(page - 1) })}`}>← Previous</Link>
          ) : <span />}
          {page * PAGE < total && (
            <Link className="font-semibold text-accent-600" href={`?${new URLSearchParams({ ...(q && { q }), filter, page: String(page + 1) })}`}>Next →</Link>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <PageHeader title="Users" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Users" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/users" />
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Users searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
