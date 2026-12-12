import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { requirePage } from "@/lib/auth/page";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  await requirePage("billing.manage");
  return <ComingSoon title="Billing" phase={5} description="Choose modules or a bundle, your business size tier and a 1, 3, 6 or 12-month term, and pay by MTN MoMo, Airtel Money or card." />;
}