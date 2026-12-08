import Link from "next/link";
import { Container } from "@/components/ui/container";
import { BadgeCheckIcon, LockIcon, ShieldCheckIcon } from "@/components/ui/icons";

const points = [
  { icon: ShieldCheckIcon, text: "Every ad is checked by our team before it goes live." },
  { icon: LockIcon, text: "Seller phone numbers stay private until you unlock them." },
  { icon: BadgeCheckIcon, text: "Look for the Verified badge on trusted sellers." },
];

/** Two-column layout for log in / sign up pages. The left panel hides on phones. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="bg-surface">
      <Container className="py-10 sm:py-16">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200 lg:grid-cols-[2fr_3fr]">
          <aside className="relative hidden bg-navy-900 p-10 text-white lg:flex lg:flex-col">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent-500/20 blur-3xl"
            />
            <p className="text-sm font-semibold uppercase tracking-wider text-accent-400">AutoNest</p>
            <p className="mt-3 font-display text-2xl font-bold leading-snug">
              Pakistan&rsquo;s safer way to buy and sell cars.
            </p>
            <ul className="mt-8 space-y-5">
              {points.map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                  <Icon width={20} height={20} className="mt-0.5 shrink-0 text-accent-400" />
                  {text}
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-10 text-xs text-slate-400">
              Need help?{" "}
              <Link href="/contact" className="font-semibold text-white underline-offset-2 hover:underline">
                Contact support
              </Link>
            </p>
          </aside>

          <div className="p-6 sm:p-10">
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
            {description && <div className="mt-2 text-sm leading-relaxed text-muted">{description}</div>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 border-t border-slate-100 pt-6 text-sm text-muted">{footer}</div>}
          </div>
        </div>
      </Container>
    </div>
  );
}

export function FormSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-5" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <div className="mb-2 h-4 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ))}
      <div className="h-12 animate-pulse rounded-xl bg-slate-200" />
    </div>
  );
}
