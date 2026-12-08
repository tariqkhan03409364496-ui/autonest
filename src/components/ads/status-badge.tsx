const styles: Record<string, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  pending_review: { label: "Waiting for review", className: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
  approved: { label: "Live", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  rejected: { label: "Needs changes", className: "bg-red-50 text-red-700 ring-1 ring-red-200" },
  sold: { label: "Sold", className: "bg-navy-900 text-white" },
  expired: { label: "Expired", className: "bg-slate-100 text-slate-600" },
};

export function AdStatusBadge({ status }: { status: string }) {
  const s = styles[status] ?? styles.draft;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.className}`}>{s.label}</span>
  );
}
