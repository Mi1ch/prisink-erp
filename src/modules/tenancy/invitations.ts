import { createHash, randomBytes } from "node:crypto";
import type { MembershipRole, PrismaClient } from "@prisma/client";
import type { z } from "zod";
import { appUrl } from "@/lib/app-url";
import { platformDb } from "@/lib/db/platform";
import type { Tx } from "@/lib/db/tenant";
import { getEmailSender } from "@/lib/email";
import { invitationMessage } from "@/lib/email/templates";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { loadSubscriptionAccess } from "@/lib/modules";
import { ROLE_LABELS } from "@/lib/permissions";
import { audit } from "@/modules/audit/service";
import { assertLocationsExist, assertSeatAvailable, seatsInUse, type Actor } from "./members";
import type { inviteSchema } from "./schemas";

export const INVITATION_DAYS = 7;

function newToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function inviteUrl(token: string): string {
  return `${appUrl()}/invite/${token}`;
}

interface InviteContext extends Actor {
  businessName: string;
  inviterName: string;
  maxUsers: number | null;
}

/** Invites someone by email with a role and optional location restriction (spec §4.1). */
export async function createInvitation(tx: Tx, ctx: InviteContext, input: z.output<typeof inviteSchema>): Promise<{ id: string }> {
  const existingMember = await tx.membership.findFirst({
    where: { businessId: ctx.businessId, user: { email: input.email } },
    select: { status: true },
  });
  if (existingMember?.status === "ACTIVE") throw new ConflictError("That person is already a member of this business.");

  // Replace any earlier pending invitation for the same email.
  await tx.invitation.updateMany({
    where: { businessId: ctx.businessId, email: input.email, status: "PENDING" },
    data: { status: "REVOKED" },
  });
  await assertSeatAvailable(tx, ctx.businessId, ctx.maxUsers);

  const locationIds = input.allLocations ? [] : [...new Set(input.locationIds)];
  await assertLocationsExist(tx, ctx.businessId, locationIds);

  const { token, tokenHash } = newToken();
  const invitation = await tx.invitation.create({
    data: {
      businessId: ctx.businessId,
      email: input.email,
      role: input.role,
      allLocations: input.allLocations,
      locationIds,
      tokenHash,
      invitedById: ctx.userId,
      expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  await audit(tx, {
    businessId: ctx.businessId,
    actorUserId: ctx.userId,
    action: "CREATE",
    entityType: "Invitation",
    entityId: invitation.id,
    after: { email: input.email, role: input.role },
  });
  // Sent inside the transaction: if the email can't be sent, no invitation is left behind.
  await getEmailSender().send(
    invitationMessage(input.email, ctx.businessName, ctx.inviterName, ROLE_LABELS[input.role], inviteUrl(token)),
  );
  return { id: invitation.id };
}

export async function revokeInvitation(tx: Tx, actor: Actor, invitationId: string): Promise<void> {
  const { count } = await tx.invitation.updateMany({
    where: { id: invitationId, businessId: actor.businessId, status: "PENDING" },
    data: { status: "REVOKED" },
  });
  if (count === 0) throw new NotFoundError("Invitation");
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Invitation",
    entityId: invitationId,
    after: { status: "REVOKED" },
  });
}

export async function resendInvitation(tx: Tx, ctx: InviteContext, invitationId: string): Promise<void> {
  const invitation = await tx.invitation.findFirst({ where: { id: invitationId, businessId: ctx.businessId, status: "PENDING" } });
  if (!invitation) throw new NotFoundError("Invitation");
  const { token, tokenHash } = newToken();
  await tx.invitation.update({
    where: { id: invitation.id },
    data: { tokenHash, expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000) },
  });
  await getEmailSender().send(
    invitationMessage(invitation.email, ctx.businessName, ctx.inviterName, ROLE_LABELS[invitation.role], inviteUrl(token)),
  );
}

export interface InvitationPreview {
  businessName: string;
  email: string;
  role: MembershipRole;
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
}

/** Looks up an invitation by its link token (no tenant yet, so platform connection). */
export async function previewInvitation(token: string, db: PrismaClient = platformDb): Promise<InvitationPreview | null> {
  const inv = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { business: { select: { name: true } } },
  });
  if (!inv) return null;
  const status = inv.status === "PENDING" && inv.expiresAt <= new Date() ? "EXPIRED" : inv.status;
  return { businessName: inv.business.name, email: inv.email, role: inv.role, status };
}

/**
 * Accepts an invitation for the signed-in user. The user's verified email must match the
 * invited address. Creates (or reactivates) the membership with the invited role/locations.
 */
export async function acceptInvitation(
  user: { id: string; email: string },
  token: string,
  db: PrismaClient = platformDb,
): Promise<{ businessId: string }> {
  const inv = await db.invitation.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!inv) throw new NotFoundError("Invitation");
  if (inv.status !== "PENDING" || inv.expiresAt <= new Date()) {
    throw new ConflictError("This invitation is no longer valid. Ask the business owner to send a new one.");
  }
  const account = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { email: true, emailVerified: true } });
  if (account.email.toLowerCase() !== inv.email.toLowerCase()) {
    throw new ForbiddenError(`This invitation was sent to ${inv.email}. Sign in with that email address to accept it.`);
  }
  if (!account.emailVerified) throw new ForbiddenError("Confirm your email address before accepting the invitation.");

  const access = await loadSubscriptionAccess(inv.businessId);

  await db.$transaction(async (tx) => {
    const existing = await tx.membership.findUnique({
      where: { businessId_userId: { businessId: inv.businessId, userId: user.id } },
    });
    // The pending invitation already holds a seat; accepting converts it to a member.
    if (access.maxUsers !== null && !existing) {
      const used = await seatsInUse(tx, inv.businessId);
      if (used > access.maxUsers) throw new ConflictError("This business has no free user seats. Ask the owner to add users.");
    }

    const membership = existing
      ? await tx.membership.update({
          where: { id: existing.id },
          data: { role: inv.role, status: "ACTIVE", allLocations: inv.allLocations },
        })
      : await tx.membership.create({
          data: { businessId: inv.businessId, userId: user.id, role: inv.role, allLocations: inv.allLocations },
        });
    await tx.membershipLocation.deleteMany({ where: { membershipId: membership.id } });
    if (!inv.allLocations && inv.locationIds.length > 0) {
      await tx.membershipLocation.createMany({
        data: inv.locationIds.map((locationId) => ({ businessId: inv.businessId, membershipId: membership.id, locationId })),
      });
    }
    await tx.invitation.update({ where: { id: inv.id }, data: { status: "ACCEPTED", acceptedAt: new Date() } });
    await audit(tx, {
      businessId: inv.businessId,
      actorUserId: user.id,
      action: "CREATE",
      entityType: "Membership",
      entityId: membership.id,
      after: { role: inv.role, viaInvitation: inv.id },
    });
  });

  return { businessId: inv.businessId };
}
