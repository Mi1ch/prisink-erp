import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { platformDb } from "@/lib/db/platform";
import { withTenant } from "@/lib/db/tenant";
import { loadSubscriptionAccess } from "@/lib/modules";
import { registerBusiness } from "@/modules/tenancy/registration";
import { createUser } from "../helpers/factories";

const baseInput = {
  name: "Kabwe Hardware",
  phone: "0966 555 123",
  address: "Freedom Way, Kabwe",
  industry: "Hardware store" as const,
  priceEntryMode: "TAX_INCLUSIVE" as const,
  financialYearStartMonth: 1,
};

describe("business registration", () => {
  it("creates the business, owner, defaults and a 14-day trial with every module", async () => {
    const user = await createUser("Owner");
    const businessId = randomUUID();
    const now = new Date("2026-10-29T08:00:00Z");
    const result = await registerBusiness(user.id, { ...baseInput, businessId, taxRegime: "VAT" }, platformDb, now);
    expect(result).toEqual({ businessId, created: true });

    const counts = await withTenant({ businessId, userId: user.id }, async (tx) => ({
      membership: await tx.membership.findFirstOrThrow({ where: { businessId } }),
      business: await tx.business.findUniqueOrThrow({ where: { id: businessId } }),
      locations: await tx.location.findMany(),
      taxRates: await tx.taxRate.findMany({ orderBy: { rate: "desc" } }),
      systemAccounts: await tx.ledgerAccount.count({ where: { systemKey: { not: null } } }),
      moneyAccounts: await tx.moneyAccount.count(),
      paymentMethods: await tx.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } }),
      sequences: await tx.documentSequence.count(),
      walkIn: await tx.customer.count({ where: { isWalkIn: true } }),
      expenseCategories: await tx.expenseCategory.count(),
      financialYears: await tx.financialYear.count(),
      audit: await tx.auditLog.count({ where: { entityType: "Business" } }),
    }));

    expect(counts.membership).toMatchObject({ userId: user.id, role: "OWNER", allLocations: true });
    expect(counts.business.phone).toBe("+260966555123"); // normalised
    expect(counts.locations).toHaveLength(1);
    expect(counts.locations[0]).toMatchObject({ name: "Main", isDefault: true });
    expect(counts.taxRates.map((t) => [t.kind, t.rate.toString(), t.isDefault])).toEqual([
      ["VAT_STANDARD", "16", true],
      ["VAT_ZERO_RATED", "0", false],
      ["VAT_EXEMPT", "0", false],
    ]);
    expect(counts.systemAccounts).toBe(19);
    expect(counts.moneyAccounts).toBe(5);
    expect(counts.paymentMethods.map((p) => p.name)).toEqual(["Cash", "MTN MoMo", "Airtel Money", "Bank Transfer", "Card"]);
    expect(counts.paymentMethods[0]?.isCash).toBe(true);
    expect(counts.sequences).toBe(16);
    expect(counts.walkIn).toBe(1);
    expect(counts.expenseCategories).toBeGreaterThan(5);
    expect(counts.financialYears).toBe(1);
    expect(counts.audit).toBe(1);

    const access = await loadSubscriptionAccess(businessId, now);
    expect(access.status).toBe("TRIALING");
    expect(access.trialDaysLeft).toBe(14);
    expect(access.writable).toBe(true);
    expect([...access.modules].sort()).toEqual(["ACCOUNTING", "CORE", "EXPENSES", "INVENTORY", "PURCHASES", "SALES"]);
  });

  it("is safe to submit twice", async () => {
    const user = await createUser();
    const businessId = randomUUID();
    await registerBusiness(user.id, { ...baseInput, businessId, taxRegime: "NONE" });
    const again = await registerBusiness(user.id, { ...baseInput, businessId, taxRegime: "NONE" });
    expect(again).toEqual({ businessId, created: false });
    expect(await platformDb.membership.count({ where: { businessId } })).toBe(1);
  });

  it("refuses to take over someone else's business id", async () => {
    const owner = await createUser();
    const intruder = await createUser();
    const businessId = randomUUID();
    await registerBusiness(owner.id, { ...baseInput, businessId, taxRegime: "VAT" });
    await expect(registerBusiness(intruder.id, { ...baseInput, businessId, taxRegime: "VAT" })).rejects.toThrow(/already exists/);
  });

  it("seeds tax rates to match the tax regime", async () => {
    const user = await createUser();
    const tot = randomUUID();
    await registerBusiness(user.id, { ...baseInput, businessId: tot, taxRegime: "TURNOVER_TAX" });
    const kinds = await withTenant({ businessId: tot, userId: user.id }, (tx) => tx.taxRate.findMany({ select: { kind: true, isDefault: true } }));
    expect(kinds).toEqual(
      expect.arrayContaining([
        { kind: "VAT_EXEMPT", isDefault: true },
        { kind: "TURNOVER_TAX", isDefault: false },
      ]),
    );
  });

  it("rejects invalid input", async () => {
    const user = await createUser();
    await expect(
      registerBusiness(user.id, { ...baseInput, businessId: randomUUID(), taxRegime: "VAT", phone: "12345", tpin: "12" }),
    ).rejects.toThrow();
  });
});
