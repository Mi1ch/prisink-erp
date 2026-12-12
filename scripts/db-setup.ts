/**
 * Creates the database (if missing) and the restricted `erp_app` role.
 * `--reset` drops and recreates the database first (local databases only).
 * Run before `prisma migrate deploy`; the RLS migration grants table access to erp_app.
 *
 * Works on hosted Postgres such as Supabase, where the owner isn't a superuser: the role is
 * created with defaults (no superuser, no BYPASSRLS) and the database must already exist.
 */
import "./load-env";
import { PrismaClient } from "@prisma/client";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export async function setupDatabase(ownerUrl: string, appPassword: string, reset: boolean) {
  const target = new URL(ownerUrl);
  const dbName = target.pathname.replace(/^\//, "");
  if (!/^[a-z0-9_]+$/i.test(dbName)) throw new Error(`Unsafe database name: ${dbName}`);
  const isLocal = LOCAL_HOSTS.has(target.hostname);
  if (reset && !isLocal) throw new Error(`Refusing to reset a non-local database (${target.hostname}).`);

  // Local: connect to the "postgres" maintenance database so we can create/drop ours.
  // Hosted: the database already exists; connect to it directly.
  const adminUrl = new URL(ownerUrl);
  if (isLocal) adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({ datasourceUrl: adminUrl.toString() });
  try {
    if (isLocal) {
      if (reset) {
        await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
      }
      const exists = await admin.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM pg_database WHERE datname = ${dbName}`;
      if (Number(exists[0]?.n ?? 0) === 0) {
        await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
      }
    }
    // Roles are cluster-wide. Password is passed as a literal because CREATE ROLE takes no parameters.
    // New roles default to NOSUPERUSER NOBYPASSRLS, which is exactly what erp_app needs.
    const pw = appPassword.replace(/'/g, "''");
    await admin.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app') THEN
          CREATE ROLE erp_app LOGIN PASSWORD '${pw}';
        ELSE
          ALTER ROLE erp_app LOGIN PASSWORD '${pw}';
        END IF;
      END
      $$;`);
    const [role] = await admin.$queryRaw<{ rolsuper: boolean; rolbypassrls: boolean }[]>`
      SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'erp_app'`;
    if (role?.rolsuper || role?.rolbypassrls) {
      throw new Error("erp_app must not be a superuser or bypass RLS; fix the role before continuing.");
    }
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
