import { randomUUID } from "node:crypto";
import type { z } from "zod";
import type { Tx } from "@/lib/db/tenant";
import { ValidationError } from "@/lib/errors";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, getStorage } from "@/lib/storage";
import { audit } from "@/modules/audit/service";
import type { Actor } from "./members";
import type { updateBusinessSchema } from "./schemas";

export async function getBusinessProfile(tx: Tx, businessId: string) {
  return tx.business.findUniqueOrThrow({
    where: { id: businessId },
    select: {
      id: true,
      name: true,
      tradingName: true,
      tpin: true,
      phone: true,
      email: true,
      address: true,
      industry: true,
      logoKey: true,
      currency: true,
      taxRegime: true,
      priceEntryMode: true,
      financialYearStartMonth: true,
    },
  });
}

export async function updateBusinessProfile(tx: Tx, actor: Actor, input: z.output<typeof updateBusinessSchema>): Promise<void> {
  const before = await getBusinessProfile(tx, actor.businessId);
  const data = {
    name: input.name,
    tradingName: input.tradingName ?? null,
    tpin: input.tpin ?? null,
    phone: input.phone,
    email: input.email ?? null,
    address: input.address,
    industry: input.industry,
    priceEntryMode: input.priceEntryMode,
  };
  await tx.business.update({ where: { id: actor.businessId }, data });
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Business",
    entityId: actor.businessId,
    before: { ...before, logoKey: undefined },
    after: data,
  });
}

const EXTENSIONS: Record<(typeof ALLOWED_IMAGE_TYPES)[number], string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function validateLogo(file: { type: string; size: number }): (typeof ALLOWED_IMAGE_TYPES)[number] {
  const type = ALLOWED_IMAGE_TYPES.find((t) => t === file.type);
  if (!type) throw new ValidationError("The logo must be a PNG, JPG or WebP image.");
  if (file.size > MAX_IMAGE_BYTES) throw new ValidationError("The logo must be smaller than 2 MB.");
  return type;
}

/** Stores a new logo and points the business at it. The previous file is kept (audit trail). */
export async function setBusinessLogo(tx: Tx, actor: Actor, file: { type: string; size: number; bytes: Buffer }): Promise<string> {
  const type = validateLogo(file);
  const key = `businesses/${actor.businessId}/logo-${randomUUID()}.${EXTENSIONS[type]}`;
  await getStorage().put(key, file.bytes, type);
  await tx.business.update({ where: { id: actor.businessId }, data: { logoKey: key } });
  await audit(tx, { businessId: actor.businessId, actorUserId: actor.userId, action: "UPDATE", entityType: "Business", entityId: actor.businessId, after: { logoKey: key } });
  return key;
}
