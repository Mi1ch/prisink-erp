import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requirePage("products.view");
  return <ComingSoon title="Products" phase={2} description="Products and services with prices, tax, carton/pack units, barcodes and categories, plus CSV import." />;
}