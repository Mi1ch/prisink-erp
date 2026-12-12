import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Accounting" };

export default async function AccountingPage() {
  await requirePage("accounting.view");
  return <ComingSoon title="Accounting" phase={4} description="Money accounts, transfers, reconciliation, journals, and financial reports including VAT and Turnover Tax." />;
}