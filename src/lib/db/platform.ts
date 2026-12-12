import { PrismaClient } from "@prisma/client";

/**
 * Privileged connection (table owner): bypasses Row-Level Security.
 * Only for platform-level code: onboarding (creating a business), accepting invitations,
 * subscriptions/billing, the super-admin area, background jobs and seeding.
 * ESLint blocks importing this anywhere else.
 */
const globalForDb = globalThis as unknown as { __platformDb?: PrismaClient };

function create(): PrismaClient {
  const url = process.env.PLATFORM_DATABASE_URL;
  if (!url) throw new Error("PLATFORM_DATABASE_URL is not set");
  return new PrismaClient({ datasourceUrl: url, log: ["error"] });
}

export const platformDb: PrismaClient = globalForDb.__platformDb ?? create();

if (process.env.NODE_ENV !== "production") globalForDb.__platformDb = platformDb;
