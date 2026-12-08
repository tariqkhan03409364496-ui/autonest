import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

/** Page links that keep all current filters. */
export function Pagination({
  page,
  pages,
  params,
}: {
  page: number;
  pages: number;
  params: Record<string, string | string[] | undefined>;
}) {
  if (pages <= 1) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k === "page" || v === undefined) continue;
      const val = Array.isArray(v) ? v[0] : v;
      if (val) sp.set(k, val);
    }
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `/cars?${qs}` : "/cars";
  };

  const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const list = [...nums].sort((a, b) => a - b);
  const base = "flex h-10 min-w-10 items-center justify-center rounded-lg px-3 text-sm font-semibold";

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${base} text-ink hover:bg-slate-100`} aria-label="Previous page">
          <ChevronLeftIcon width={18} height={18} />
        </Link>
      ) : null}
      {list.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - list[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Link
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={`${base} text-ink hover:bg-slate-100 aria-[current=page]:bg-navy-900 aria-[current=page]:text-white`}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} className={`${base} text-ink hover:bg-slate-100`} aria-label="Next page">
          <ChevronRightIcon width={18} height={18} />
        </Link>
      ) : null}
    </nav>
  );
}
