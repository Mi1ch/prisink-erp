import { describe, expect, it } from "vitest";
import { platformDb } from "@/lib/db/platform";
import { withTenant } from "@/lib/db/tenant";
import { ConflictError, ForbiddenError, LimitReachedError } from "@/lib/errors";
import { loadSubscriptionAccess } from "@/lib/modules";
import { acceptInvitation, createInvitation, previewInvitation } from "@/modules/tenancy/invitations";
import { saveLocation } from "@/modules/tenancy/locations";
import { deactivateMember, updateMember } from "@/modules/tenancy/members";
import { inviteSchema } from "@/modules/tenancy/schemas";
import { createBusiness, createUser, setTier } from "../helpers/factories";

/** Invites through the real service and returns the raw token from the sent link. */
async function invite(scope: { businessId: string; userId: string }, email: string, role: "MANAGER" | "CASHIER" | "OWNER" = "CASHIER") {
  const access = await loadSubscriptionAccess(scope.businessId);
  const before = new Date();
  const input = inviteSchema.parse({ email, role, allLocations: true, locationIds: [] });
  await withTenant(scope, (tx) =>
    createInvitation(tx, { ...scope, businessName: "Shop", inviterName: "Owner", maxUsers: access.maxUsers }, input),
  );
  // The token is only ever emailed; rotate it here to a known value for the test.
  const token = `test-token-${email}-${before.getTime()}`;
  const { hashToken } = await import("@/modules/tenancy/invitations");
  await platformDb.invitation.updateMany({ where: { businessId: scope.businessId, email, status: "PENDING" }, data: { tokenHash: hashToken(token) } });
  return token;
}

describe("invitations", () => {
  it("lets the invited person join with the invited role", async () => {
    const owner = await createUser("Owner");
    const { businessId } = await createBusiness(owner.id);
    const staff = await createUser("Staff");
    const token = await invite({ businessId, userId: owner.id }, staff.email, "MANAGER");

    expect(await previewInvitation(token)).toMatchObject({ email: staff.email, role: "MANAGER", status: "PENDING" });
    await acceptInvitation({ id: staff.id, email: staff.email }, token);

    const m = await platformDb.membership.findUniqueOrThrow({ where: { businessId_userId: { businessId, userId: staff.id } } });
    expect(m).toMatchObject({ role: "MANAGER", status: "ACTIVE" });
    expect((await previewInvitation(token))?.status).toBe("ACCEPTED");
    await expect(acceptInvitation({ id: staff.id, email: staff.email }, token)).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses an invitation accepted by a different email address", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    const invited = await createUser();
    const other = await createUser();
    const token = await invite({ businessId, userId: owner.id }, invited.email);
    await expect(acceptInvitation({ id: other.id, email: other.email }, token)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("counts pending invitations against the tier's user limit", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    await setTier(businessId, "micro"); // 2 users
    await invite({ businessId, userId: owner.id }, "first@example.test");
    await expect(invite({ businessId, userId: owner.id }, "second@example.test")).rejects.toBeInstanceOf(LimitReachedError);
  });
});

describe("members", () => {
  it("never leaves a business without an active owner", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    const membership = await platformDb.membership.findFirstOrThrow({ where: { businessId, userId: owner.id } });
    await expect(
      withTenant({ businessId, userId: owner.id }, (tx) =>
        updateMember(tx, { businessId, userId: owner.id }, { membershipId: membership.id, role: "MANAGER", allLocations: true, locationIds: [] }),
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("signs a removed member out everywhere", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    const staff = await createUser();
    const token = await invite({ businessId, userId: owner.id }, staff.email);
    await acceptInvitation({ id: staff.id, email: staff.email }, token);
    await platformDb.session.create({
      data: { id: `s-${staff.id}`, token: `t-${staff.id}`, userId: staff.id, expiresAt: new Date(Date.now() + 86_400_000) },
    });
    const m = await platformDb.membership.findFirstOrThrow({ where: { businessId, userId: staff.id } });

    await withTenant({ businessId, userId: owner.id }, (tx) => deactivateMember(tx, { businessId, userId: owner.id }, m.id));

    expect((await platformDb.membership.findUniqueOrThrow({ where: { id: m.id } })).status).toBe("DEACTIVATED");
    expect(await platformDb.session.count({ where: { userId: staff.id } })).toBe(0);
    expect(await platformDb.auditLog.count({ where: { businessId, entityId: m.id, action: "UPDATE" } })).toBe(1);
  });

  it("restricts a member to chosen locations", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    const scope = { businessId, userId: owner.id };
    const { id: storeId } = await withTenant(scope, (tx) => saveLocation(tx, scope, { name: "Back store", active: true }, null));
    const staff = await createUser();
    const token = await invite(scope, staff.email);
    await acceptInvitation({ id: staff.id, email: staff.email }, token);
    const m = await platformDb.membership.findFirstOrThrow({ where: { businessId, userId: staff.id } });

    await withTenant(scope, (tx) => updateMember(tx, scope, { membershipId: m.id, role: "CASHIER", allLocations: false, locationIds: [storeId] }));

    const updated = await platformDb.membership.findUniqueOrThrow({ where: { id: m.id }, include: { locations: true } });
    expect(updated.allLocations).toBe(false);
    expect(updated.locations.map((l) => l.locationId)).toEqual([storeId]);
  });

  it("enforces the tier's location limit", async () => {
    const owner = await createUser();
    const { businessId } = await createBusiness(owner.id);
    const scope = { businessId, userId: owner.id };
    await expect(withTenant(scope, (tx) => saveLocation(tx, scope, { name: "Branch 2", active: true }, 1))).rejects.toBeInstanceOf(
      LimitReachedError,
    );
  });
});
