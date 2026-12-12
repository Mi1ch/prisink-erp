import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Quick Sale" };

export default async function QuickSalePage() {
  await requirePage("sales.sell");
  return <ComingSoon title="Quick Sale" phase={3} description="Scan or search products, take cash, MoMo, Airtel or card, give change and print or share the receipt. Works on phones and tablets." />;
}