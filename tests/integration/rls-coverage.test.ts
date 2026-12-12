import { describe, expect, it } from "vitest";
import { platformDb } from "@/lib/db/platform";

/** Tables with a businessId that are deliberately platform-only (no erp_app access at all). */
const PLATFORM_ONLY = new Set(["Subscription", "TenantAccessGrant"]);

describe("RLS coverage", () => {
  it("enables row-level security with a policy on every tenant table", async () => {
    const rows = await platformDb.$queryRaw<{ table_name: string; rls: boolean; policies: bigint }[]>`
      SELECT c.relname AS table_name, c.relrowsecurity AS rls,
             (SELECT count(*) FROM pg_policies p WHERE p.tablename = c.relname) AS policies
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
       WHERE c.relkind = 'r'
         AND (EXISTS (SELECT 1 FROM information_schema.columns col
                       WHERE col.table_schema = 'public' AND col.table_name = c.relname AND col.column_name = 'businessId')
              OR c.relname = 'Business')`;

    const unprotected = rows
      .filter((r) => !PLATFORM_ONLY.has(r.table_name))
      .filter((r) => !r.rls || Number(r.policies) === 0)
      .map((r) => r.table_name);
    expect(unprotected, `Tables missing RLS/policy: ${unprotected.join(", ")}`).toEqual([]);
    expect(rows.length).toBeGreaterThan(50);
  });

  it("gives the app role no access to platform-only tables", async () => {
    const rows = await platformDb.$queryRaw<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.role_table_grants
       WHERE grantee = 'erp_app' AND table_name = ANY(${[...PLATFORM_ONLY]})`;
    expect(rows).toEqual([]);
  });
});
