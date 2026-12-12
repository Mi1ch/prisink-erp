import { randomUUID } from "node:crypto";
import { platformDb } from "@/lib/db/platform";
import { registerBusiness } from "@/modules/tenancy/registration";
import type { RegisterBusinessInput } from "@/modules/tenancy/schemas";

let counter = 0;

/** A verified user (no password needed for service-level tests). */
export async function createUser(name = "Test User"): Promise<{ id: string; email: string; name: string }> {
  counter += 1;
  const id = randomUUID().replace(/-/g, "");
  const email = `user${counter}-${id.slice(0, 6)}@example.test`;
  await platformDb.user.create({ data: { id, name, email, emailVerified: true } });
  return { id, email, name };
}

/** Registers a business owned by `ownerId` through the real onboarding service. */
export async function createBusiness(
  ownerId: string,
  overrides: Partial<RegisterBusinessInput> = {},
): Promise<{ businessId: string }> {
  const businessId = randomUUID();
  await registerBusiness(ownerId, {
    businessId,
    name: `Test Shop ${businessId.slice(0, 4)}`,
    phone: "0977123456",
    address: "Cairo Road, Lusaka",
    industry: "Retail shop",
    taxRegime: "VAT",
    priceEntryMode: "TAX_INCLUSIVE",
    financialYearStartMonth: 1,
    ...overrides,
  });
  return { businessId };
}

/** Puts a business on a given size tier (to test limits). */
export async function setTier(businessId: string, tierCode: string): Promise<void> {
  const tier = await platformDb.sizeTier.findUniqueOrThrow({ where: { code: tierCode } });
  await platformDb.subscription.update({ where: { businessId }, data: { tierId: tier.id } });
}
