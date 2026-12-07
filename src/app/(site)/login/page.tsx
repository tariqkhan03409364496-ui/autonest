import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage() {
  return (
    <ComingSoon
      title="Log in"
      description="Buyer and seller accounts are being set up. You will be able to sign up and log in very soon."
    />
  );
}
