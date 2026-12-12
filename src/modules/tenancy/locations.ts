import type { z } from "zod";
import type { Tx } from "@/lib/db/tenant";
import { ConflictError, LimitReachedError, NotFoundError } from "@/lib/errors";
import { audit } from "@/modules/audit/service";
import type { Actor } from "./members";
import type { locationSchema } from "./schemas";

export async function listLocations(tx: Tx, businessId: string) {
  return tx.location.findMany({
    where: { businessId },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    select: { id: true, name: true, address: true, isDefault: true, active: true },
  });
}

export async function saveLocation(
  tx: Tx,
  actor: Actor,
  input: z.output<typeof locationSchema>,
  maxLocations: number | null,
): Promise<{ id: string }> {
  const duplicate = await tx.location.findFirst({
    where: { businessId: actor.businessId, name: { equals: input.name, mode: "insensitive" }, NOT: input.id ? { id: input.id } : undefined },
  });
  if (duplicate) throw new ConflictError("A location with that name already exists.");

  const activeCount = await tx.location.count({ where: { businessId: actor.businessId, active: true } });

  if (!input.id) {
    if (maxLocations !== null && activeCount >= maxLocations) {
      throw new LimitReachedError(`Your plan allows ${maxLocations} location${maxLocations === 1 ? "" : "s"}. Move up a tier in Billing to add more.`);
    }
    const created = await tx.location.create({
      data: { businessId: actor.businessId, name: input.name, address: input.address },
    });
    await audit(tx, { businessId: actor.businessId, actorUserId: actor.userId, action: "CREATE", entityType: "Location", entityId: created.id, after: { name: input.name } });
    return { id: created.id };
  }

  const current = await tx.location.findFirst({ where: { id: input.id, businessId: actor.businessId } });
  if (!current) throw new NotFoundError("Location");
  if (current.isDefault && !input.active) throw new ConflictError("The main location can't be deactivated.");
  if (!current.active && input.active && maxLocations !== null && activeCount >= maxLocations) {
    throw new LimitReachedError(`Your plan allows ${maxLocations} active location${maxLocations === 1 ? "" : "s"}.`);
  }
  await tx.location.update({ where: { id: current.id }, data: { name: input.name, address: input.address ?? null, active: input.active } });
  await audit(tx, {
    businessId: actor.businessId,
    actorUserId: actor.userId,
    action: "UPDATE",
    entityType: "Location",
    entityId: current.id,
    before: { name: current.name, address: current.address, active: current.active },
    after: { name: input.name, address: input.address ?? null, active: input.active },
  });
  return { id: current.id };
}
