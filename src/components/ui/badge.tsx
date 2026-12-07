import type { ReactNode } from "react";

type Tone = "accent" | "navy" | "green" | "neutral";

const tones: Record<Tone, string> = {
  accent: "bg-accent-500 text-navy-950",
  navy: "bg-navy-900/85 text-white",
  green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  neutral: "bg-slate-100 text-slate-700",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
