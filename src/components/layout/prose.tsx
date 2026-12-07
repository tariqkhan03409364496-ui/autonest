import type { ReactNode } from "react";

/** Readable long-form text (policies, about page). */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div
      className="max-w-3xl text-base leading-relaxed text-slate-700
        [&_a]:font-medium [&_a]:text-accent-600 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-accent-500
        [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink first:[&_h2]:mt-0
        [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-ink
        [&_li]:mt-2 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-6
        [&_p]:mt-4 [&_strong]:font-semibold [&_strong]:text-ink
        [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6"
    >
      {children}
    </div>
  );
}
