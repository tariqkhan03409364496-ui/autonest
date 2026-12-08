"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BellIcon, ChatIcon, ChevronDownIcon, GridIcon, HeartIcon, LockIcon, LogoutIcon, ShieldCheckIcon, TagIcon, UserIcon } from "@/components/ui/icons";
import { logout } from "@/lib/auth/actions";

export type NavAccount =
  | { state: "loading" }
  | { state: "guest" }
  | { state: "user"; name: string; email: string; isAdmin: boolean; unread: number };

const itemClasses =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-slate-100";

/** Desktop "account" button with a small dropdown. */
export function AccountMenu({ account }: { account: Extract<NavAccount, { state: "user" }> }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenOn(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpenOn(open ? null : pathname)}
        className="flex h-9 max-w-48 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 hover:text-white"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-500 text-xs font-bold text-navy-950">
          {account.name.charAt(0).toUpperCase()}
        </span>
        <span className="truncate">{account.name}</span>
        <ChevronDownIcon width={16} height={16} className="shrink-0" />
      </button>

      {open && (
        <div
          id="account-menu"
          className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-white p-2 text-ink shadow-2xl ring-1 ring-slate-200"
        >
          <p className="truncate px-3 pb-2 pt-1 text-xs text-muted">{account.email}</p>
          <Link href="/dashboard" className={itemClasses}>
            <GridIcon width={18} height={18} className="text-muted" /> My dashboard
          </Link>
          <Link href="/dashboard/profile" className={itemClasses}>
            <UserIcon width={18} height={18} className="text-muted" /> My profile
          </Link>
          <Link href="/dashboard/notifications" className={itemClasses}>
            <BellIcon width={18} height={18} className="text-muted" /> Notifications
          </Link>
          <Link href="/dashboard/listings" className={itemClasses}>
            <TagIcon width={18} height={18} className="text-muted" /> My ads
          </Link>
          <Link href="/dashboard/messages" className={itemClasses}>
            <ChatIcon width={18} height={18} className="text-muted" /> Messages
          </Link>
          <Link href="/dashboard/saved" className={itemClasses}>
            <HeartIcon width={18} height={18} className="text-muted" /> Saved cars
          </Link>
          <Link href="/dashboard/payments" className={itemClasses}>
            <LockIcon width={18} height={18} className="text-muted" /> Packages and payments
          </Link>
          {account.isAdmin && (
            <Link href="/admin" className={itemClasses}>
              <ShieldCheckIcon width={18} height={18} className="text-muted" /> Admin panel
            </Link>
          )}
          <form action={logout} className="mt-1 border-t border-slate-100 pt-1">
            <button type="submit" className={itemClasses}>
              <LogoutIcon width={18} height={18} className="text-muted" /> Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Links for the account area inside the mobile menu. */
export function MobileAccountLinks({ account }: { account: Extract<NavAccount, { state: "user" }> }) {
  const row = "flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium text-slate-200 hover:bg-white/5";
  return (
    <div className="mt-4 border-t border-white/10 pt-4">
      <p className="flex items-center gap-2 px-3 pb-2 text-sm text-slate-400">
        <UserIcon width={16} height={16} />
        <span className="truncate">{account.email}</span>
      </p>
      <Link href="/dashboard" className={row}>
        <GridIcon width={20} height={20} /> My dashboard
      </Link>
      <Link href="/dashboard/profile" className={row}>
        <UserIcon width={20} height={20} /> My profile
      </Link>
      <Link href="/dashboard/notifications" className={row}>
        <BellIcon width={20} height={20} /> Notifications
      </Link>
      <Link href="/dashboard/listings" className={row}>
        <TagIcon width={20} height={20} /> My ads
      </Link>
      <Link href="/dashboard/messages" className={row}>
        <ChatIcon width={20} height={20} /> Messages
      </Link>
      <Link href="/dashboard/saved" className={row}>
        <HeartIcon width={20} height={20} /> Saved cars
      </Link>
      <Link href="/dashboard/payments" className={row}>
        <LockIcon width={20} height={20} /> Packages and payments
      </Link>
      {account.isAdmin && (
        <Link href="/admin" className={row}>
          <ShieldCheckIcon width={20} height={20} /> Admin panel
        </Link>
      )}
      <form action={logout}>
        <button type="submit" className={`${row} w-full text-left`}>
          <LogoutIcon width={20} height={20} /> Log out
        </button>
      </form>
    </div>
  );
}
