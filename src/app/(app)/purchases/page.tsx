import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Purchases" };

export default async function PurchasesPage() {
  await requirePage("purchases.view");
  return <ComingSoon title="Purchases" phase={4} description="Suppliers, purchase orders, goods received, supplier bills and payments." />;
}