import type { PrismaClient } from "@prisma/client";
import { registerBusiness } from "../../src/modules/tenancy/registration";
import { ensureUser } from "./users";

/** Fixed id so re-running the seed finds the same business. */
export const DEMO_BUSINESS_ID = "0199a000-0000-7000-8000-000000000001";

export const DEMO_USERS = {
  owner: { name: "Mutale Banda", email: "owner@demo.prisink.test" },
  manager: { name: "Chanda Phiri", email: "manager@demo.prisink.test" },
  cashier: { name: "Bwalya Mwale", email: "cashier@demo.prisink.test" },
} as const;

/**
 * Phase 1 demo tenant: a small retail store with a shop and a back store, an owner, a
 * manager and a cashier who can only use the shop. Products, customers, suppliers and a week
 * of transactions are added by the Phase 2–4 seeds.
 */
export async function seedDemoBusiness(db: PrismaClient, password: string): Promise<void> {
  const ownerId = await ensureUser(db, { ...DEMO_USERS.owner, password });
  const managerId = await ensureUser(db, { ...DEMO_USERS.manager, password });
  const cashierId = await ensureUser(db, { ...DEMO_USERS.cashier, password });

  await registerBusiness(
    ownerId,
    {
      businessId: DEMO_BUSINESS_ID,
      name: "Chilenje Mini Mart Ltd",
      tradingName: "Chilenje Mini Mart",
      tpin: "1001234567",
      phone: "0977 123456",
      email: "shop@demo.prisink.test",
      address: "Shop 4, Chilenje Market, Lusaka",
      industry: "Retail shop",
      taxRegime: "VAT",
      priceEntryMode: "TAX_INCLUSIVE",
      financialYearStartMonth: 1,
    },
    db,
  );

  const shop = await db.location.findFirstOrThrow({ where: { businessId: DEMO_BUSINESS_ID, isDefault: true } });
  if (shop.name === "Main") await db.location.update({ where: { id: shop.id }, data: { name: "Shop" } });
  if (!(await db.location.findFirst({ where: { businessId: DEMO_BUSINESS_ID, name: "Back store" } }))) {
    await db.location.create({ data: { businessId: DEMO_BUSINESS_ID, name: "Back store", address: "Behind Shop 4, Chilenje Market" } });
  }

  await db.membership.upsert({
    where: { businessId_userId: { businessId: DEMO_BUSINESS_ID, userId: managerId } },
    update: {},
    create: { businessId: DEMO_BUSINESS_ID, userId: managerId, role: "MANAGER", allLocations: true },
  });
  const cashier = await db.membership.upsert({
    where: { businessId_userId: { businessId: DEMO_BUSINESS_ID, userId: cashierId } },
    update: {},
    create: { businessId: DEMO_BUSINESS_ID, userId: cashierId, role: "CASHIER", allLocations: false },
  });
  await db.membershipLocation.upsert({
    where: { membershipId_locationId: { membershipId: cashier.id, locationId: shop.id } },
    update: {},
    create: { businessId: DEMO_BUSINESS_ID, membershipId: cashier.id, locationId: shop.id },
  });
}
