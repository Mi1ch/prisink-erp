import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requirePage } from "@/lib/auth/page";
import { withTenant } from "@/lib/db/tenant";
import { can } from "@/lib/permissions";
import { getBusinessProfile } from "@/modules/tenancy/business";
import { INDUSTRIES } from "@/modules/tenancy/schemas";
import { BusinessProfileForm } from "./profile-form";
import { LogoCard } from "./logo-card";

export const metadata: Metadata = { title: "Business settings" };

const REGIME_LABELS = { VAT: "VAT registered", TURNOVER_TAX: "Turnover Tax", NONE: "No tax" } as const;

export default async function BusinessSettingsPage() {
  const ctx = await requirePage("business.view");
  const profile = await withTenant({ businessId: ctx.business.id, userId: ctx.user.id }, (tx) => getBusinessProfile(tx, ctx.business.id));
  const canEdit = can(ctx, "business.update");

  return (
    <>
      <PageHeader title="Business" description="Details shown on your receipts, invoices and statements." />
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <BusinessProfileForm
          canEdit={canEdit}
          defaults={{
            name: profile.name,
            tradingName: profile.tradingName ?? "",
            tpin: profile.tpin ?? "",
            phone: profile.phone ?? "",
            email: profile.email ?? "",
            address: profile.address ?? "",
            industry: INDUSTRIES.find((i) => i === profile.industry) ?? "Other",
            priceEntryMode: profile.priceEntryMode,
          }}
          fixed={{
            taxRegime: REGIME_LABELS[profile.taxRegime],
            currency: profile.currency,
            financialYearStartMonth: profile.financialYearStartMonth,
          }}
        />
        <LogoCard hasLogo={Boolean(profile.logoKey)} logoVersion={profile.logoKey ?? ""} canEdit={canEdit} />
      </div>
    </>
  );
}
