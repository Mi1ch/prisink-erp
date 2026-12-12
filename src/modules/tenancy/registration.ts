import type { PrismaClient } from "@prisma/client";
import { platformDb } from "@/lib/db/platform";
import { ConflictError } from "@/lib/errors";
import { audit } from "@/modules/audit/service";
import { createBusinessDefaults } from "./defaults";
import { registerBusinessSchema, type RegisterBusinessInput } from "./schemas";

export const TRIAL_DAYS = 14;
/** Size tier a new business trials on. Falls back to the first active tier. */
export const TRIAL_TIER_CODE = "small";

/**
 * Creates a business with its owner membership, defaults and a 14-day trial with every
 * module (spec §4.1). Runs on the platform connection because the business doesn't exist
 * yet, so there is no tenant to scope to. Repeating the call with the same businessId
 * returns the existing business instead of failing (double-submit safe).
 */
export async function registerBusiness(
  userId: string,
  rawInput: RegisterBusinessInput,
  db: PrismaClient = platformDb,
  now: Date = new Date(),
): Promise<{ businessId: string; created: boolean }> {
  const input = registerBusinessSchema.parse(rawInput);

  const existing = await db.business.findUnique({
    where: { id: input.businessId },
    select: { memberships: { where: { userId, role: "OWNER" }, select: { id: true } } },
  });
  if (existing) {
    if (existing.memberships.length > 0) return { businessId: input.businessId, created: false };
    throw new ConflictError("This business already exists.");
  }

  const tier =
    (await db.sizeTier.findFirst({ where: { code: TRIAL_TIER_CODE, active: true } })) ??
    (await db.sizeTier.findFirst({ where: { active: true }, orderBy: { sortOrder: "asc" } }));
  if (!tier) throw new Error("No active size tier: seed the pricing catalogue (npm run db:seed).");
  const modules = await db.platformModule.findMany({ where: { active: true }, select: { code: true, isCore: true } });

  await db.$transaction(async (tx) => {
    await tx.business.create({
      data: {
        id: input.businessId,
        name: input.name,
        tradingName: input.tradingName,
        tpin: input.tpin,
        phone: input.phone,
        email: input.email,
        address: input.address,
        industry: input.industry,
        taxRegime: input.taxRegime,
        priceEntryMode: input.priceEntryMode,
        financialYearStartMonth: input.financialYearStartMonth,
        lastActivityAt: now,
      },
    });
    await tx.membership.create({ data: { businessId: input.businessId, userId, role: "OWNER", allLocations: true } });
    await createBusinessDefaults(tx, {
      businessId: input.businessId,
      taxRegime: input.taxRegime,
      financialYearStartMonth: input.financialYearStartMonth,
    });

    const subscription = await tx.subscription.create({
      data: {
        businessId: input.businessId,
        tierId: tier.id,
        status: "TRIALING",
        trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
      },
    });
    await tx.subscriptionModule.createMany({
      data: modules.map((m) => ({ subscriptionId: subscription.id, moduleCode: m.code, source: m.isCore ? "CORE" : "TRIAL" })),
    });

    await audit(tx, {
      businessId: input.businessId,
      actorUserId: userId,
      action: "CREATE",
      entityType: "Business",
      entityId: input.businessId,
      after: { name: input.name, taxRegime: input.taxRegime },
    });
    // ~40 statements: allow for a hosted database with ~100 ms round trips.
  }, { timeout: 60_000, maxWait: 10_000 });

  return { businessId: input.businessId, created: true };
}
