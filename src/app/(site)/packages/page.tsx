import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Packages" };

export default function PackagesPage() {
  return (
    <ComingSoon
      title="Packages"
      description="Contact packages for buyers and plans for sellers, payable with JazzCash, Easypaisa or card."
    />
  );
}
