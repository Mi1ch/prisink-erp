import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requirePage } from "@/lib/auth/page";
import { withTenant } from "@/lib/db/tenant";
import { can } from "@/lib/permissions";
import { listLocations } from "@/modules/tenancy/locations";
import { LocationsManager } from "./locations-manager";

export const metadata: Metadata = { title: "Locations" };

export default async function LocationsPage() {
  const ctx = await requirePage("business.view");
  const locations = await withTenant({ businessId: ctx.business.id, userId: ctx.user.id }, (tx) => listLocations(tx, ctx.business.id));
  const active = locations.filter((l) => l.active).length;
  return (
    <>
      <PageHeader
        title="Locations"
        description={
          ctx.access.maxLocations === null
            ? "Shops, stores and warehouses where you keep stock."
            : `${active} of ${ctx.access.maxLocations} location${ctx.access.maxLocations === 1 ? "" : "s"} on your plan.`
        }
      />
      <LocationsManager locations={locations} canManage={can(ctx, "locations.manage")} />
    </>
  );
}
