"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { liveProviderReady, paymentMode, type Provider } from "./config";
import { verifyLivePayment } from "./verify";

const checkoutSchema = z.object({
  packageCode: z.string().regex(/^[a-z0-9-]{2,30}$/),
  provider: z.enum(["jazzcash", "easypaisa", "card"]),
  carId: z.uuid().optional().catch(undefined),
});

/** Creates a pending payment for a package and opens the checkout page. */
export async function startCheckout(formData: FormData) {
  const parsed = checkoutSchema.safeParse({
    packageCode: formData.get("packageCode"),
    provider: formData.get("provider"),
    carId: formData.get("carId") || undefined,
  });
  if (!parsed.success) redirect("/packages?error=choose");
  const { packageCode, provider, carId } = parsed.data;

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/packages${carId ? `?car=${carId}` : ""}`)}`);
  if (user.isBanned) redirect("/packages?error=account");
  if (!(await allow("checkout", 10, 600, { id: user.id }))) redirect("/packages?error=busy");

  const mode = paymentMode();
  if (mode === "live" && !liveProviderReady(provider as Provider)) redirect("/packages?error=unavailable");
  // Test mode is for administrators only: visitors can never get a package without paying.
  if (mode === "sandbox" && user.role !== "admin") redirect("/packages?error=unavailable");

  // Only the server may create payments (secret key), and only for the logged-in user.
  const { data, error } = await createAdminClient()
    .rpc("create_package_payment", { p_user_id: user.id, p_package_code: packageCode, p_provider: provider, p_mode: mode })
    .single<{ order_ref: string }>();
  if (error || !data) {
    console.error("create payment failed:", error?.code, error?.message);
    redirect("/packages?error=failed");
  }
  redirect(`/checkout/${data.order_ref}${carId ? `?car=${carId}` : ""}`);
}

const refSchema = z.string().regex(/^AN\d{18}$/);

/**
 * TEST MODE ONLY. Pretends the payment gateway answered.
 * Refuses unless the site AND this payment are both in sandbox mode.
 */
export async function completeSandboxPayment(formData: FormData) {
  const ref = refSchema.safeParse(formData.get("orderRef"));
  const outcome = formData.get("outcome") === "success" ? "success" : "fail";
  const carId = z.uuid().safeParse(formData.get("carId"));
  if (!ref.success) redirect("/packages");
  const back = `/checkout/${ref.data}${carId.success ? `?car=${carId.data}` : ""}`;

  if (paymentMode() !== "sandbox") redirect(back);

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  if (user.role !== "admin" || user.isBanned) redirect(back);

  // Read through the user's own session: RLS only returns their own payments.
  const supabase = await createClient();
  const { data: payment } = await supabase
    .from("payments")
    .select("order_ref, amount, mode, status, user_id")
    .eq("order_ref", ref.data)
    .maybeSingle();
  if (!payment || payment.user_id !== user.id || payment.mode !== "sandbox" || payment.status !== "pending") {
    redirect(back);
  }

  const admin = createAdminClient();
  if (outcome === "success") {
    const { error } = await admin.rpc("complete_payment", {
      p_order_ref: payment.order_ref,
      p_provider_txn_id: `SANDBOX-${randomUUID()}`,
      p_amount: payment.amount,
      p_response: { sandbox: true, note: "Test payment. No money was taken." },
    });
    if (error) console.error("sandbox complete failed:", error.message);
  } else {
    const { error } = await admin.rpc("fail_payment", {
      p_order_ref: payment.order_ref,
      p_status: "failed",
      p_reason: "Test payment marked as failed.",
      p_response: { sandbox: true },
    });
    if (error) console.error("sandbox fail failed:", error.message);
  }
  redirect(back);
}

/** "I have paid": asks the gateway again. Only the owner of the payment may ask. */
export async function checkPaymentStatus(formData: FormData) {
  const ref = refSchema.safeParse(formData.get("orderRef"));
  const carId = z.uuid().safeParse(formData.get("carId"));
  if (!ref.success) redirect("/packages");
  const back = `/checkout/${ref.data}${carId.success ? `?car=${carId.data}` : ""}`;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  const supabase = await createClient();
  const { data: payment } = await supabase.from("payments").select("user_id, mode").eq("order_ref", ref.data).maybeSingle();
  if (payment?.user_id === user.id && payment.mode === "live") await verifyLivePayment(ref.data);
  redirect(`${back}${back.includes("?") ? "&" : "?"}checked=1`);
}
