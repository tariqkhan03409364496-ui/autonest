import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { MenuIcon } from "@/components/ui/icons";
import { mainNav } from "@/config/site";

/** Shown for a moment while the menu loads. Same size as the real menu, so nothing jumps. */
export function NavFallback() {
  return (
    <>
      <nav aria-label="Main" className="hidden lg:block">
        <ul className="flex items-center gap-1">
          {mainNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden items-center gap-2 lg:flex">
        <span aria-hidden className="h-9 w-20 animate-pulse rounded-lg bg-white/10" />
        <Link href="/sell" className={buttonClasses({ size: "sm" })}>
          Post an Ad
        </Link>
      </div>
      <span aria-hidden className="-mr-2 flex size-11 items-center justify-center rounded-lg text-white/60 lg:hidden">
        <MenuIcon width={24} height={24} />
      </span>
    </>
  );
}
