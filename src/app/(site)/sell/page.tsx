import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Sell Your Car" };

export default function SellPage() {
  return (
    <ComingSoon
      title="Sell Your Car"
      description="Post your car with photos, specifications and your price. Seller accounts open very soon."
    />
  );
}
