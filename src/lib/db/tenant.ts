import type { Prisma, PrismaClient } from "@prisma/client";
import { appDb } from "./client";

export type Tx = Prisma.TransactionClient;

export interface TenantScope {
  businessId: string;
  userId: string;
}

interface TxOptions {
  timeoutMs?: number;
  /** Override the client (tests use this to run against a test database). */
  client?: PrismaClient;
}

/**
 * Runs `fn` in a transaction scoped to one business. Postgres Row-Level Security filters
 * every read to that business and rejects writes for any other, so a forgotten `where`
 * clause cannot leak or corrupt another tenant's data. Services still pass `businessId`
 * explicitly on creates (RLS checks it, it does not fill it in).
 */
export async function withTenant<T>(scope: TenantScope, fn: (tx: Tx) => Promise<T>, opts: TxOptions = {}): Promise<T> {
  const client = opts.client ?? appDb;
  return client.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.business_id', ${scope.businessId}, true), set_config('app.user_id', ${scope.userId}, true)`;
      return fn(tx);
    },
    { timeout: opts.timeoutMs ?? 15_000, maxWait: 5_000 },
  );
}

/**
 * Runs `fn` with only the user set. RLS then exposes just that user's own memberships and
 * the businesses they belong to (for the business switcher) — no business data.
 */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>, opts: TxOptions = {}): Promise<T> {
  const client = opts.client ?? appDb;
  return client.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.user_id', ${userId}, true)`;
      return fn(tx);
    },
    { timeout: opts.timeoutMs ?? 15_000, maxWait: 5_000 },
  );
}
