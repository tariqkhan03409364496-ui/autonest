import "server-only";

export type PaymentMode = "sandbox" | "live";
export type Provider = "jazzcash" | "easypaisa" | "card";

/**
 * Payments run in TEST (sandbox) mode unless PAYMENTS_MODE is exactly "live".
 * In test mode no real money moves, and every payment is stored with mode "sandbox".
 */
export function paymentMode(): PaymentMode {
  return process.env.PAYMENTS_MODE === "live" ? "live" : "sandbox";
}

/** Live payments need real merchant keys. They are added in Stage 9. */
export function liveProviderReady(provider: Provider): boolean {
  void provider;
  return false;
}

export const providerLabels: Record<Provider, string> = {
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  card: "Debit / credit card",
};
