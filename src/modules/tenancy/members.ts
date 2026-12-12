import type { z } from "zod";
import type { Tx } from "@/lib/db/tenant";
import { ConflictError, LimitReachedError, NotFoundError, ValidationError } from "@/lib/errors";
import { audit } from "@/modules/audit/service";
import type { updateMemberSchema } from "./schemas";

export interface Actor {
  businessId: string;
  userId: string;
}

export async function listMembers(tx: Tx, businessId: string) {
  const [members, invitations] = await Promise.all([
    tx.membership.findMany({
      where: { businessId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        locations: { select: { locationId: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    }),
    tx.invitation.findMany({
      where: { businessId, status: "PENDING" },
      select: { id: true, email: true, role: true, allLocations: true, locationIds: true, expiresAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return {
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      status: m.status,
      allLocations: m.allLocations,
      locationIds: m.locations.map((l) => l.locationId),
    })),
    invitations,
  };
}

/** Active members + pending invitations: what counts against the tier's user limit. */
export async function seatsInUse(tx: Tx, businessId: string): Promise<number> {
  const [members, invites] = await Promise.all([
    tx.membership.count({ where: { businessId, status: "ACTIVE" } }),
    tx.invitation.count({ where: { businessId, status: "PENDING", expiresAt: { gt: new Date() } } }),
  ]);
  return members + invites;
}

export async function assertSeatAvailable(tx: Tx, businessId: string, maxUsers: number | null): Promise<void> {
  if (maxUsers === null) return;
  if ((await seatsInUse(tx, businessId)) >= maxUsers) {
    throw new LimitReachedError(
      `Your plan allows ${maxUsers} user${maxUsers === 1 ? "" : "s"} (including pending invitations). Add users or move up a tier in Billing.`,
    );
  }
}

async function assertNotLastOwner(tx: Tx, businessId: string, membershipId: string): Promise<void> {
  const owners = await tx.membership.findMany({
    where: { businessId, role: "OWNER", status: "ACTIVE" },
    select: { id: true },
  });
  if (owners.length === 1 && owners[0]?.id === membershipId) {
    throw new ConflictError("A business needs at least one active owner. Make someone else an owner first.");
  }
}

async function assertLocationsExist(tx: Tx, businessId: string, locationIds: string[]): Promise<void> {
  if (locationIds.length === 0) return;
  const found = await tx.location.count({ where: { businessId, id: { in: locationIds }, active: true } });
  if (found !== new Set(locationIds).size) throw new ValidationError("One of the chosen locations doesn't exist.");
}

export async function updateMember(tx: Tx, actor: Actor, input: z.output<typeof updateMemberSchema>): Promise<void> {
  const member = await tx.membership.findFirst({
    where: { id: input.membershipId, businessId: actor.businessId },
    include: { locations: true },
  });
  if (!member) throw new NotFoundError("Member");
  if (member.role === "OWNER" && input.role !== "OWNER") await assertNotLastOwner(tx, actor.businessId, member.id);

  const locationIds = input.allLocations ? [] : [...new Set(input.locationIds)];
  await assertLocationsExist(tx, actor.businessId, locationIds);

  await tx.membership.update({ where: { id: member.id }, data: { role: input.role, allLocations: input.allLocations } });
  await tx.membershipLocation.deleteMany({ where: { membershipId: member.id } });
  if (locationIds.length > 0) {
    await tx.membershipLocation.createMany({
      data: locationIds.map((locationId) => ({ businessId: actor.businessId, membershipId: member.id, locationId })),
    });
  }
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Membership",
    entityId: member.id,
    before: { role: member.role, allLocations: member.allLocations, locationIds: member.locations.map((l) => l.locationId) },
    after: { role: input.role, allLocations: input.allLocations, locationIds },
  });
}

/** Removes a user's access and signs them out everywhere (spec §3). Their history stays. */
export async function deactivateMember(tx: Tx, actor: Actor, membershipId: string): Promise<void> {
  const member = await tx.membership.findFirst({ where: { id: membershipId, businessId: actor.businessId } });
  if (!member) throw new NotFoundError("Member");
  if (member.status === "DEACTIVATED") return;
  if (member.userId === actor.userId) throw new ConflictError("You can't remove yourself.");
  if (member.role === "OWNER") await assertNotLastOwner(tx, actor.businessId, member.id);

  await tx.membership.update({ where: { id: member.id }, data: { status: "DEACTIVATED" } });
  await tx.session.deleteMany({ where: { userId: member.userId } });
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Membership",
    entityId: member.id,
    before: { status: "ACTIVE" },
    after: { status: "DEACTIVATED" },
  });
}

export async function reactivateMember(tx: Tx, actor: Actor, membershipId: string, maxUsers: number | null): Promise<void> {
  const member = await tx.membership.findFirst({ where: { id: membershipId, businessId: actor.businessId } });
  if (!member) throw new NotFoundError("Member");
  if (member.status === "ACTIVE") return;
  await assertSeatAvailable(tx, actor.businessId, maxUsers);
  await tx.membership.update({ where: { id: member.id }, data: { status: "ACTIVE" } });
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Membership",
    entityId: member.id,
    before: { status: "DEACTIVATED" },
    after: { status: "ACTIVE" },
  });
}

export { assertLocationsExist };
