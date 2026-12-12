import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requirePage("customers.view");
  return <ComingSoon title="Customers" phase={3} description="Customer records, credit limits, opening balances and printable statements." />;
}