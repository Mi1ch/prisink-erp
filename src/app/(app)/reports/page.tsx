import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  await requirePage("reports.view");
  return <ComingSoon title="Reports" phase={4} description="Sales, stock, expense and profit reports, filterable by date and location, exportable to CSV and PDF." />;
}