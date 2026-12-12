# Prisink ERP

Multi-tenant ERP for Zambian SMEs: sales, stock, purchases, expenses and automatic accounting.
Spec: [ERP_MVP_SPEC.md](ERP_MVP_SPEC.md) · Data model and design: [docs/PHASE_0_PROPOSAL.md](docs/PHASE_0_PROPOSAL.md)

**Status:** Phase 1 (Foundation) — auth, business registration, roles & permissions, tenant isolation, app shell.

## Stack

Next.js 16 (App Router) · TypeScript · PostgreSQL + Prisma 6 · Better Auth · Tailwind 4 + shadcn/ui · Zod 4 · pg-boss · Vitest · Playwright

## Run it locally

Requires Node 22+.

```bash
npm install
cp .env.example .env          # then set BETTER_AUTH_SECRET
```

**Database.** Either Docker:

```bash
docker compose up -d          # Postgres on 5433, MinIO, Mailpit
```

or, without Docker, a real Postgres from npm binaries (keep it running in its own terminal):

```bash
npm run db:local              # Postgres on 5433, data in .pgdata/
```

Then create the app role, migrate and seed:

```bash
npm run db:setup              # creates the database and the restricted erp_app role
npm run db:migrate            # applies migrations (incl. Row-Level Security)
npm run db:seed               # pricing catalogue, platform admin, demo retail store
npm run dev                   # http://localhost:3000
npm run worker                # background jobs (optional in dev)
```

`npm run db:reset` drops the local database and rebuilds it from migrations and seed.

### Demo logins

Password for all of them: `SEED_USER_PASSWORD` in `.env`.

| Email | Role |
|---|---|
| owner@demo.prisink.test | Owner — Chilenje Mini Mart |
| manager@demo.prisink.test | Manager |
| cashier@demo.prisink.test | Cashier (Shop location only) |
| admin@prisink.test | Platform admin (admin area comes in Phase 5) |

### Emails in development

With `EMAIL_TRANSPORT="console"`, emails (verification, password reset, invitations) are logged and written to `.mail/` as HTML files. Open the newest one to click its link. With Docker you can use `EMAIL_TRANSPORT="smtp"` and read them in Mailpit at http://localhost:8025.

## Environment variables

See [.env.example](.env.example). Key ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | App connection as `erp_app` (Row-Level Security applies) |
| `PLATFORM_DATABASE_URL` | Owner connection: migrations, onboarding, billing, worker, seed |
| `ERP_APP_DB_PASSWORD` | Password `db:setup` gives `erp_app` (must match `DATABASE_URL`) |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` | Session signing secret and public URL |
| `EMAIL_TRANSPORT`, `EMAIL_FROM`, `SMTP_*` | `console` (dev) or `smtp`; sender `Prisink ERP <info@prisink.com>` |
| `STORAGE_DRIVER`, `S3_*` | `local` (files in `.storage/`) or `s3` (MinIO / any S3) |
| `SEED_USER_PASSWORD` | Password for seeded demo users (dev only) |

## Tests

```bash
npm test                      # unit + integration (starts a throwaway Postgres on 5544)
npm run test:e2e              # Playwright (first run: npx playwright install chromium)
npm run typecheck
npm run lint
```

Integration tests run against real Postgres with the real migrations, connecting as `erp_app`, so they prove tenant isolation the same way production enforces it.

## How tenant isolation works

- Every business-owned table has `businessId`, and relations between them are composite `(businessId, id)` foreign keys, so a record can't point at another business's record.
- Postgres **Row-Level Security** is on for every tenant table. All tenant work goes through `withTenant()` ([src/lib/db/tenant.ts](src/lib/db/tenant.ts)), which sets `app.business_id` for the transaction. Rows of other businesses are invisible and writes for them are rejected — even if a query forgets its `where` clause.
- The app role `erp_app` can't read platform tables (subscriptions, billing) and can't update audit logs, stock movements or journals, or hard-delete business records.
- `platformDb` (owner connection, bypasses RLS) is limited by ESLint to onboarding, invitations, billing, jobs and seeds.
- `tests/integration/rls-coverage.test.ts` fails if a new tenant table is added without RLS.

## Project layout

```
prisma/            schema, migrations (0002 = RLS, grants, constraints), seed
scripts/           db-local (embedded Postgres), db-setup (database + role)
src/app/           routes: (auth), (onboarding), (app), api
src/modules/       business logic per module (tenancy, audit, …)
src/lib/           db, auth, permissions, modules (subscription access), money, dates,
                   numbering, idempotency, jobs, storage, email, logger, errors, actions
src/components/    ui (shadcn), layout (shell, nav, switcher), form helpers
src/worker.ts      pg-boss worker
tests/             integration (Vitest + Postgres), e2e (Playwright)
```

## Backups (production)

Nightly `pg_dump` of the database plus a sync of the object-storage bucket, kept for 30 days, with a restore drill each quarter. Scripts land with the deployment work; until then:

```bash
pg_dump --format=custom --file=prisink-$(date +%F).dump "$PLATFORM_DATABASE_URL"
```
