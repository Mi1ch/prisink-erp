import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  await requirePage("expenses.view");
  return <ComingSoon title="Expenses" phase={4} description="Record expenses by category with receipt photos, including recurring expenses like rent." />;
}