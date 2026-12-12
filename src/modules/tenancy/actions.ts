"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { tenantAction, toActionError, validationFailure, type ActionResult } from "@/lib/actions";
import { getAppContext, listMemberships, requireSessionUser, setActiveBusiness } from "@/lib/auth/context";
import { withTenant } from "@/lib/db/tenant";
import { ForbiddenError, ValidationError } from "@/lib/errors";
import { authorize } from "@/lib/permissions";
import { setBusinessLogo, updateBusinessProfile } from "./business";
import { acceptInvitation, createInvitation, resendInvitation, revokeInvitation } from "./invitations";
import { saveLocation } from "./locations";
import { deactivateMember, reactivateMember, updateMember } from "./members";
import { registerBusiness } from "./registration";
import {
  idSchema,
  inviteSchema,
  locationSchema,
  registerBusinessSchema,
  updateBusinessSchema,
  updateMemberSchema,
  type RegisterBusinessInput,
} from "./schemas";

// --- Onboarding --------------------------------------------------------------------

export async function registerBusinessAction(input: RegisterBusinessInput): Promise<ActionResult<{ businessId: string }>> {
  try {
    const user = await requireSessionUser();
    const parsed = registerBusinessSchema.safeParse(input);
    if (!parsed.success) return validationFailure(parsed.error);
    const { businessId } = await registerBusiness(user.id, parsed.data);
    await setActiveBusiness(user.sessionId, businessId);
    return { ok: true, data: { businessId } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function switchBusinessAction(businessId: string): Promise<ActionResult<null>> {
  try {
    const user = await requireSessionUser();
    const memberships = await listMemberships(user.id);
    if (!memberships.some((m) => m.businessId === businessId)) throw new ForbiddenError("You're not a member of that business.");
    await setActiveBusiness(user.sessionId, businessId);
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (err) {
    return toActionError(err);
  }
}

// --- Business profile ---------------------------------------------------------------

export const updateBusinessAction = tenantAction({ schema: updateBusinessSchema, action: "business.update" }, async (input, ctx, tx) => {
  await updateBusinessProfile(tx, { businessId: ctx.business.id, userId: ctx.user.id }, input);
  revalidatePath("/", "layout");
  return null;
});

export async function uploadLogoAction(formData: FormData): Promise<ActionResult<null>> {
  try {
    const ctx = await getAppContext();
    authorize(ctx, "business.update");
    const file = formData.get("logo");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("Choose an image to upload.");
    const bytes = Buffer.from(await file.arrayBuffer());
    await withTenant({ businessId: ctx.business.id, userId: ctx.user.id }, (tx) =>
      setBusinessLogo(tx, { businessId: ctx.business.id, userId: ctx.user.id }, { type: file.type, size: file.size, bytes }),
    );
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (err) {
    return toActionError(err);
  }
}

// --- Users & invitations ------------------------------------------------------------

export const inviteMemberAction = tenantAction({ schema: inviteSchema, action: "users.manage" }, async (input, ctx, tx) => {
  const result = await createInvitation(
    tx,
    { businessId: ctx.business.id, userId: ctx.user.id, businessName: ctx.business.name, inviterName: ctx.user.name, maxUsers: ctx.access.maxUsers },
    input,
  );
  revalidatePath("/settings/users");
  return result;
});

export const resendInvitationAction = tenantAction({ schema: idSchema, action: "users.manage" }, async ({ id }, ctx, tx) => {
  await resendInvitation(
    tx,
    { businessId: ctx.business.id, userId: ctx.user.id, businessName: ctx.business.name, inviterName: ctx.user.name, maxUsers: ctx.access.maxUsers },
    id,
  );
  return null;
});

export const revokeInvitationAction = tenantAction({ schema: idSchema, action: "users.manage" }, async ({ id }, ctx, tx) => {
  await revokeInvitation(tx, { businessId: ctx.business.id, userId: ctx.user.id }, id);
  revalidatePath("/settings/users");
  return null;
});

export const updateMemberAction = tenantAction({ schema: updateMemberSchema, action: "users.manage" }, async (input, ctx, tx) => {
  await updateMember(tx, { businessId: ctx.business.id, userId: ctx.user.id }, input);
  revalidatePath("/settings/users");
  return null;
});

export const deactivateMemberAction = tenantAction({ schema: idSchema, action: "users.manage" }, async ({ id }, ctx, tx) => {
  await deactivateMember(tx, { businessId: ctx.business.id, userId: ctx.user.id }, id);
  revalidatePath("/settings/users");
  return null;
});

export const reactivateMemberAction = tenantAction({ schema: idSchema, action: "users.manage" }, async ({ id }, ctx, tx) => {
  await reactivateMember(tx, { businessId: ctx.business.id, userId: ctx.user.id }, id, ctx.access.maxUsers);
  revalidatePath("/settings/users");
  return null;
});

export async function acceptInvitationAction(token: string): Promise<ActionResult<{ businessId: string }>> {
  try {
    const user = await requireSessionUser();
    const parsed = z.string().min(20).max(200).safeParse(token);
    if (!parsed.success) throw new ValidationError("This invitation link is incomplete.");
    const { businessId } = await acceptInvitation({ id: user.id, email: user.email }, parsed.data);
    await setActiveBusiness(user.sessionId, businessId);
    return { ok: true, data: { businessId } };
  } catch (err) {
    return toActionError(err);
  }
}

// --- Locations ----------------------------------------------------------------------

export const saveLocationAction = tenantAction({ schema: locationSchema, action: "locations.manage" }, async (input, ctx, tx) => {
  const result = await saveLocation(tx, { businessId: ctx.business.id, userId: ctx.user.id }, input, ctx.access.maxLocations);
  revalidatePath("/settings/locations");
  return result;
});
