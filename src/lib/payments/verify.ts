import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { easypaisaInquire } from "./easypaisa";
import { jazzcashInquire, type GatewayCheck } from "./jazzcash";

/**
 * The ONLY place a live payment is marked paid: after the gateway's own server
 * confirms it AND the amount matches what we charged. Safe to run many times.
 */
export async function verifyLivePayment(orderRef: string, hint?: { amountPkr?: number; failReason?: string }) {
  const admin = createAdminClient();
  const { data: p } = await admin
    .from("payments")
    .select("order_ref, amount, provider, mode, status")
    .eq("order_ref", orderRef)
    .maybeSingle();
  if (!p || p.mode !== "live" || p.status !== "pending") return p?.status ?? null;

  let check: GatewayCheck;
  try {
    check = p.provider === "easypaisa" ? await easypaisaInquire(orderRef) : await jazzcashInquire(orderRef);
  } catch (e) {
    console.error("payment inquiry failed:", orderRef, e instanceof Error ? e.message : e);
    return "pending";
  }

  if (check.state === "paid") {
    const amount = check.amountPkr ?? hint?.amountPkr ?? null;
    if (amount === null || Math.round(amount) !== Number(p.amount)) {
      console.error("payment amount mismatch:", orderRef, amount, p.amount);
      return "pending"; // never mark paid on a doubtful amount; admin can review
    }
    const { error } = await admin.rpc("complete_payment", {
      p_order_ref: orderRef,
      p_provider_txn_id: check.txnId.slice(0, 100),
      p_amount: Number(p.amount),
      p_response: check.raw,
    });
    if (error) {
      console.error("complete_payment failed:", error.message);
      return "pending";
    }
    return "paid";
  }

  if (check.state === "failed" || hint?.failReason) {
    await admin.rpc("fail_payment", {
      p_order_ref: orderRef,
      p_status: "failed",
      p_reason: check.state === "failed" ? check.reason : hint!.failReason!,
      p_response: check.raw,
    });
    return "failed";
  }
  return "pending";
}
