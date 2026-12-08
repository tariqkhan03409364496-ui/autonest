import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { BellIcon, ChatIcon, LockIcon, ShieldCheckIcon, TagIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/data/notifications";
import { clearReadNotifications, markAllRead, openNotification } from "@/lib/notifications/actions";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

const icons: Record<string, typeof BellIcon> = {
  ad_approved: ShieldCheckIcon,
  ad_rejected: TagIcon,
  new_message: ChatIcon,
  contact_unlocked: LockIcon,
  payment_success: LockIcon,
};

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" });
}

async function List() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/notifications");
  const items = await getNotifications(user.id);
  const unread = items.filter((n) => !n.readAt).length;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<BellIcon width={24} height={24} />}
        title="No notifications"
        description="We will let you know here when your ad is approved, a buyer contacts you, or you get a message."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{unread ? `${unread} unread` : "All caught up"}</p>
        <div className="flex gap-2">
          {unread > 0 && (
            <form action={markAllRead}>
              <Button type="submit" size="sm" variant="outline">
                Mark all as read
              </Button>
            </form>
          )}
          {items.length > unread && (
            <form action={clearReadNotifications}>
              <Button type="submit" size="sm" variant="ghost">
                Clear read
              </Button>
            </form>
          )}
        </div>
      </div>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {items.map((n) => {
          const Icon = icons[n.type] ?? BellIcon;
          return (
            <li key={n.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" className={`flex w-full gap-4 px-5 py-4 text-left hover:bg-slate-50 ${n.readAt ? "" : "bg-accent-500/5"}`}>
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${n.readAt ? "bg-slate-100 text-muted" : "bg-accent-500/15 text-accent-600"}`}
                  >
                    <Icon width={20} height={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={`text-ink ${n.readAt ? "font-medium" : "font-bold"}`}>{n.title}</span>
                      <span className="shrink-0 text-xs text-muted">{ago(n.createdAt)}</span>
                    </span>
                    {n.body && <span className="mt-0.5 block break-words text-sm text-muted">{n.body}</span>}
                  </span>
                  {!n.readAt && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent-500" aria-label="Unread" />}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Notifications" }]} />
      <div className="bg-surface">
        <Container size="3xl" className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <List />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
