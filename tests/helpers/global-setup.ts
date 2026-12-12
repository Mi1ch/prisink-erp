import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import EmbeddedPostgres from "embedded-postgres";
import { seedCatalogue } from "../../prisma/seed/catalogue";
import { setupDatabase } from "../../scripts/db-setup";
import { TEST_APP_PASSWORD, TEST_APP_URL, TEST_OWNER_URL, TEST_PG_PORT } from "./test-env";

/**
 * Starts a fresh Postgres for the test run, applies the real migrations (including RLS) and
 * seeds the pricing catalogue. Tests connect as erp_app exactly like the app does.
 */
export default async function setup() {
  const dataDir = ".pgdata-test";
  rmSync(dataDir, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    port: TEST_PG_PORT,
    user: "postgres",
    password: "postgres",
    authMethod: "scram-sha-256",
    persistent: false,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await pg.initialise();
  await pg.start();

  await setupDatabase(TEST_OWNER_URL, TEST_APP_PASSWORD, true);
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: TEST_APP_URL, PLATFORM_DATABASE_URL: TEST_OWNER_URL },
    stdio: "pipe",
  });
  const db = new PrismaClient({ datasourceUrl: TEST_OWNER_URL });
  await seedCatalogue(db);
  await db.$disconnect();

  return async () => {
    await pg.stop();
  };
}
