/**
 * Prints what the configured database looks like: server, roles and their powers, tables,
 * RLS coverage and what Supabase's public API roles can still reach. Read-only.
 */
import "./load-env";
import { PrismaClient } from "@prisma/client";

async function main() {
  const owner = new PrismaClient({ datasourceUrl: process.env.PLATFORM_DATABASE_URL });
  try {
    const [server] = await owner.$queryRaw<{ user: string; version: string }[]>`SELECT current_user AS user, version()`;
    console.log("server:", server?.user, "|", server?.version.split(",")[0]);

    const roles = await owner.$queryRaw<{ rolname: string; rolsuper: boolean; rolbypassrls: boolean; rolcanlogin: boolean }[]>`
      SELECT rolname, rolsuper, rolbypassrls, rolcanlogin FROM pg_roles
       WHERE rolname IN ('postgres', 'erp_app', 'anon', 'authenticated', 'service_role') ORDER BY rolname`;
    console.table(roles);

    const [tables] = await owner.$queryRaw<{ total: number; with_rls: number }[]>`
      SELECT count(*)::int AS total, count(*) FILTER (WHERE c.relrowsecurity)::int AS with_rls
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r'`;
    console.log("public tables:", tables?.total, "| with RLS:", tables?.with_rls);

    const exposed = await owner.$queryRaw<{ grantee: string; tables: number }[]>`
      SELECT grantee, count(DISTINCT table_name)::int AS tables FROM information_schema.role_table_grants
       WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated') GROUP BY grantee`;
    console.log("tables reachable by Supabase API roles:", exposed.length === 0 ? "none" : JSON.stringify(exposed));

    const migrations = await owner
      .$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL ORDER BY migration_name`
      .catch(() => []);
    console.log("migrations applied:", migrations.map((m) => m.migration_name).join(", ") || "none");
  } finally {
    await owner.$disconnect();
  }

  if (process.env.DATABASE_URL) {
    const app = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    try {
      const [who] = await app.$queryRaw<{ user: string }[]>`SELECT current_user AS user`;
      const visible = await app.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "Business"`.catch(
        (e: Error) => [{ n: -1, err: e.message.split("\n").pop() }],
      );
      console.log("app connection:", who?.user, "| businesses visible without tenant (should be 0):", visible[0]?.n);
    } catch (e) {
      console.log("app connection FAILED:", (e as Error).message.split("\n").filter(Boolean).pop());
    } finally {
      await app.$disconnect();
    }
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
