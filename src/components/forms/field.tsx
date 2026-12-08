export const inputClasses =
  "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-ink placeholder:text-slate-400 transition-colors focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30 aria-[invalid=true]:border-red-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

/** Label + input + hint/error, with the right accessibility links. */
export function Field({
  label,
  name,
  error,
  hint,
  action,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  /** Small link shown on the right of the label, e.g. "Forgot password?" */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={name} className="block text-sm font-semibold text-ink">
          {label}
        </label>
        {action}
      </div>
      {children}
      {hint && !error && (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** Spread on an input: marks it invalid and links the error message. */
export function invalidProps(name: string, error?: string, hint?: boolean) {
  if (error) return { "aria-invalid": true as const, "aria-describedby": `${name}-error` };
  return hint ? { "aria-describedby": `${name}-hint` } : {};
}

export function FormAlert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error: "bg-red-50 text-red-700",
    success: "bg-emerald-50 text-emerald-800",
    info: "bg-sky-50 text-sky-800",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-medium ${styles}`}>
      {children}
    </div>
  );
}
