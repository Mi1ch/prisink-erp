import "../../scripts/load-env";
import { PrismaClient } from "@prisma/client";
import { seedCatalogue } from "./catalogue";
import { DEMO_USERS, seedDemoBusiness } from "./demo-business";
import { ensureUser } from "./users";

/**
 * Seeds the pricing catalogue, a platform admin and the demo business.
 * Uses the owner connection (bypasses RLS). Safe to re-run.
 */
async function main() {
  const url = process.env.PLATFORM_DATABASE_URL;
  const password = process.env.SEED_USER_PASSWORD;
  if (!url || !password) throw new Error("PLATFORM_DATABASE_URL and SEED_USER_PASSWORD must be set (see .env.example).");
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed demo data in production.");

  const db = new PrismaClient({ datasourceUrl: url });
  try {
    await seedCatalogue(db);

    const adminId = await ensureUser(db, { name: "Prisink Admin", email: "admin@prisink.test", password });
    await db.platformAdmin.upsert({ where: { userId: adminId }, update: {}, create: { userId: adminId } });

    await seedDemoBusiness(db, password);

    console.log("Seed complete. Sign in with any of these (password = SEED_USER_PASSWORD in .env):");
    for (const u of [...Object.values(DEMO_USERS), { name: "Platform admin", email: "admin@prisink.test" }]) {
      console.log(`  ${u.email.padEnd(28)} ${u.name}`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
