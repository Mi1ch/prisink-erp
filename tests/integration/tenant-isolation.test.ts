import { beforeAll, describe, expect, it } from "vitest";
import { appDb } from "@/lib/db/client";
import { withTenant, withUser, type Tx } from "@/lib/db/tenant";
import { createBusiness, createUser } from "../helpers/factories";

/**
 * Proves one tenant cannot read, modify or reference another tenant's data (spec §3),
 * using the real erp_app connection and the real migrations.
 */

let userA: { id: string };
let userB: { id: string };
let bizA: string;
let bizB: string;

async function defaultTaxRate(tx: Tx, businessId: string) {
  return tx.taxRate.findFirstOrThrow({ where: { businessId, isDefault: true } });
}

async function addProduct(scope: { businessId: string; userId: string }, name: string) {
  return withTenant(scope, async (tx) => {
    const rate = await defaultTaxRate(tx, scope.businessId);
    return tx.product.create({ data: { businessId: scope.businessId, name, sellingPrice: 1000n, taxRateId: rate.id } });
  });
}

beforeAll(async () => {
  userA = await createUser("Owner A");
  userB = await createUser("Owner B");
  bizA = (await createBusiness(userA.id, { name: "Alpha Stores" })).businessId;
  bizB = (await createBusiness(userB.id, { name: "Beta Traders" })).businessId;
  await addProduct({ businessId: bizA, userId: userA.id }, "Alpha Sugar 2kg");
  await addProduct({ businessId: bizB, userId: userB.id }, "Beta Cooking Oil 2L");
});

describe("tenant isolation (RLS)", () => {
  it("only returns the active tenant's rows, even without a where clause", async () => {
    const names = await withTenant({ businessId: bizA, userId: userA.id }, async (tx) => {
      const products = await tx.product.findMany(); // deliberately unscoped
      const customers = await tx.customer.findMany();
      const accounts = await tx.ledgerAccount.findMany();
      return { products: products.map((p) => p.name), customerBiz: new Set(customers.map((c) => c.businessId)), accountBiz: new Set(accounts.map((a) => a.businessId)) };
    });
    expect(names.products).toEqual(["Alpha Sugar 2kg"]);
    expect([...names.customerBiz]).toEqual([bizA]);
    expect([...names.accountBiz]).toEqual([bizA]);
  });

  it("cannot read another tenant's row by id", async () => {
    const otherProduct = await withTenant({ businessId: bizB, userId: userB.id }, (tx) => tx.product.findFirstOrThrow());
    const found = await withTenant({ businessId: bizA, userId: userA.id }, (tx) => tx.product.findUnique({ where: { id: otherProduct.id } }));
    expect(found).toBeNull();
  });

  it("cannot update or 'delete' another tenant's rows", async () => {
    const otherCustomer = await withTenant({ businessId: bizB, userId: userB.id }, (tx) => tx.customer.findFirstOrThrow());
    const { count } = await withTenant({ businessId: bizA, userId: userA.id }, (tx) =>
      tx.customer.updateMany({ where: { id: otherCustomer.id }, data: { name: "Hacked" } }),
    );
    expect(count).toBe(0);
    const after = await withTenant({ businessId: bizB, userId: userB.id }, (tx) => tx.customer.findUniqueOrThrow({ where: { id: otherCustomer.id } }));
    expect(after.name).toBe(otherCustomer.name);
  });

  it("rejects writes that claim another tenant's businessId", async () => {
    await expect(
      withTenant({ businessId: bizA, userId: userA.id }, async (tx) => {
        const rate = await defaultTaxRate(tx, bizA);
        return tx.product.create({ data: { businessId: bizB, name: "Smuggled", sellingPrice: 1n, taxRateId: rate.id } });
      }),
    ).rejects.toThrow(/row-level security/i);
  });

  it("rejects references to another tenant's records (composite foreign keys)", async () => {
    // Read B's tax rate id with B's scope, then try to use it from A.
    const foreignRate = await withTenant({ businessId: bizB, userId: userB.id }, (tx) => defaultTaxRate(tx, bizB));
    await expect(
      withTenant({ businessId: bizA, userId: userA.id }, (tx) =>
        tx.product.create({ data: { businessId: bizA, name: "Cross-linked", sellingPrice: 1n, taxRateId: foreignRate.id } }),
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it("returns nothing when no tenant is set", async () => {
    expect(await appDb.product.findMany()).toEqual([]);
    expect(await appDb.business.findMany()).toEqual([]);
    await expect(appDb.customer.create({ data: { businessId: bizA, name: "No scope" } })).rejects.toThrow(/row-level security/i);
  });

  it("lets a user see only their own memberships and businesses", async () => {
    const result = await withUser(userA.id, async (tx) => ({
      memberships: await tx.membership.findMany(),
      businesses: await tx.business.findMany({ select: { id: true } }),
      products: await tx.product.findMany(),
    }));
    expect(result.memberships.map((m) => m.businessId)).toEqual([bizA]);
    expect(result.businesses.map((b) => b.id)).toEqual([bizA]);
    expect(result.products).toEqual([]); // business data still needs a tenant scope
  });

  it("denies the app role access to platform tables", async () => {
    await expect(appDb.subscription.findMany()).rejects.toThrow(/permission denied/i);
    await expect(appDb.sizeTier.findMany()).rejects.toThrow(/permission denied/i);
  });

  it("makes audit logs append-only and blocks hard deletes of business records", async () => {
    await expect(
      withTenant({ businessId: bizA, userId: userA.id }, (tx) => tx.auditLog.updateMany({ data: { reason: "rewrite history" } })),
    ).rejects.toThrow(/permission denied/i);
    await expect(
      withTenant({ businessId: bizA, userId: userA.id }, (tx) => tx.customer.deleteMany({ where: { businessId: bizA } })),
    ).rejects.toThrow(/permission denied/i);
  });
});
