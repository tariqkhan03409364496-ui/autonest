import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { BadgeCheckIcon, BellIcon, CarIcon, UserIcon, ChatIcon, SearchIcon, ShieldCheckIcon, StarIcon, TagIcon } from "@/components/ui/icons";
import { becomeSeller } from "@/lib/auth/actions";
import { firstName, getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { getActivePackages } from "@/lib/contact/state";
import { getUnreadCount } from "@/lib/data/notifications";
import { getConversations } from "@/lib/data/messages";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

const roleLabels = { buyer: "Buyer", seller: "Seller", admin: "Administrator" } as const;

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  welcome: { tone: "success", text: "Welcome to AutoNest! Your email is confirmed and you are logged in." },
  password: { tone: "success", text: "Your new password has been saved." },
  seller: { tone: "success", text: "Your account can now post ads. You can still buy cars too." },
  "seller-failed": { tone: "error", text: "We could not switch your account to a seller account. Please try again." },
};

function pickNotice(sp: Record<string, string | string[] | undefined>) {
  if (sp.welcome) return notices.welcome;
  if (sp.password === "updated") return notices.password;
  if (sp.seller === "1") return notices.seller;
  if (sp.seller === "failed") return notices["seller-failed"];
  return null;
}

function NextSteps({ user }: { user: CurrentUser }) {
  const canSell = user.role === "seller" || user.role === "admin";
  const steps = [
    { icon: SearchIcon, title: "Browse cars", text: "Search approved ads by brand, city and budget.", href: "/cars", cta: "Buy cars" },
    { icon: ChatIcon, title: "Messages", text: "Chat with buyers and sellers. Buy a package to contact sellers.", href: "/dashboard/messages", cta: "Open messages" },
    canSell
      ? { icon: TagIcon, title: "Post an ad", text: "Add photos and details. Our team reviews every ad.", href: "/sell", cta: "Post an ad" }
      : { icon: StarIcon, title: "Saved cars", text: "Tap the heart on any ad to save it here.", href: "/dashboard/saved", cta: "My saved cars" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {steps.map(({ icon: Icon, title, text, href, cta }) => (
        <div key={title} className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <Icon width={24} height={24} className="text-accent-600" />
          <h3 className="mt-3 font-semibold text-ink">{title}</h3>
          <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{text}</p>
          <Link href={href} className="mt-4 text-sm font-semibold text-accent-600 hover:underline">
            {cta} →
          </Link>
        </div>
      ))}
    </div>
  );
}

type Stat = { label: string; value: string | number; href: string };

async function Stats({ user }: { user: CurrentUser }) {
  const canSell = user.role === "seller" || user.role === "admin";
  const supabase = await createClient();
  const [chats, unreadNotes, packages, saved, ads] = await Promise.all([
    getConversations(user.id),
    getUnreadCount(user.id),
    getActivePackages(),
    supabase.from("favourites").select("car_id", { count: "exact", head: true }).eq("user_id", user.id),
    canSell
      ? supabase.from("cars").select("id, status, views_count").eq("seller_id", user.id)
      : Promise.resolve({ data: [] as { id: string; status: string; views_count: number }[] }),
  ]);
  const unreadMessages = chats.reduce((n, c) => n + c.unread, 0);
  const myAds = ads.data ?? [];
  const stats: Stat[] = canSell
    ? [
        { label: "Live ads", value: myAds.filter((a) => a.status === "approved").length, href: "/dashboard/listings" },
        { label: "Waiting for review", value: myAds.filter((a) => a.status === "pending_review").length, href: "/dashboard/listings" },
        { label: "Total ad views", value: myAds.reduce((n, a) => n + (a.views_count ?? 0), 0), href: "/dashboard/listings" },
        { label: "Buyer chats", value: chats.filter((c) => c.role === "seller").length, href: "/dashboard/enquiries" },
        { label: "Unread messages", value: unreadMessages, href: "/dashboard/messages" },
        { label: "New notifications", value: unreadNotes, href: "/dashboard/notifications" },
      ]
    : [
        { label: "Saved cars", value: saved.count ?? 0, href: "/dashboard/saved" },
        { label: "Active packages", value: packages.length, href: "/dashboard/payments" },
        { label: "Chats", value: chats.length, href: "/dashboard/messages" },
        { label: "Unread messages", value: unreadMessages, href: "/dashboard/messages" },
        { label: "New notifications", value: unreadNotes, href: "/dashboard/notifications" },
      ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => (
        <Link
          key={s.label}
          href={s.href}
          className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition hover:ring-accent-500"
        >
          <span className="block text-2xl font-bold text-ink">{s.value}</span>
          <span className="mt-1 block text-xs leading-tight text-muted">{s.label}</span>
        </Link>
      ))}
    </div>
  );
}

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const notice = pickNotice(await searchParams);

  return (
    <div className="space-y-8">
      {notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}
      {user.isBanned && (
        <FormAlert>
          This account is suspended, so you cannot post ads or send messages.{" "}
          <Link href="/contact" className="underline">
            Contact support
          </Link>
        </FormAlert>
      )}

      <section aria-labelledby="account-title" className="rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xl font-bold text-accent-400">
              {firstName(user).charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 id="account-title" className="truncate text-xl font-bold text-ink">
                {user.fullName || firstName(user)}
              </h2>
              <p className="truncate text-sm text-muted">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge>{roleLabels[user.role]}</Badge>
                {user.isVerifiedSeller && (
                  <Badge tone="green">
                    <BadgeCheckIcon width={14} height={14} /> Verified seller
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            {user.role === "admin" && (
              <ButtonLink href="/admin" variant="secondary">
                <ShieldCheckIcon width={18} height={18} /> Admin panel
              </ButtonLink>
            )}
            {user.role !== "buyer" && (
              <ButtonLink href="/dashboard/listings" variant="outline">
                <TagIcon width={18} height={18} /> My ads
              </ButtonLink>
            )}
            {user.role !== "buyer" && (
              <ButtonLink href="/dashboard/enquiries" variant="outline">
                <ChatIcon width={18} height={18} /> Enquiries
              </ButtonLink>
            )}
            {user.role === "buyer" && (
              <form action={becomeSeller}>
                <Button type="submit" variant="outline" className="w-full">
                  <CarIcon width={18} height={18} /> I also want to sell
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="stats-title">
        <h2 id="stats-title" className="mb-4 text-lg font-bold text-ink">
          At a glance
        </h2>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
          <Stats user={user} />
        </Suspense>
      </section>

      <section aria-labelledby="next-title">
        <h2 id="next-title" className="mb-4 text-lg font-bold text-ink">
          What would you like to do?
        </h2>
        <NextSteps user={user} />
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/dashboard/profile" variant="outline">
          <UserIcon width={18} height={18} /> Edit my profile
        </ButtonLink>
        <ButtonLink href="/dashboard/notifications" variant="outline">
          <BellIcon width={18} height={18} /> Notifications
        </ButtonLink>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <div className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <PageHeader title="My dashboard" breadcrumb={[{ label: "Dashboard" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense fallback={<DashboardSkeleton />}>
            <DashboardContent searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
