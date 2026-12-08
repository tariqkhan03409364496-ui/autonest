import Link from "next/link";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/ads", label: "Review ads" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/support", label: "Support inbox" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/packages", label: "Package prices" },
  { href: "/admin/catalog", label: "Brands and models" },
] as const;

/** Admin section tabs. Scrolls sideways on small phones instead of wrapping. */
export function AdminNav({ active }: { active: (typeof links)[number]["href"] }) {
  return (
    <nav aria-label="Admin sections" className="-mx-4 mb-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={l.href === active ? "page" : undefined}
              className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                l.href === active
                  ? "bg-navy-900 text-white ring-navy-900"
                  : "bg-white text-ink ring-slate-200 hover:ring-accent-500"
              }`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const adminSelectClasses =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30";
