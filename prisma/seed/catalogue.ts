import type { ModuleCode, PrismaClient } from "@prisma/client";

/**
 * Pricing catalogue. ALL PRICES ARE PLACEHOLDERS (spec §10 #9) — replace before Phase 5 goes
 * live. Amounts are ngwee per month (K150.00 = 15000n).
 */

const MODULES: { code: ModuleCode; name: string; description: string; isCore?: boolean; requires?: ModuleCode[] }[] = [
  { code: "CORE", name: "Core", description: "Dashboard, settings, users, product catalogue and customers.", isCore: true },
  { code: "SALES", name: "Sales", description: "Quick Sale, tills, quotations, invoices, payments and returns." },
  { code: "INVENTORY", name: "Inventory", description: "Stock levels, locations, batches, adjustments, transfers and imports." },
  { code: "PURCHASES", name: "Purchases", description: "Suppliers, purchase orders, goods received and supplier bills.", requires: ["INVENTORY"] },
  { code: "EXPENSES", name: "Expenses", description: "Expenses by category, receipt photos and recurring expenses." },
  { code: "ACCOUNTING", name: "Accounting", description: "Money accounts, reconciliation, journals and financial & tax reports." },
];

const TIERS = [
  { code: "micro", name: "Micro", description: "One small shop.", includedUsers: 2, includedLocations: 1, extraUserPriceMonthly: 5_000n },
  { code: "small", name: "Small", description: "A busy shop or two branches.", includedUsers: 5, includedLocations: 2, extraUserPriceMonthly: 6_000n },
  { code: "medium", name: "Medium", description: "Several branches and a back office.", includedUsers: 15, includedLocations: 5, extraUserPriceMonthly: 7_500n },
  { code: "large", name: "Large", description: "Unlimited users and locations.", includedUsers: null, includedLocations: null, extraUserPriceMonthly: null },
] as const;

// Monthly module prices per tier, in tier order (micro, small, medium, large).
const MODULE_PRICES: Partial<Record<ModuleCode, [bigint, bigint, bigint, bigint]>> = {
  SALES: [15_000n, 20_000n, 30_000n, 45_000n],
  INVENTORY: [12_000n, 16_000n, 24_000n, 36_000n],
  PURCHASES: [8_000n, 11_000n, 16_000n, 24_000n],
  EXPENSES: [5_000n, 7_000n, 10_000n, 15_000n],
  ACCOUNTING: [12_000n, 16_000n, 24_000n, 36_000n],
};

const BUNDLES: { code: string; name: string; description: string; modules: ModuleCode[]; prices: [bigint, bigint, bigint, bigint] }[] = [
  {
    code: "retail-starter",
    name: "Retail Starter",
    description: "Sell and track stock.",
    modules: ["SALES", "INVENTORY"],
    prices: [22_000n, 30_000n, 45_000n, 65_000n],
  },
  {
    code: "full-erp",
    name: "Full ERP",
    description: "Every module.",
    modules: ["SALES", "INVENTORY", "PURCHASES", "EXPENSES", "ACCOUNTING"],
    prices: [42_000n, 56_000n, 85_000n, 125_000n],
  },
];

const TERMS = [
  { months: 1, discountPercent: "0" },
  { months: 3, discountPercent: "5" },
  { months: 6, discountPercent: "10" },
  { months: 12, discountPercent: "15" },
];

const EFFECTIVE_FROM = new Date("2026-01-01T00:00:00Z");

/** Idempotent: safe to run repeatedly. Doesn't overwrite prices an admin has changed. */
export async function seedCatalogue(db: PrismaClient): Promise<void> {
  for (const [i, m] of MODULES.entries()) {
    await db.platformModule.upsert({
      where: { code: m.code },
      update: {},
      create: { code: m.code, name: m.name, description: m.description, isCore: m.isCore ?? false, requires: m.requires ?? [], sortOrder: i },
    });
  }

  const tierIds: string[] = [];
  for (const [i, t] of TIERS.entries()) {
    const tier = await db.sizeTier.upsert({ where: { code: t.code }, update: {}, create: { ...t, sortOrder: i } });
    tierIds.push(tier.id);
  }

  for (const [code, prices] of Object.entries(MODULE_PRICES) as [ModuleCode, bigint[]][]) {
    for (const [i, tierId] of tierIds.entries()) {
      await db.modulePrice.upsert({
        where: { moduleCode_tierId_effectiveFrom: { moduleCode: code, tierId, effectiveFrom: EFFECTIVE_FROM } },
        update: {},
        create: { moduleCode: code, tierId, priceMonthly: prices[i]!, effectiveFrom: EFFECTIVE_FROM },
      });
    }
  }

  for (const [i, b] of BUNDLES.entries()) {
    const bundle = await db.bundle.upsert({
      where: { code: b.code },
      update: {},
      create: { code: b.code, name: b.name, description: b.description, sortOrder: i },
    });
    for (const moduleCode of b.modules) {
      await db.bundleModule.upsert({
        where: { bundleId_moduleCode: { bundleId: bundle.id, moduleCode } },
        update: {},
        create: { bundleId: bundle.id, moduleCode },
      });
    }
    for (const [t, tierId] of tierIds.entries()) {
      await db.bundlePrice.upsert({
        where: { bundleId_tierId_effectiveFrom: { bundleId: bundle.id, tierId, effectiveFrom: EFFECTIVE_FROM } },
        update: {},
        create: { bundleId: bundle.id, tierId, priceMonthly: b.prices[t]!, effectiveFrom: EFFECTIVE_FROM },
      });
    }
  }

  for (const term of TERMS) {
    await db.billingTerm.upsert({ where: { months: term.months }, update: {}, create: term });
  }
}
