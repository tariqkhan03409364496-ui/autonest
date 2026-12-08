import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/lib/auth/session";
import { getCarDetails } from "@/lib/data/search";
import { carHref, formatPriceExact } from "@/lib/format";
import { getSiteOrigin } from "@/lib/auth/origin";
import { checkPaymentStatus, completeSandboxPayment } from "@/lib/payments/actions";
import { easypaisaCheckout } from "@/lib/payments/easypaisa";
import { jazzcashCheckout } from "@/lib/payments/jazzcash";
import { gatewayIsTest, liveProviderReady, paymentMode, providerLabels, type Provider } from "@/lib/payments/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

type Payment = {
  order_ref: string;
  amount: number;
  provider: Provider;
  mode: "sandbox" | "live";
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  receipt_no: string | null;
  paid_at: string | null;
  created_at: string;
  package: { name: string } | null;
};

async function Checkout({ params, searchParams }: { params: PageProps<"/checkout/[ref]">["params"]; searchParams: PageProps<"/checkout/[ref]">["searchParams"] }) {
  const { ref } = await params;
  const sp = await searchParams;
  if (!/^AN\d{18}$/.test(ref)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/checkout/${ref}`);

  // RLS: people can only read their own payments.
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("payments")
    .select("order_ref, amount, provider, mode, status, receipt_no, paid_at, created_at, package:communication_packages(name)")
    .eq("order_ref", ref)
    .maybeSingle<Payment>();
  if (!p) notFound();

  const carId = typeof sp.car === "string" && /^[0-9a-f-]{36}$/.test(sp.car) ? sp.car : undefined;
  const car = carId ? await getCarDetails(carId) : null;
  const isTest = p.mode === "sandbox";

  const summary = (
    <dl className="divide-y divide-slate-100 rounded-xl bg-surface px-5 text-sm">
      {[
        ["Package", p.package?.name ?? "—"],
        ["Amount", formatPriceExact(p.amount)],
        ["Pay with", providerLabels[p.provider]],
        ["Order number", p.order_ref],
        ...(p.receipt_no ? [["Receipt number", p.receipt_no]] : []),
      ].map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-3">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-semibold text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );

  if (p.status === "paid") {
    return (
      <div className="space-y-6">
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-xl font-bold text-emerald-900">{isTest ? "Test payment successful" : "Payment successful"}</p>
          <p className="mt-2 text-sm text-emerald-800">
            Your {p.package?.name} package is active.{isTest && " This was a test: no money was taken."}
          </p>
        </div>
        {summary}
        <div className="flex flex-col gap-3 sm:flex-row">
          {car ? (
            <ButtonLink href={`${carHref(car)}#contact`} size="lg" className="flex-1">
              Back to {car.title}
            </ButtonLink>
          ) : (
            <ButtonLink href="/cars" size="lg" className="flex-1">
              Browse cars
            </ButtonLink>
          )}
          <ButtonLink href="/dashboard/payments" size="lg" variant="outline" className="flex-1">
            My payments
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (p.status !== "pending") {
    return (
      <div className="space-y-6">
        <FormAlert>
          {isTest ? "This test payment was marked as failed." : "This payment did not go through."} No package was added. You can try again.
        </FormAlert>
        {summary}
        <ButtonLink href={`/packages${carId ? `?car=${carId}` : ""}`} size="lg" className="w-full">
          Choose a package again
        </ButtonLink>
      </div>
    );
  }

  // Pending REAL payment: send the customer to the gateway's own secure page.
  if (!isTest) {
    if (!liveProviderReady(p.provider)) {
      return (
        <div className="space-y-6">
          {summary}
          <FormAlert tone="info">Online payment with {providerLabels[p.provider]} is not available right now. Please try another method.</FormAlert>
        </div>
      );
    }
    const origin = await getSiteOrigin();
    const description = `AutoNest ${p.package?.name ?? ""} package`;
    const gateway =
      p.provider === "easypaisa"
        ? easypaisaCheckout({ orderRef: p.order_ref, amountPkr: p.amount, returnUrl: `${origin}/api/payments/easypaisa/return` })
        : jazzcashCheckout({ orderRef: p.order_ref, amountPkr: p.amount, description, returnUrl: `${origin}/api/payments/jazzcash/return` });
    return (
      <div className="space-y-6">
        {gatewayIsTest(p.provider) && (
          <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-bold">GATEWAY TEST MODE</p>
            <p className="mt-1">This uses {providerLabels[p.provider]}&apos;s official test system. No real money is taken.</p>
          </div>
        )}
        {sp.checked && (
          <FormAlert tone="info">
            We have not received a confirmation from {providerLabels[p.provider]} yet. If money was taken, wait a minute and
            press &quot;I have paid, check again&quot;.
          </FormAlert>
        )}
        {summary}
        <form method="post" action={gateway.url}>
          {Object.entries(gateway.fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <Button type="submit" size="lg" className="w-full">
            Pay {formatPriceExact(p.amount)} with {providerLabels[p.provider]}
          </Button>
        </form>
        <p className="text-center text-xs text-muted">
          You will pay on {p.provider === "easypaisa" ? "Easypaisa" : "JazzCash"}&apos;s own secure page. AutoNest never sees your PIN or card number.
        </p>
        <form action={checkPaymentStatus}>
          <input type="hidden" name="orderRef" value={p.order_ref} />
          {carId && <input type="hidden" name="carId" value={carId} />}
          <Button type="submit" variant="outline" className="w-full">
            I have paid, check again
          </Button>
        </form>
      </div>
    );
  }

  if (paymentMode() !== "sandbox" || user.role !== "admin") {
    return (
      <div className="space-y-6">
        {summary}
        <FormAlert tone="info">This was a test order. Test payments are switched off now. Please choose a package again.</FormAlert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-5 text-amber-900">
        <p className="text-lg font-bold">ADMIN TEST MODE: no real money</p>
        <p className="mt-1 text-sm">
          Real {providerLabels[p.provider]} payments are not switched on yet. Use the buttons below to try what happens after a
          payment succeeds or fails.
        </p>
      </div>
      {summary}
      <form action={completeSandboxPayment} className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="orderRef" value={p.order_ref} />
        {carId && <input type="hidden" name="carId" value={carId} />}
        <Button type="submit" name="outcome" value="success" size="lg">
          Test: payment succeeds
        </Button>
        <Button type="submit" name="outcome" value="fail" size="lg" variant="outline">
          Test: payment fails
        </Button>
      </form>
    </div>
  );
}

export default function CheckoutPage({ params, searchParams }: PageProps<"/checkout/[ref]">) {
  return (
    <>
      <PageHeader title="Checkout" breadcrumb={[{ label: "Packages", href: "/packages" }, { label: "Checkout" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100" aria-hidden />}>
              <Checkout params={params} searchParams={searchParams} />
            </Suspense>
          </div>
        </Container>
      </div>
    </>
  );
}
