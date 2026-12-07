import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

// System check page: confirms the website can reach Supabase and that the
// security rules block what they should. Shows counts and yes/no answers only,
// never private data.

export const metadata: Metadata = {
  title: "System status",
  robots: { index: false, follow: false },
};

type Check = { label: string; ok: boolean; detail: string };

const PERMISSION_DENIED = "42501";

async function runChecks(): Promise<Check[]> {
  await connection(); // always run fresh, never cache

  const db = createPublicClient();
  const checks: Check[] = [];

  const count = async (table: string, label: string) => {
    const { count, error } = await db.from(table).select("*", { count: "exact", head: true });
    checks.push(
      error
        ? { label, ok: false, detail: error.message }
        : { label, ok: (count ?? 0) > 0, detail: `${count ?? 0} found` },
    );
  };

  await count("brands", "Database connection (car brands)");
  await count("models", "Car models");
  await count("cities", "Cities");
  await count("categories", "Categories");
  await count("communication_packages", "Contact packages");

  const blocked = async (table: string, label: string) => {
    const { error } = await db.from(table).select("*").limit(1);
    checks.push({
      label,
      ok: error?.code === PERMISSION_DENIED,
      detail:
        error?.code === PERMISSION_DENIED
          ? "Blocked for visitors, as it should be"
          : error
            ? `Unexpected error: ${error.message}`
            : "NOT blocked. Check the security rules!",
    });
  };

  await blocked("profiles", "Private profiles are protected");
  await blocked("seller_contacts", "Seller phone numbers are protected");
  await blocked("payments", "Payments are protected");

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("payments").select("id", { count: "exact", head: true });
    checks.push({
      label: "Server secret key",
      ok: !error,
      detail: error ? error.message : "Working (server only)",
    });
  } catch (e) {
    checks.push({
      label: "Server secret key",
      ok: false,
      detail: e instanceof Error ? e.message : "Not configured",
    });
  }

  return checks;
}

async function CheckList() {
  const checks = await runChecks();
  const allOk = checks.every((c) => c.ok);

  return (
    <>
      <p
        className={`mt-6 rounded-xl px-4 py-3 text-sm font-medium ${
          allOk ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"
        }`}
      >
        {allOk ? "All systems working." : "Some checks failed. See the details below."}
      </p>
      <ul className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10 bg-navy-800">
        {checks.map((check) => (
          <li key={check.label} className="flex items-start gap-4 px-5 py-4">
            <span
              aria-hidden
              className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                check.ok ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
              }`}
            >
              {check.ok ? "✓" : "✕"}
            </span>
            <div className="min-w-0">
              <p className="font-medium">
                <span className="sr-only">{check.ok ? "Passed: " : "Failed: "}</span>
                {check.label}
              </p>
              <p className="mt-0.5 break-words text-sm text-slate-400">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function CheckListSkeleton() {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Running checks">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-navy-800" />
      ))}
    </div>
  );
}

export default function StatusPage() {
  return (
    <main className="flex-1 bg-navy-900 text-white">
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <Link href="/" className="font-display text-xl font-bold">
          Auto<span className="text-accent-500">Nest</span>
        </Link>
        <h1 className="mt-8 text-3xl font-bold">System status</h1>
        <p className="mt-2 text-slate-400">
          Checks that the website can reach the database and that private data is protected.
        </p>
        <Suspense fallback={<CheckListSkeleton />}>
          <CheckList />
        </Suspense>
      </div>
    </main>
  );
}
