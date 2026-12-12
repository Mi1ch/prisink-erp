/**
 * Creates the database (if missing) and the restricted `erp_app` role.
 * `--reset` drops and recreates the database first (local development only).
 * Run before `prisma migrate deploy`; the RLS migration grants table access to erp_app.
 */
import "./load-env";
import { PrismaClient } from "@prisma/client";

export async function setupDatabase(ownerUrl: string, appPassword: string, reset: boolean) {
  const target = new URL(ownerUrl);
  const dbName = target.pathname.replace(/^\//, "");
  if (!/^[a-z0-9_]+$/i.test(dbName)) throw new Error(`Unsafe database name: ${dbName}`);

  const adminUrl = new URL(ownerUrl);
  adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({ datasourceUrl: adminUrl.toString() });
  try {
    if (reset) {
      await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
    }
    const exists = await admin.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM pg_database WHERE datname = ${dbName}`;
    if (Number(exists[0]?.n ?? 0) === 0) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
    }
    // Roles are cluster-wide. Password is passed as a literal because CREATE ROLE takes no parameters.
    const pw = appPassword.replace(/'/g, "''");
    await admin.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app') THEN
          CREATE ROLE erp_app LOGIN PASSWORD '${pw}' NOSUPERUSER NOBYPASSRLS;
        ELSE
          ALTER ROLE erp_app LOGIN PASSWORD '${pw}' NOSUPERUSER NOBYPASSRLS;
        END IF;
      END
      $$;`);
  } finally {
    await admin.$disconnect();
  }
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/db-setup.ts");
if (isMain) {
  const ownerUrl = process.env.PLATFORM_DATABASE_URL;
  const appPassword = process.env.ERP_APP_DB_PASSWORD;
  if (!ownerUrl || !appPassword) {
    console.error("PLATFORM_DATABASE_URL and ERP_APP_DB_PASSWORD must be set (see .env.example).");
    process.exit(1);
  }
  setupDatabase(ownerUrl, appPassword, process.argv.includes("--reset"))
    .then(() => console.log("Database and erp_app role ready."))
    .catch((err: unknown) => {
      console.error(err);
      process.exit(1);
    });
}
