import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Sales" };

export default async function SalesPage() {
  await requirePage("sales.view");
  return <ComingSoon title="Sales" phase={3} description="Quotations, credit invoices, payments against invoices, returns and credit notes, with PDF receipts and invoices." />;
}