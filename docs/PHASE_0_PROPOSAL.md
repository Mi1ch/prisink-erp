# Phase 0 Proposal — Structure, Data Model, Questions

Response to §9 of `ERP_MVP_SPEC.md` (v2). No application code yet.

- **Schema draft:** [`docs/schema-draft.prisma`](schema-draft.prisma). Validated with Prisma 6 (`prisma validate`); generated DDL is 72 tables, 37 enums, 136 foreign keys.
- **Revision 2 (owner's answers to §6):** module-based subscription pricing, pack units, retail demo store, info@prisink.com sender.
- **Status:** awaiting approval before Phase 1.

---

## 1. Folder structure

```
erp/
├─ docker-compose.yml          # app, worker, postgres, minio, mailpit
├─ Dockerfile                  # one image; runs as "web" or "worker"
├─ .env.example
├─ README.md
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/              # Prisma migrations + hand-written SQL (RLS, checks, triggers)
│  └─ seed/
│     ├─ index.ts
│     ├─ platform.ts           # plans, first platform admin
│     ├─ business-defaults.ts  # chart of accounts, tax rates, payment methods (also used by wizard)
│     └─ demo-business.ts      # small demo tenant + a week of transactions
├─ public/brand/logo.png
├─ src/
│  ├─ app/                                 # Next.js routes — thin: parse, call module service, render
│  │  ├─ (auth)/sign-in | sign-up | verify-email | reset-password | invite/[token]
│  │  ├─ (onboarding)/register-business
│  │  ├─ (app)/                            # tenant area; active business comes from the session
│  │  │  ├─ dashboard/
│  │  │  ├─ pos/                           # Quick Sale + till open/close
│  │  │  ├─ sales/ quotes | invoices | returns | payments
│  │  │  ├─ customers/
│  │  │  ├─ inventory/ products | stock | adjustments | transfers | import
│  │  │  ├─ purchases/ suppliers | orders | receipts | bills | payments
│  │  │  ├─ expenses/
│  │  │  ├─ accounting/ accounts | journals | money-accounts | reconcile | periods
│  │  │  ├─ reports/
│  │  │  ├─ settings/
│  │  │  └─ billing/
│  │  ├─ admin/                            # platform super-admin (separate layout + guard)
│  │  └─ api/
│  │     ├─ auth/[...all]/                 # Better Auth handler
│  │     ├─ webhooks/payments/[provider]/
│  │     ├─ files/[id]/                    # signed download of stored files
│  │     └─ documents/[type]/[id]/pdf/
│  ├─ modules/                             # business logic, one folder per module
│  │  ├─ tenancy/        # businesses, memberships, invitations, permission matrix, location scope
│  │  ├─ inventory/
│  │  ├─ customers/
│  │  ├─ sales/
│  │  ├─ tills/
│  │  ├─ purchases/
│  │  ├─ expenses/
│  │  ├─ accounting/     # posting rules, journal service, period lock, year-end, financial reports
│  │  ├─ reports/        # operational reports, CSV/PDF export
│  │  ├─ billing/        # plans, subscription state machine, PaymentProvider (+ mock)
│  │  ├─ platform-admin/
│  │  ├─ fiscal/         # FiscalProvider interface + no-op provider (ZRA later)
│  │  └─ audit/
│  │     # each module: service.ts (logic), schemas.ts (Zod), actions.ts (server actions),
│  │     # queries.ts (reads), ui/ (module components), *.test.ts
│  ├─ lib/
│  │  ├─ db/             # Prisma client, withTenant() transaction + RLS setting, tenant extension
│  │  ├─ auth/           # Better Auth config, getCurrentContext() (user, business, role, locations)
│  │  ├─ permissions/    # can(ctx, action) + requirePermission()
│  │  ├─ money/          # ngwee helpers, VAT calc, rounding, formatting
│  │  ├─ dates/          # Lusaka business-day boundaries
│  │  ├─ numbering/      # DocumentSequence allocation
│  │  ├─ idempotency/
│  │  ├─ jobs/           # pg-boss setup + job registry
│  │  ├─ storage/        # FileStorage (S3 + in-memory for tests)
│  │  ├─ email/          # EmailSender + templates
│  │  ├─ notifications/  # NotificationSender interface (WhatsApp/SMS later)
│  │  ├─ pdf/            # @react-pdf/renderer templates
│  │  ├─ csv/
│  │  ├─ logger.ts       # pino
│  │  └─ errors.ts       # typed user-facing errors
│  ├─ components/
│  │  ├─ ui/             # shadcn
│  │  └─ layout/         # app shell, nav, business switcher, read-only banner
│  └─ worker.ts          # pg-boss worker entry point
└─ tests/
   ├─ integration/       # Vitest against a real Postgres (tenant isolation, posting, concurrency)
   ├─ e2e/               # Playwright
   └─ helpers/
```

**Choices made:**
- **Active business is held in the session** (`Session.activeBusinessId`) rather than in the URL, which keeps URLs short. One limitation: two browser tabs can't work in two different businesses at once.
- **Background jobs run in a separate worker process** built from the same image.
- **PDFs use `@react-pdf/renderer`.** It needs no headless Chrome, so the Docker image stays small.
- **Integration tests use a real Postgres** (docker-compose test database), not mocks, because RLS, locking and triggers are exactly what needs testing.

## 2. Data model overview

| Area | Models |
|---|---|
| Auth (Better Auth) | User, Session, Account, Verification |
| Tenancy | Business, BusinessSettings, Membership, MembershipLocation, Invitation, RolePolicy |
| Plumbing | DocumentSequence, IdempotencyKey, AuditLog, StoredFile, Approval |
| Inventory | Location, TaxRate, ProductCategory, Product, ProductUnit, Batch, StockLevel, BatchStockLevel, StockMovement, StockAdjustment(+Line), StockTransfer(+Line) |
| Sales | Customer, SalesDocument(+Line), SalesAllocation, CustomerPayment |
| Tills | TillSession, TillCashEvent |
| Purchases | Supplier, PurchaseOrder(+Line), GoodsReceipt(+Line), SupplierBill(+Line), SupplierPayment(+Allocation) |
| Expenses | ExpenseCategory, Expense, RecurringExpense |
| Accounting | LedgerAccount, MoneyAccount, PaymentMethod, MoneyTransfer, EquityTransaction, JournalEntry, JournalLine, Reconciliation, FinancialYear |
| Pricing catalogue | PlatformModule, SizeTier, ModulePrice, Bundle, BundleModule, BundlePrice, BillingTerm |
| Platform | Subscription, SubscriptionModule, SubscriptionInvoice(+Line), SubscriptionPayment, SubscriptionReminder, WebhookEvent, PlatformAdmin, TenantAccessGrant |

### Key modelling decisions
- **One `SalesDocument` table** for quotes, invoices, cash sales and credit notes. They share lines, VAT logic, PDFs and fiscal fields; `type` separates them. Each type has its own number series.
- **POS payments** are `CustomerPayment` rows linked to the cash sale through `SalesAllocation`, without a receipt number. Only standalone receipts against invoices get an `RCT-` number. Split tender is simply more than one payment row.
- **Credit notes** reduce what is owed on an invoice through `SalesAllocation`. If the invoice was already paid, the credit becomes customer credit or a refund (`CustomerPayment.isRefund`).
- **Purchases use a clearing account.** Receiving goods posts *Dr Inventory / Cr Goods Received Not Billed*. The supplier bill then posts *Dr GRNB, Dr VAT Input / Cr Accounts Payable*. Price differences between what was received and what was billed adjust Inventory, or go to COGS if the stock has already been sold. The UI can still offer "receive and bill in one step".
- **Each money account has its own ledger account**, so cash, MoMo and bank balances come straight from the journal with no second balance to keep in sync.
- **Average cost is held per product per business**, not per location. The Product row is locked while average cost is recalculated.
- **Overdue status is computed when read** and never stored. `PAID` and `PARTIALLY_PAID` are stored, and are updated in the same transaction as allocations.
- **Business dates** (due date, journal entry date, expense date) are stored as `DATE` in Lusaka time. Event timestamps are UTC.
- **Pack units:** `ProductUnit` gives a product extra units (e.g. Carton = 24, with its own price and barcode). Sales and purchase lines store the chosen unit, a snapshot of its name and factor, and `baseQuantity`. Stock, stock levels and average cost are always in base units: base cost = unit cost ÷ factor.
- **Subscription pricing** is data, not code:
  - **Catalogue:** modules have a monthly price per size tier, bundles have a price per tier, and each tier sets included users and locations plus the extra-user price. `BillingTerm` holds the discount for 1, 3, 6 and 12 months.
  - **Access:** `SubscriptionModule` is the resolved list of modules a business can use, and `requireModule()` checks it.
  - **Invoices** store line-by-line price snapshots (bundle, modules, extra users, term discount, manual discount, proration), so later price changes never alter an issued invoice.
  - **Formula:** monthly = bundle price (or sum of module prices) + add-ons + extra users × extra-user price. Term total = monthly × months × (1 − term discount) × (1 − manual discount), rounded to the ngwee.
- **The module list is a fixed enum** (`ModuleCode`), because code gates features on it. Names, prices and dependencies are editable data.
- **Platform billing tables** are accessed only through the billing service, using a separate DB role. The tenant billing page reads them through that service, filtered by business.

## 3. Tenancy and integrity mechanics

### 3.1 Composite foreign keys
Every business-owned table has `@@unique([businessId, id])`, and every relation between them is `(businessId, xxxId) → (businessId, id)`. The generated SQL confirms this, for example:
```sql
FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT
```
Optional relations use `ON DELETE RESTRICT`. The default, `SET NULL`, would try to null `businessId`.

### 3.2 Row-Level Security
- Each tenant request runs inside `withTenant(ctx, async (tx) => …)`. It opens a transaction, runs `SELECT set_config('app.business_id', $1, true)`, and hands back `tx` wrapped in a Prisma extension that also adds `businessId` to every query.
- Each business-owned table has the policy `USING ("businessId" = current_setting('app.business_id')::uuid) WITH CHECK (same)`.
- The app connects as `erp_app`, which is not the table owner and has no `BYPASSRLS`. Migrations run as `erp_migrator`, and platform/billing jobs run as `erp_platform`.
- Tests confirm that a forgotten `where` clause still cannot leak data: RLS blocks the query even when the extension is bypassed.

### 3.3 Concurrency
- **Stock:** `SELECT … FROM "StockLevel" … FOR UPDATE` (and the same on `BatchStockLevel`) before checking quantity. Rows are locked in a fixed order (product id, then location id) to avoid deadlocks.
- **Numbering:** `UPDATE "DocumentSequence" SET "nextNumber" = "nextNumber" + 1 … RETURNING`, inside the posting transaction.
- **Idempotency:** the `IdempotencyKey` row is inserted first. A duplicate key means the original result is returned (if completed) or a 409 is returned (if still in progress).
- **Isolation level:** `READ COMMITTED` plus explicit row locks. Tests cover two cashiers selling the last unit, and two payments against the same invoice.

### 3.4 Raw SQL migrations (beyond what Prisma generates)
1. RLS policies on all business-owned tables, plus DB roles and grants.
2. `JournalLine` CHECK: `debit >= 0 AND credit >= 0 AND (debit = 0) <> (credit = 0)`.
3. Deferred constraint trigger: each `JournalEntry` balances (sum of debits = sum of credits) at commit.
4. Trigger blocking UPDATE/DELETE on posted `JournalEntry`/`JournalLine`, `StockMovement` and `AuditLog`.
5. Trigger rejecting journal entries dated on or before `BusinessSettings.lockedThrough`.
6. `StockMovement` CHECK: at most one source FK set. `SalesAllocation` CHECK: exactly one of `paymentId`/`creditNoteId`.
7. Partial unique indexes:
   - one walk-in customer per business;
   - one OPEN till per user per location;
   - one default location and one default tax rate per business.
8. CHECKs: `SalesDocument.number IS NOT NULL` unless status is `DRAFT`; quantities on non-adjustment lines are > 0.

## 4. Posting rules (summary; full table in Phase 3/4)

| Event | Debit | Credit |
|---|---|---|
| Cash sale / issued invoice | Money account or AR (gross) · COGS (cost) | Sales Revenue (net) · VAT Output (tax) · Inventory (cost) |
| Discount | Discounts Given | (reduces revenue side) |
| Customer payment | Money account (amount − fee) · Payment Charges (fee) | AR |
| Credit note | Sales Returns · VAT Output · Inventory | AR / Customer Credit / Money account · COGS |
| Goods received | Inventory | Goods Received Not Billed |
| Supplier bill | GRNB · VAT Input (or Expense account for non-stock lines) | AP |
| Supplier payment | AP | Money account |
| Expense | Expense category · VAT Input | Money account |
| Stock adjustment (loss) | Stock Shrinkage | Inventory |
| Till variance | Cash Over/Short (short) | Cash drawer (short) — reversed if over |
| Opening balances | Inventory / AR / Money accounts | Opening Balance Equity (AP mirrored) |
| Drawings / capital | Owner's Drawings / Money account | Money account / Owner's Equity |
| Year-end close | Income accounts | Expense accounts · Retained Earnings (net) |

For TOT businesses, sales post no VAT. The TOT summary report calculates turnover × rate for a chosen period. TOT is accrued to Turnover Tax Payable when the Owner marks a period as filed.

## 5. Assumptions (I'll build with these unless you object)
1. **Permissions:**
   - Cashiers can sell, take payments and open/close their own till.
   - Returns, voids, over-limit discounts and price overrides need a Manager/Owner PIN entered on the cashier's device.
   - Managers can do everything except settings, users, billing, period locks and manual journals (Owner/Accountant only).
   - Accountants are read-only, except for manual journals, reconciliation, period locks and year-end close.
2. **Expected cash at till close** = opening float + cash sales + cash invoice payments + float top-ups − cash pay-outs − cash refunds − cash drops.
3. **Quotes don't reserve stock.** Stock leaves only when a cash sale or invoice is issued.
4. **Number series and prefixes:** `QUO-`, `INV-`, `SAL-` (cash sale), `CN-`, `RCT-`, `PO-`, `GRN-`, `BILL-`, `PAY-`, `EXP-`, `ADJ-`, `TRF-`, `TILL-`, `MT-`, `EQ-`, `JE-`. All are editable in settings.
5. **Platform admins** are created by seed or CLI only, never via sign-up.
6. **Better Auth user ids stay as text.** All other ids are UUIDv7, which sorts by time and indexes well.

## 6. Answers received (revision 2)
| Question | Answer | What changed |
|---|---|---|
| Price levels | Subscription pricing per module, bundles, tiers by business size / users / modules, discounts for 3, 6 and 12-month prepayment | Fixed plans replaced by the pricing catalogue (§2). Spec §4.10 rewritten. |
| Packs | Cartons plus singles; bundles for certain modules | `ProductUnit` added. Module bundles are in the pricing catalogue. |
| Demo business | Small retail store; the owner will also sign up their own retail business for testing | Seed: retail store with shop + back store, 2 batch-tracked and 2 carton-unit products. |
| Name and email | info@prisink.com | Sender `Prisink ERP <info@prisink.com>`. SPF, DKIM and DMARC are needed on prisink.com before go-live. |

### Still open (none of these block Phase 1)
1. **Customer price levels in the shop.** I read question 1 as being about Prisink's own subscription pricing. Do tenants also need different prices per customer type (e.g. retail vs trade)? Default: no. Carton units already give cheaper bulk pricing.
2. **Module split.** Core (free), Sales, Inventory, Purchases (requires Inventory), Expenses, Accounting. Is this the right way to sell it?
3. **Product name.** Defaulting to "Prisink ERP" in the UI and emails.
4. **Real prices** for tiers, modules, bundles, extra users and term discounts. Placeholders are fine until Phase 5.
5. **Data hosting** (spec §10 #5). This affects where the VPS and object storage go, not the schema.
