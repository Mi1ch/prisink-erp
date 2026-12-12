import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "@/lib/db/tenant";
import { ConflictError } from "@/lib/errors";
import { idempotent } from "@/lib/idempotency";
import { nextDocumentNumber } from "@/lib/numbering";
import { createBusiness, createUser } from "../helpers/factories";

let scope: { businessId: string; userId: string };

beforeAll(async () => {
  const user = await createUser();
  const { businessId } = await createBusiness(user.id);
  scope = { businessId, userId: user.id };
});

describe("document numbering", () => {
  it("formats numbers with the configured prefix", async () => {
    const n = await withTenant(scope, (tx) => nextDocumentNumber(tx, scope.businessId, "INVOICE"));
    expect(n).toBe("INV-000001");
  });

  it("stays gap-free and unique under concurrent postings", async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, () => withTenant(scope, (tx) => nextDocumentNumber(tx, scope.businessId, "CASH_SALE"))),
    );
    expect(new Set(results).size).toBe(12);
    expect([...results].sort()).toEqual(Array.from({ length: 12 }, (_, i) => `SAL-${String(i + 1).padStart(6, "0")}`));
  });

  it("gives a rolled-back number to the next posting", async () => {
    await expect(
      withTenant(scope, async (tx) => {
        await nextDocumentNumber(tx, scope.businessId, "QUOTE");
        throw new Error("posting failed");
      }),
    ).rejects.toThrow("posting failed");
    const n = await withTenant(scope, (tx) => nextDocumentNumber(tx, scope.businessId, "QUOTE"));
    expect(n).toBe("QUO-000001");
  });
});

describe("idempotency keys", () => {
  it("runs the work once and replays the result on retry", async () => {
    const key = randomUUID();
    let calls = 0;
    const work = async () => {
      calls += 1;
      return { type: "Test", id: "result-1" };
    };
    const req = { businessId: scope.businessId, key, operation: "test.op", payload: { amount: 100n, items: [1, 2] } };
    const first = await withTenant(scope, (tx) => idempotent(tx, req, work));
    const second = await withTenant(scope, (tx) => idempotent(tx, req, work));
    expect(calls).toBe(1);
    expect(first).toEqual({ resultType: "Test", resultId: "result-1", replayed: false });
    expect(second).toEqual({ resultType: "Test", resultId: "result-1", replayed: true });
  });

  it("runs once when two retries race", async () => {
    const key = randomUUID();
    let calls = 0;
    const req = { businessId: scope.businessId, key, operation: "test.race", payload: { x: 1 } };
    const results = await Promise.all(
      [1, 2, 3].map(() =>
        withTenant(scope, (tx) =>
          idempotent(tx, req, async () => {
            calls += 1;
            await new Promise((r) => setTimeout(r, 50));
            return { type: "Test", id: "race" };
          }),
        ),
      ),
    );
    expect(calls).toBe(1);
    expect(results.filter((r) => !r.replayed)).toHaveLength(1);
  });

  it("rejects the same key with a different payload", async () => {
    const key = randomUUID();
    const work = async () => ({ type: "Test", id: "a" });
    await withTenant(scope, (tx) => idempotent(tx, { businessId: scope.businessId, key, operation: "test.op", payload: { a: 1 } }, work));
    await expect(
      withTenant(scope, (tx) => idempotent(tx, { businessId: scope.businessId, key, operation: "test.op", payload: { a: 2 } }, work)),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("lets a failed attempt be retried", async () => {
    const key = randomUUID();
    const req = { businessId: scope.businessId, key, operation: "test.fail", payload: {} };
    await expect(
      withTenant(scope, (tx) =>
        idempotent(tx, req, async () => {
          throw new Error("boom");
        }),
      ),
    ).rejects.toThrow("boom");
    const retry = await withTenant(scope, (tx) => idempotent(tx, req, async () => ({ type: "Test", id: "ok" })));
    expect(retry.replayed).toBe(false);
  });
});
