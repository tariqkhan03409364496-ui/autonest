import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ChatIcon, LockIcon, PhoneIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getActivePackages } from "@/lib/contact/state";
import { getPackages, type ContactPackage } from "@/lib/data/packages";
import { getCarDetails } from "@/lib/data/search";
import { carHref, formatPriceExact } from "@/lib/format";
import { startCheckout } from "@/lib/payments/actions";
import { liveProviderReady, paymentMode, providerLabels, type Provider } from "@/lib/payments/config";

export const metadata: Metadata = {
  title: "Contact packages",
  description: "See seller phone numbers and chat with sellers. Pay with JazzCash, Easypaisa or card.",
};

const errors: Record<string, string> = {
  choose: "Please choose a package and a payment method.",
  failed: "We could not start your payment. Please try again in a few minutes.",
  unavailable: "Online payment is not available right now. Please try again later.",
  account: "This account cannot buy packages. Please contact support.",
  busy: "Too many payment attempts. Please wait 10 minutes and try again.",
};

function perks(p: ContactPackage) {
  return [
    p.contact_unlocks === null ? "Unlimited seller phone numbers" : `${p.contact_unlocks} seller phone ${p.contact_unlocks === 1 ? "number" : "numbers"}`,
    p.messaging_enabled ? "Chat with sellers on AutoNest" : "No chat (phone number only)",
    `Valid for ${p.validity_days} days`,
  ];
}

/**
 * Which payment methods this visitor may use right now.
 * Live mode: only gateways whose merchant keys are set in Vercel.
 * Test mode: ONLY admins (for trying the flow); everyone else sees "coming soon",
 * so nobody can get a package without paying.
 */
function availableProviders(isAdmin: boolean): Provider[] {
  const all = Object.keys(providerLabels) as Provider[];
  if (paymentMode() === "sandbox") return isAdmin ? all : [];
  return all.filter((p) => liveProviderReady(p));
}

function PackageCard({ pkg, carId, highlight, providers }: { pkg: ContactPackage; carId?: string; highlight: boolean; providers: Provider[] }) {
  return (
    <li
      className={`relative flex flex-col rounded-2xl bg-white p-6 ring-1 sm:p-7 ${highlight ? "ring-2 ring-accent-500" : "ring-slate-200"}`}
    >
      {highlight && (
        <span className="absolute -top-3 left-6 rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-navy-950">Most popular</span>
      )}
      <h2 className="text-lg font-bold text-ink">{pkg.name}</h2>
      <p className="mt-1 text-sm text-muted">{pkg.description}</p>
      <p className="mt-5 font-display text-4xl font-extrabold text-ink">
        <span className="text-lg font-bold text-muted">PKR </span>
        {pkg.price.toLocaleString("en-PK")}
      </p>
      <ul className="mt-5 space-y-2.5 text-sm">
        {perks(pkg).map((t) => (
          <li key={t} className="flex gap-2 text-ink">
            <ShieldCheckIcon width={18} height={18} className="mt-0.5 shrink-0 text-accent-600" />
            {t}
          </li>
        ))}
      </ul>

      {providers.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col justify-end gap-3 border-t border-slate-100 pt-5">
          <Button type="button" size="lg" variant="outline" disabled className="w-full">
            Coming soon
          </Button>
        </div>
      ) : (
      <form action={startCheckout} className="mt-6 flex flex-1 flex-col justify-end gap-3 border-t border-slate-100 pt-5">
        <input type="hidden" name="packageCode" value={pkg.code} />
        {carId && <input type="hidden" name="carId" value={carId} />}
        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Pay with</legend>
          <div className="grid gap-2">
            {providers.map((p, i) => (
              <label
                key={p}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-ink has-checked:border-accent-500 has-checked:bg-accent-500/5"
              >
                <input type="radio" name="provider" value={p} defaultChecked={i === 0} className="accent-accent-500" />
                {providerLabels[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" size="lg" variant={highlight ? "primary" : "secondary"} className="w-full">
          Buy {pkg.name} · {formatPriceExact(pkg.price)}
        </Button>
      </form>
      )}
    </li>
  );
}

async function PackagesContent({ searchParams }: { searchParams: PageProps<"/packages">["searchParams"] }) {
  const sp = await searchParams;
  const carParam = typeof sp.car === "string" && /^[0-9a-f-]{36}$/.test(sp.car) ? sp.car : undefined;
  const [packages, user, active, car] = await Promise.all([
    getPackages(),
    getCurrentUser(),
    getActivePackages(),
    carParam ? getCarDetails(carParam) : Promise.resolve(null),
  ]);
  const error = typeof sp.error === "string" ? errors[sp.error] : undefined;
  const needMessaging = sp.need === "messaging";
  const isAdmin = user?.role === "admin" && !user.isBanned;
  const providers = availableProviders(isAdmin);

  return (
    <div className="space-y-8">
      {paymentMode() === "sandbox" && isAdmin && (
        <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p className="font-bold">ADMIN ONLY: test mode, no real money.</p>
          <p className="mt-1">Only administrators see this and can buy test packages. Visitors see &quot;Coming soon&quot;.</p>
        </div>
      )}
      {providers.length === 0 && (
        <FormAlert tone="info">
          Online payment with JazzCash, Easypaisa and cards is being switched on. You will be able to buy a package
          here very soon. Thank you for your patience.
        </FormAlert>
      )}
      {error && <FormAlert>{error}</FormAlert>}

      {car && (
        <FormAlert tone="info">
          {needMessaging ? "To chat with the seller of " : "To see the phone number for "}
          <Link href={carHref(car)} className="font-semibold underline">
            {car.title}
          </Link>
          {needMessaging ? ", choose a package that includes chat." : ", choose a package below. After paying you will go straight back to the ad."}
        </FormAlert>
      )}

      {active.length > 0 && (
        <section className="rounded-2xl bg-navy-900 p-6 text-white">
          <h2 className="font-semibold">Your active packages</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {active.map((p) => (
              <li key={p.id} className="rounded-xl bg-white/5 p-4 text-sm">
                <p className="font-semibold text-accent-400">{p.name}</p>
                <p className="mt-1 text-slate-300">
                  {p.unlocksLeft === null ? "Unlimited numbers" : `${p.unlocksLeft} ${p.unlocksLeft === 1 ? "number" : "numbers"} left`}
                  {p.messaging ? " · Chat included" : ""} · Until{" "}
                  {new Date(p.expiresAt).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="grid gap-6 lg:grid-cols-3">
        {packages.map((p) => (
          <PackageCard key={p.id} pkg={p} carId={carParam} highlight={p.code === "standard"} providers={providers} />
        ))}
      </ul>

      {!user && (
        <p className="text-center text-sm text-muted">
          You will be asked to log in or create a free account before paying.
        </p>
      )}
    </div>
  );
}

const why = [
  { icon: LockIcon, title: "Fewer fake buyers", text: "Sellers get calls only from people who are serious about buying." },
  { icon: PhoneIcon, title: "Direct contact", text: "See the seller's mobile and WhatsApp number straight away." },
  { icon: ChatIcon, title: "Safe chat", text: "Standard and Premium let you chat on AutoNest without sharing your number." },
];

export default function PackagesPage({ searchParams }: PageProps<"/packages">) {
  return (
    <>
      <PageHeader
        title="Contact packages"
        description="Seller phone numbers are private. Choose a package to see numbers and chat with sellers."
        breadcrumb={[{ label: "Packages" }]}
      />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <PackagesContent searchParams={searchParams} />
          </Suspense>
          <ul className="mt-12 grid gap-4 sm:grid-cols-3">
            {why.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                <Icon width={24} height={24} className="text-accent-600" />
                <p className="mt-3 font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center text-sm text-muted">
            Questions about payments? Read our{" "}
            <Link href="/refund-policy" className="font-semibold text-ink underline-offset-2 hover:underline">
              refund policy
            </Link>{" "}
            or{" "}
            <Link href="/contact?topic=payment" className="font-semibold text-ink underline-offset-2 hover:underline">
              contact support
            </Link>
            .
          </p>
        </Container>
      </div>
    </>
  );
}
