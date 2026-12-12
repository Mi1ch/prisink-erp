import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requirePage } from "@/lib/auth/page";
import { withTenant } from "@/lib/db/tenant";
import { can } from "@/lib/permissions";
import { listLocations } from "@/modules/tenancy/locations";
import { listMembers } from "@/modules/tenancy/members";
import { UsersManager } from "./users-manager";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const ctx = await requirePage("users.view");
  const { members, invitations, locations } = await withTenant({ businessId: ctx.business.id, userId: ctx.user.id }, async (tx) => ({
    ...(await listMembers(tx, ctx.business.id)),
    locations: await listLocations(tx, ctx.business.id),
  }));
  const seatsUsed = members.filter((m) => m.status === "ACTIVE").length + invitations.length;

  return (
    <>
      <PageHeader
        title="Users"
        description={
          ctx.access.maxUsers === null
            ? `${seatsUsed} user${seatsUsed === 1 ? "" : "s"} (unlimited on your plan)`
            : `${seatsUsed} of ${ctx.access.maxUsers} users on your plan, including pending invitations`
        }
      />
      <UsersManager
        currentUserId={ctx.user.id}
        canManage={can(ctx, "users.manage")}
        members={members}
        invitations={invitations.map((i) => ({ ...i, expiresAt: i.expiresAt.toISOString(), createdAt: i.createdAt.toISOString() }))}
        locations={locations.filter((l) => l.active).map((l) => ({ id: l.id, name: l.name }))}
      />
    </>
  );
}
