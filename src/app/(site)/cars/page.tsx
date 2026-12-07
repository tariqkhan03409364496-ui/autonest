import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Buy Cars" };

export default function CarsPage() {
  return (
    <ComingSoon
      title="Buy Cars"
      description="Browse, filter and compare cars from sellers across Pakistan. This section is being built now."
    />
  );
}
