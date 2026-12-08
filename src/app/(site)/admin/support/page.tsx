import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, adminSelectClasses } from "@/components/admin/admin-nav";
import { ConfirmButton } from "@/components/ads/confirm-button";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { takeDownAd, updateSupport } from "@/lib/admin/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Support inbox", robots: { index: false } };

const statuses = [
  ["open", "New and in progress"],
  ["new", "New"],
  ["in_progress", "In progress"],
  ["resolved", "Resolved"],
  ["spam", "Spam"],
  ["all", "All"],
] as const;

const topics: Record<string, string> = {
  general: "General",
  advertisement: "Advertisement",
  payment: "Payment",
  fraud: "Fraud report",
  technical: "Technical",
  other: "Other",
};

type Msg = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  subject: string;
  message: string;
  car_ref: string | null;
  status: "new" | "in_progress" | "resolved" | "spam";
  admin_note: string | null;
  created_at: string;
};

const textarea =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30";

const uuidIn = (s: string | null) => s?.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0]?.toLowerCase() ?? null;

async function Inbox({ searchParams }: { searchParams: PageProps<"/admin/support">["searchParams"] }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin" || me.isBanned) notFound();
  const sp = await searchParams;
  const status = statuses.some(([s]) => s === sp.status) ? String(sp.status) : "open";
  const topic = typeof sp.topic === "string" && sp.topic in topics ? sp.topic : "";

  const supabase = await createClient();
  let query = supabase
    .from("support_messages")
    .select("id, name, email, phone, topic, subject, message, car_ref, status, admin_note, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status === "open") query = query.in("status", ["new", "in_progress"]);
  else if (status !== "all") query = query.eq("status", status);
  if (topic) query = query.eq("topic", topic);
  const { data, error } = await query;
  const messages = (data ?? []) as Msg[];

  // Ads mentioned in reports, so the admin can see and remove them here.
  const carIds = [...new Set(messages.map((m) => uuidIn(m.car_ref)).filter(Boolean))] as string[];
  const { data: cars } = carIds.length
    ? await supabase.from("cars").select("id, title, status").in("id", carIds)
    : { data: [] as { id: string; title: string; status: string }[] };
  const carById = new Map((cars ?? []).map((c) => [c.id, c]));
  const back = `?${new URLSearchParams({ status, ...(topic && { topic }) })}`;

  return (
    <div className="space-y-6">
      {sp.done === "saved" && <FormAlert tone="success">Saved.</FormAlert>}
      {sp.done === "removed" && <FormAlert tone="success">The ad was taken down. The seller can see your reason.</FormAlert>}
      {sp.error === "reason" && <FormAlert>Please write a reason of at least 5 characters for the seller.</FormAlert>}
      {(sp.error === "1" || error) && <FormAlert>Something went wrong. Please refresh and try again.</FormAlert>}

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row">
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${adminSelectClasses} flex-1`}>
          {statuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="sr-only" htmlFor="topic">Topic</label>
        <select id="topic" name="topic" defaultValue={topic} className={`${adminSelectClasses} flex-1`}>
          <option value="">All topics</option>
          {Object.entries(topics).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <Button type="submit">Show</Button>
      </form>

      {messages.length === 0 ? (
        <EmptyState title="Inbox is clear" description="No messages match this filter." />
      ) : (
        <ul className="space-y-4">
          {messages.map((m) => {
            const carId = uuidIn(m.car_ref);
            const car = carId ? carById.get(carId) : undefined;
            return (
              <li key={m.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={m.topic === "fraud" ? "accent" : "neutral"}>{topics[m.topic] ?? m.topic}</Badge>
                  <Badge tone={m.status === "new" ? "navy" : "neutral"}>{m.status.replace("_", " ")}</Badge>
                  <span className="text-xs text-muted">
                    {new Date(m.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}
                  </span>
                </div>
                <h3 className="mt-3 font-semibold text-ink">{m.subject}</h3>
                <p className="mt-1 break-all text-sm text-muted">
                  {m.name} · <a className="text-accent-600 hover:underline" href={`mailto:${m.email}`}>{m.email}</a>
                  {m.phone && <> · {m.phone}</>}
                </p>
                <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink">{m.message}</p>

                {m.car_ref && (
                  <div className="mt-4 rounded-xl bg-surface p-4 text-sm">
                    <p className="font-semibold text-ink">Ad mentioned</p>
                    {car ? (
                      <p className="mt-1">
                        <Link href={`/cars/${car.id}`} className="text-accent-600 hover:underline">{car.title}</Link>{" "}
                        <span className="text-muted">({car.status.replace("_", " ")})</span>
                      </p>
                    ) : (
                      <p className="mt-1 break-all text-muted">{m.car_ref} (no matching ad found)</p>
                    )}
                    {car && (car.status === "approved" || car.status === "pending_review") && (
                      <form action={takeDownAd} className="mt-3 space-y-2">
                        <input type="hidden" name="carId" value={car.id} />
                        <input type="hidden" name="back" value={back} />
                        <label className="block text-xs font-medium text-muted" htmlFor={`reason-${m.id}`}>
                          Reason shown to the seller
                        </label>
                        <textarea id={`reason-${m.id}`} name="reason" rows={2} required minLength={5} maxLength={500} className={textarea}
                          defaultValue="Removed after a report. Please contact support." />
                        <ConfirmButton message="Take this ad off the website?" size="sm" variant="outline">
                          Take the ad down
                        </ConfirmButton>
                      </form>
                    )}
                  </div>
                )}

                <form action={updateSupport} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="back" value={back} />
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted" htmlFor={`note-${m.id}`}>Private note (only admins see it)</label>
                    <textarea id={`note-${m.id}`} name="note" rows={1} maxLength={1000} defaultValue={m.admin_note ?? ""} className={textarea} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted" htmlFor={`st-${m.id}`}>Status</label>
                    <select id={`st-${m.id}`} name="status" defaultValue={m.status} className={`${adminSelectClasses} w-full`}>
                      <option value="new">New</option>
                      <option value="in_progress">In progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="spam">Spam</option>
                    </select>
                  </div>
                  <Button type="submit" size="sm">Save</Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function AdminSupportPage({ searchParams }: PageProps<"/admin/support">) {
  return (
    <>
      <PageHeader title="Support inbox" breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Support inbox" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <AdminNav active="/admin/support" />
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Inbox searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
