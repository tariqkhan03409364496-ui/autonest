import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "./container";

type Tone = "white" | "surface" | "navy";

const tones: Record<Tone, string> = {
  white: "bg-white text-ink",
  surface: "bg-surface text-ink",
  navy: "bg-navy-900 text-white",
};

/** One homepage band with consistent vertical spacing. */
export function Section({
  tone = "white",
  className = "",
  children,
  ...props
}: { tone?: Tone; className?: string; children: ReactNode; "aria-labelledby"?: string }) {
  return (
    <section className={`py-12 sm:py-16 lg:py-20 ${tones[tone]} ${className}`} {...props}>
      <Container>{children}</Container>
    </section>
  );
}

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  action,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-sm font-semibold uppercase tracking-wider text-accent-600">{eyebrow}</p>
        )}
        <h2 id={id} className="mt-1 text-2xl font-bold sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-2 text-base leading-relaxed opacity-75">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent-600 hover:text-accent-500"
        >
          {action.label}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      )}
    </div>
  );
}
