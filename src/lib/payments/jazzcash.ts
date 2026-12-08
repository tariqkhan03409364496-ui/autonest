import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * JazzCash "Page Redirection" (hosted checkout), API version 1.1.
 *
 * Keys come ONLY from server environment variables (Vercel). Nothing here is
 * sent to the browser except the signed form fields JazzCash itself needs.
 * The URLs can be overridden by env vars if JazzCash's guide gives different ones.
 */

type Fields = Record<string, string>;

export function jazzcashConfig() {
  const merchantId = process.env.JAZZCASH_MERCHANT_ID ?? "";
  const password = process.env.JAZZCASH_PASSWORD ?? "";
  const salt = process.env.JAZZCASH_INTEGRITY_SALT ?? "";
  const gatewayTest = process.env.JAZZCASH_ENV !== "production";
  const host = gatewayTest ? "https://sandbox.jazzcash.com.pk" : "https://payments.jazzcash.com.pk";
  return {
    ready: Boolean(merchantId && password && salt),
    gatewayTest,
    merchantId,
    password,
    salt,
    checkoutUrl:
      process.env.JAZZCASH_CHECKOUT_URL || `${host}/CustomerPortal/transactionmanagement/merchantform/`,
    inquiryUrl: process.env.JAZZCASH_INQUIRY_URL || `${host}/ApplicationAPI/API/PaymentInquiry/Inquire`,
  };
}

/**
 * pp_SecureHash: all pp_ / ppmpf_ fields sorted by name, empty values left out,
 * values joined with "&", the integrity salt in front, HMAC-SHA256 keyed with
 * the salt, upper-case hex.
 */
export function jazzcashHash(fields: Fields, salt: string): string {
  const values = Object.keys(fields)
    .filter((k) => /^(pp_|ppmpf_)/i.test(k) && k.toLowerCase() !== "pp_securehash")
    .sort()
    .map((k) => fields[k])
    .filter((v) => v !== undefined && v !== null && v !== "");
  return createHmac("sha256", salt).update([salt, ...values].join("&")).digest("hex").toUpperCase();
}

export function jazzcashVerify(fields: Fields, salt: string): boolean {
  const given = (fields.pp_SecureHash ?? "").toUpperCase();
  const expected = jazzcashHash(fields, salt);
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/** Pakistan time, yyyyMMddHHmmss. */
function pkTime(d: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("year")}${g("month")}${g("day")}${g("hour")}${g("minute")}${g("second")}`;
}

/** Builds the signed form the customer's browser posts to JazzCash. */
export function jazzcashCheckout(p: { orderRef: string; amountPkr: number; description: string; returnUrl: string }) {
  const c = jazzcashConfig();
  const now = new Date();
  const fields: Fields = {
    pp_Version: "1.1",
    pp_TxnType: "",
    pp_Language: "EN",
    pp_MerchantID: c.merchantId,
    pp_SubMerchantID: "",
    pp_Password: c.password,
    pp_BankID: "",
    pp_ProductID: "",
    pp_TxnRefNo: p.orderRef,
    pp_Amount: String(p.amountPkr * 100), // paisa
    pp_TxnCurrency: "PKR",
    pp_TxnDateTime: pkTime(now),
    pp_BillReference: p.orderRef,
    pp_Description: p.description.replace(/[^A-Za-z0-9 .,-]/g, "").slice(0, 100),
    pp_TxnExpiryDateTime: pkTime(new Date(now.getTime() + 24 * 60 * 60 * 1000)),
    pp_ReturnURL: p.returnUrl,
    ppmpf_1: "",
    ppmpf_2: "",
    ppmpf_3: "",
    ppmpf_4: "",
    ppmpf_5: "",
  };
  fields.pp_SecureHash = jazzcashHash(fields, c.salt);
  return { url: c.checkoutUrl, fields };
}

export type GatewayCheck =
  | { state: "paid"; amountPkr: number | null; txnId: string; raw: Record<string, unknown> }
  | { state: "failed"; reason: string; raw: Record<string, unknown> }
  | { state: "pending"; raw: Record<string, unknown> };

/** Asks JazzCash's server directly what happened to a payment. */
export async function jazzcashInquire(orderRef: string): Promise<GatewayCheck> {
  const c = jazzcashConfig();
  const body: Fields = { pp_TxnRefNo: orderRef, pp_MerchantID: c.merchantId, pp_Password: c.password, pp_Version: "1.1" };
  body.pp_SecureHash = jazzcashHash(body, c.salt);
  const res = await fetch(c.inquiryUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const raw = (await res.json().catch(() => ({}))) as Record<string, string>;
  const safe = { ...raw, pp_Password: undefined };
  const status = String(raw.pp_Status ?? "").toLowerCase();
  if (raw.pp_ResponseCode === "000" && raw.pp_PaymentResponseCode === "121" && status === "completed") {
    const paisa = Number(raw.pp_Amount);
    return {
      state: "paid",
      amountPkr: Number.isFinite(paisa) && paisa > 0 ? paisa / 100 : null,
      txnId: String(raw.pp_RetreivalReferenceNo || raw.pp_TxnRefNo || orderRef),
      raw: safe,
    };
  }
  if (raw.pp_ResponseCode === "000" && status === "failed") {
    return { state: "failed", reason: String(raw.pp_PaymentResponseMessage || "Payment failed at JazzCash."), raw: safe };
  }
  return { state: "pending", raw: safe };
}
