import "server-only";
import { createCipheriv } from "node:crypto";
import type { GatewayCheck } from "./jazzcash";

/**
 * Easypaisa "Easypay" hosted checkout (Index.jsf -> Confirm.jsf) and the
 * server-to-server transaction inquiry. Keys come only from server env vars.
 */
export function easypaisaConfig() {
  const storeId = process.env.EASYPAISA_STORE_ID ?? "";
  const hashKey = process.env.EASYPAISA_HASH_KEY ?? "";
  const username = process.env.EASYPAISA_USERNAME ?? "";
  const password = process.env.EASYPAISA_PASSWORD ?? "";
  const accountNum = process.env.EASYPAISA_ACCOUNT_NUM ?? "";
  const gatewayTest = process.env.EASYPAISA_ENV !== "production";
  const host = gatewayTest ? "https://easypaystg.easypaisa.com.pk" : "https://easypay.easypaisa.com.pk";
  return {
    ready: Boolean(storeId && [16, 24, 32].includes(Buffer.byteLength(hashKey)) && username && password && accountNum),
    gatewayTest,
    storeId,
    hashKey,
    username,
    password,
    accountNum,
    checkoutUrl: process.env.EASYPAISA_CHECKOUT_URL || `${host}/easypay/Index.jsf`,
    confirmUrl: process.env.EASYPAISA_CONFIRM_URL || `${host}/easypay/Confirm.jsf`,
    inquiryUrl: process.env.EASYPAISA_INQUIRY_URL || `${host}/easypay-service/rest/v4/inquire-transaction`,
  };
}

/** merchantHashedReq: "key=value" pairs sorted by key, joined with "&", AES-ECB with the hash key, base64. */
export function easypaisaHash(fields: Record<string, string>, hashKey: string): string {
  const plain = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("&");
  const key = Buffer.from(hashKey, "utf8");
  const cipher = createCipheriv(`aes-${key.length * 8}-ecb`, key, null);
  return Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]).toString("base64");
}

/** Pakistan time "yyyyMMdd HHmmss". */
function expiry(d: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("year")}${g("month")}${g("day")} ${g("hour")}${g("minute")}${g("second")}`;
}

export function easypaisaCheckout(p: { orderRef: string; amountPkr: number; returnUrl: string }) {
  const c = easypaisaConfig();
  const fields: Record<string, string> = {
    amount: p.amountPkr.toFixed(1),
    autoRedirect: "1",
    expiryDate: expiry(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    orderRefNum: p.orderRef,
    postBackURL: p.returnUrl,
    storeId: c.storeId,
  };
  return { url: c.checkoutUrl, fields: { ...fields, merchantHashedReq: easypaisaHash(fields, c.hashKey) } };
}

/** Asks Easypaisa's server directly what happened to a payment. */
export async function easypaisaInquire(orderRef: string): Promise<GatewayCheck> {
  const c = easypaisaConfig();
  const res = await fetch(c.inquiryUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Credentials: Buffer.from(`${c.username}:${c.password}`).toString("base64"),
    },
    body: JSON.stringify({ orderId: orderRef, storeId: c.storeId, accountNum: c.accountNum }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const status = String(raw.transactionStatus ?? "").toUpperCase();
  if (raw.responseCode === "0000" && status === "PAID") {
    const amount = Number(raw.transactionAmount);
    return {
      state: "paid",
      amountPkr: Number.isFinite(amount) && amount > 0 ? amount : null,
      txnId: String(raw.transactionId ?? orderRef),
      raw,
    };
  }
  if (raw.responseCode === "0000" && ["FAILED", "REVERSED", "EXPIRED", "DROPPED"].includes(status)) {
    return { state: "failed", reason: `Easypaisa status: ${status}`, raw };
  }
  return { state: "pending", raw };
}
