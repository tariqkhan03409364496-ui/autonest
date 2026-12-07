import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}
      aria-label="AutoNest home"
    >
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-lg bg-accent-500 text-navy-950"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15 12 6l8 9" />
          <path d="M8 15v3h8v-3" />
        </svg>
      </span>
      <span>
        Auto<span className="text-accent-500">Nest</span>
      </span>
    </Link>
  );
}
