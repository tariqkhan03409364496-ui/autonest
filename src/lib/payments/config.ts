import "server-only";
import { easypaisaConfig } from "./easypaisa";
import { jazzcashConfig } from "./jazzcash";

export type PaymentMode = "sandbox" | "live";
export type Provider = "jazzcash" | "easypaisa" | "card";

/**
 * Payments run in TEST (sandbox) mode unless PAYMENTS_MODE is exactly "live".
 * In test mode no real money moves, and every payment is stored with mode "sandbox".
 */
export function paymentMode(): PaymentMode {
  return process.env.PAYMENTS_MODE === "live" ? "live" : "sandbox";
}

/**
 * A provider can take payments only when all its keys are set in Vercel.
 * Cards are paid on JazzCash's hosted page.
 */
export function liveProviderReady(provider: Provider): boolean {
  return provider === "easypaisa" ? easypaisaConfig().ready : jazzcashConfig().ready;
}

/** True when the provider points at its official TEST gateway (no real money). */
export function gatewayIsTest(provider: Provider): boolean {
  return provider === "easypaisa" ? easypaisaConfig().gatewayTest : jazzcashConfig().gatewayTest;
}

export const providerLabels: Record<Provider, string> = {
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  card: "Debit / credit card",
};
