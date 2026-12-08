"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { mainNav } from "@/config/site";
import { AccountMenu, MobileAccountLinks, type NavAccount } from "./account-menu";
import { NotificationBell } from "./notification-bell";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop links, account buttons, and the mobile menu. */
export function SiteNav({ account }: { account: NavAccount }) {
  const pathname = usePathname();
  // The menu remembers the page it was opened on, so it closes by itself
  // after navigating to another page.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <nav aria-label="Main" className="hidden lg:block">
        <ul className="flex items-center gap-1">
          {mainNav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white aria-[current=page]:text-accent-400"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="hidden items-center gap-2 lg:flex">
        {account.state === "user" ? (
          <>
            <NotificationBell unread={account.unread} />
            <AccountMenu account={account} />
          </>
        ) : account.state === "guest" ? (
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 hover:text-white"
          >
            Log in
          </Link>
        ) : (
          <span aria-hidden className="h-9 w-20 animate-pulse rounded-lg bg-white/10" />
        )}
        <Link href="/sell" className={buttonClasses({ size: "sm" })}>
          Post an Ad
        </Link>
      </div>

      {account.state === "user" && (
        <div className="ml-auto lg:hidden">
          <NotificationBell unread={account.unread} />
        </div>
      )}
      <button
        type="button"
        className="-mr-2 flex size-11 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
      >
        {open ? <CloseIcon width={24} height={24} /> : <MenuIcon width={24} height={24} />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-t border-white/10 bg-navy-900 shadow-2xl lg:hidden"
        >
          <nav aria-label="Mobile" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
            <ul className="flex flex-col">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className="block rounded-lg px-3 py-3 text-base font-medium text-slate-200 hover:bg-white/5 aria-[current=page]:text-accent-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            {account.state === "user" ? (
              <>
                <MobileAccountLinks account={account} />
                <Link href="/sell" className={buttonClasses({ className: "mt-3 w-full" })}>
                  Post an Ad
                </Link>
              </>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                <Link href="/login" className={buttonClasses({ variant: "outline-light" })}>
                  Log in
                </Link>
                <Link href="/sell" className={buttonClasses()}>
                  Post an Ad
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
