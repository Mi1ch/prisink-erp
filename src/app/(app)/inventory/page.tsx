import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Stock" };

export default async function StockPage() {
  await requirePage("stock.view");
  return <ComingSoon title="Stock" phase={2} description="Stock on hand per location, adjustments, transfers, batches and expiry dates, and low-stock alerts." />;
}