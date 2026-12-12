import { PrismaClient } from "@prisma/client";

/**
 * Connection as the restricted `erp_app` role. Row-Level Security applies, so tenant
 * tables are only reachable through withTenant(), which sets the active business.
 */
const globalForDb = globalThis as unknown as { __appDb?: PrismaClient };

export const appDb: PrismaClient =
  globalForDb.__appDb ?? new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForDb.__appDb = appDb;
