import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ChatIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getConversations } from "@/lib/data/messages";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

function when(iso: string) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString("en-PK", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short" });
}

async function Inbox() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/messages");
  const convs = await getConversations(user.id);

  if (convs.length === 0) {
    return (
      <EmptyState
        icon={<ChatIcon width={24} height={24} />}
        title="No messages yet"
        description="When you message a seller, or a buyer messages you about your car, the chat appears here."
        action={<ButtonLink href="/cars">Browse cars</ButtonLink>}
      />
    );
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
      {convs.map((c) => (
        <li key={c.id}>
          <Link href={`/dashboard/messages/${c.id}`} className="flex gap-4 px-5 py-4 hover:bg-slate-50">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-accent-400">
              {c.otherName.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className={`truncate text-ink ${c.unread ? "font-bold" : "font-semibold"}`}>{c.otherName}</span>
                <span className="shrink-0 text-xs text-muted">{when(c.lastMessage?.createdAt ?? c.lastMessageAt)}</span>
              </span>
              <span className="block truncate text-xs text-muted">
                {c.role === "buyer" ? "Seller" : "Buyer"} · {c.carTitle ?? "Ad no longer available"}
              </span>
              <span className="mt-1 flex items-center justify-between gap-3">
                <span className={`truncate text-sm ${c.unread ? "font-semibold text-ink" : "text-muted"}`}>
                  {c.lastMessage ? `${c.lastMessage.mine ? "You: " : ""}${c.lastMessage.body}` : "No messages yet"}
                </span>
                {c.unread > 0 && (
                  <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent-500 px-1.5 text-xs font-bold text-navy-950">
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function MessagesPage() {
  return (
    <>
      <PageHeader title="Messages" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Messages" }]} />
      <div className="bg-surface">
        <Container size="3xl" className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Inbox />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
