import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import type { PrismaClient } from "@prisma/client";

/**
 * Creates a verified email/password user the same way Better Auth stores them
 * (User + "credential" Account holding the argon2 hash). Returns the existing user if the
 * email is already registered.
 */
export async function ensureUser(db: PrismaClient, input: { name: string; email: string; password: string }): Promise<string> {
  const email = input.email.toLowerCase();
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;

  const id = randomBytes(16).toString("hex");
  const passwordHash = await hash(input.password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 });
  await db.user.create({
    data: {
      id,
      name: input.name,
      email,
      emailVerified: true,
      accounts: {
        create: { id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", password: passwordHash },
      },
    },
  });
  return id;
}
