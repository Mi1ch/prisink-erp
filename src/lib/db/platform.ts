import { PrismaClient } from "@prisma/client";

/**
 * Privileged connection (table owner): bypasses Row-Level Security.
 * Only for platform-level code: onboarding (creating a business), accepting invitations,
 * subscriptions/billing, the super-admin area, background jobs and seeding.
 * ESLint blocks importing this anywhere else.
 *
 * Created on first use, not at import: `next build` imports every route to collect its
 * configuration, and the build must not need database settings.
 */
const globalForDb = globalThis as unknown as { __platformDb?: PrismaClient };

function client(): PrismaClient {
  if (!globalForDb.__platformDb) {
    const url = process.env.PLATFORM_DATABASE_URL;
    if (!url) throw new Error("PLATFORM_DATABASE_URL is not set");
    globalForDb.__platformDb = new PrismaClient({ datasourceUrl: url, log: ["error"] });
  }
  return globalForDb.__platformDb;
}

export const platformDb: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const c = client();
    const value: unknown = Reflect.get(c, prop, c);
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(c) : value;
  },
});
