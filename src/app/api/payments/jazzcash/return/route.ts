import { NextResponse, type NextRequest } from "next/server";
import { jazzcashConfig, jazzcashVerify } from "@/lib/payments/jazzcash";
import { verifyLivePayment } from "@/lib/payments/verify";

/**
 * JazzCash sends the customer's browser back here (a form POST).
 * We do NOT trust this message to mark a payment paid: we check its signature,
 * then ask JazzCash's server directly (verifyLivePayment).
 */
const PENDING_CODES = new Set(["000", "121", "124", "157", "001"]);

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const fields: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string") fields[k] = v;

  const ref = fields.pp_TxnRefNo ?? fields.pp_BillReference ?? "";
  if (!/^AN\d{18}$/.test(ref)) return NextResponse.redirect(new URL("/dashboard/payments", request.url), 303);

  const signed = jazzcashVerify(fields, jazzcashConfig().salt);
  const code = fields.pp_ResponseCode ?? "";
  const paisa = Number(fields.pp_Amount);
  await verifyLivePayment(ref, {
    amountPkr: signed && Number.isFinite(paisa) && paisa > 0 ? paisa / 100 : undefined,
    failReason: signed && code && !PENDING_CODES.has(code) ? (fields.pp_ResponseMessage || `JazzCash code ${code}`).slice(0, 300) : undefined,
  });
  return NextResponse.redirect(new URL(`/checkout/${ref}?checked=1`, request.url), 303);
}
