# Build Brief: Multi-Tenant SME ERP (MVP) — v2

## How to use this file
Save this as `ERP_MVP_SPEC.md` in an empty project folder, then tell Claude Code:
> "Read ERP_MVP_SPEC.md. Propose the project structure and data model first, wait for my approval, then build Phase 1 only."

**v2 changes:** tightened money/quantity precision, tenant isolation (composite FKs + RLS), stock concurrency, idempotency, document numbering, till sessions (cash-up), batch/expiry tracking, Turnover Tax, period locking, background jobs, file storage, backups, and subscription edge cases. Items still awaiting the owner's decision are listed in **§10 Open decisions** with the default to use until decided.

**v2.1 changes:** module-based subscription pricing (modules, bundles, size tiers, extra users, 1/3/6/12-month prepayment discounts) replaces fixed plans; products can be sold and bought in pack units (e.g. carton + singles); demo seed is a small retail store; email sender is info@prisink.com.

---

## 1. Product summary
A web-based, multi-tenant ERP for small and medium businesses in Zambia. A user signs up, registers their business (a "tenant"), invites staff, and uses the system to run sales, inventory, purchases, expenses and basic accounting. Each business pays a monthly subscription after a free trial.

**Primary market:** Zambian SMEs (retail shops, wholesalers, hardware stores, pharmacies, small distributors).
**Default currency:** ZMW (Kwacha).
**Tax regime (per business):** VAT-registered (VAT 16% default), Turnover Tax (TOT), or none. Rates are configurable in data, never hard-coded. Per-product VAT treatment: standard / zero-rated / exempt.
**Design principle:** simple enough for a shop owner with no accounting background; accounting happens automatically in the background from sales, purchases and expenses.
**Connectivity assumption:** many users are on phones with unreliable mobile data. Every write must be safe to retry.

## 2. Tech stack (use unless I say otherwise)
- **Framework:** Next.js (App Router) + TypeScript, full-stack (server actions / route handlers)
- **Database:** PostgreSQL with Prisma ORM
- **Auth:** Better Auth (email + password, email verification, password reset, database-backed sessions so a user's sessions can be revoked instantly). Design so phone number + OTP login can be added later.
- **UI:** Tailwind CSS + shadcn/ui. Mobile-responsive is mandatory — many users will be on phones
- **Validation:** Zod on every input, shared between client and server
- **PDF:** server-side generation for invoices, receipts, quotes, statements
- **Background jobs:** pg-boss (runs on the same Postgres; no extra infrastructure)
- **File storage:** S3-compatible object storage behind a `FileStorage` interface (MinIO in local dev) for logos, receipt photos and generated PDFs
- **Email:** behind an `EmailSender` interface (console/mock sender in dev). Production sender: `Prisink ERP <info@prisink.com>` via a transactional email provider (needs SPF, DKIM and DMARC on prisink.com)
- **Testing:** Vitest for business logic, Playwright for key flows
- **Deployment target:** Docker + a single VPS or managed Postgres; include a `docker-compose.yml` for local dev (app, Postgres, MinIO, mail catcher)
- **Logging:** structured JSON logs (pino)

### Numeric types (no floats anywhere)
| What | Type | Notes |
|---|---|---|
| Money amounts (prices, totals, payments, journal lines) | `BigInt` in ngwee | 1 ZMW = 100 ngwee |
| Unit cost / weighted average cost | `Decimal(18,4)` in ZMW | Average cost does not round cleanly to ngwee |
| Quantities | `Decimal(14,3)` | Supports kg, litres, metres |
| Tax rates | `Decimal(7,4)` | e.g. 16.0000 |

**Rounding rule:** VAT is calculated and rounded **per line** (half-up to the ngwee); document totals are the sum of rounded lines. The same rule applies to VAT-inclusive and VAT-exclusive pricing. Put all money maths in one tested module (`/lib/money`).

Keep dependencies minimal. Prefer clear, boring code over clever abstractions. Front-end must be clean and usable out of the box using shadcn components — do not hand-roll complex UI.

### Branding
Use the Prisink logo (save as `/public/brand/logo.png`). Derive the shadcn theme tokens from its colours — sample exact hex values from the logo file; approximate values:
- **Primary:** green `#5BBF3A`
- **Accent / highlights:** orange `#F28C1A`
- **Secondary:** blue `#1E6FD9`

Keep backgrounds neutral; use the brand colours for actions, active navigation and key figures. Ensure WCAG AA contrast for text on the primary colour.

## 3. Multi-tenancy & security (non-negotiable)
- Shared database, shared schema; every business-owned table has a `businessId`.
- **Every query must be scoped by `businessId`.** Enforce this in a single data-access layer (Prisma client extension) so it cannot be forgotten.
- **Defence in depth:**
  - Every business-owned table has a unique constraint on `(businessId, id)`, and foreign keys between business-owned tables are composite `(businessId, xxxId)`. A record can then never reference another tenant's record, even through a bug.
  - Enable Postgres Row-Level Security on business-owned tables, keyed on a per-transaction `app.business_id` setting. The app's DB role is not a superuser and does not bypass RLS.
  - Raw SQL is only allowed inside the data-access layer.
- Write tests proving one tenant cannot read, modify or reference another tenant's data (including via nested writes and foreign keys).
- A user can belong to more than one business (membership table with role); include a business switcher.
- Roles for MVP: **Owner, Manager, Cashier, Accountant (read-mostly)**. Permission checks on the server for every action, not just hidden buttons. Keep permissions in one matrix (role → actions) so it is easy to review.
- **Location scope:** a membership can be restricted to one or more locations (e.g. a cashier at one shop only). Owners and Accountants see all locations.
- Audit log: who did what, when, on which record (create/update/delete/void on sales, stock, payments, settings, permissions).
- Records that affect money or stock are **never hard-deleted** — they are voided/reversed with a reason.
- Rate-limit auth endpoints; hash passwords (argon2); secure, httpOnly session cookies; revoke all of a user's sessions when they are removed from a business or reset their password.
- **Data protection:** comply with Zambia's Data Protection Act, 2021 (see §10). Collect only the personal data needed; support exporting and deleting a person's personal data where the law allows (financial records are retained but can be anonymised).

## 4. MVP modules

### 4.1 Sign-up & onboarding
- Sign up → verify email → "Register your business" wizard: business name, trading name, TPIN (optional), phone, address, industry, logo, currency, **tax regime (VAT / TOT / none)**, financial year start, prices entered VAT-inclusive or exclusive.
- Wizard seeds defaults: chart of accounts, tax rates, one "Main" store location, money accounts and payment methods (Cash, MTN MoMo, Airtel Money, Bank Transfer, Card).
- Starts a 14-day free trial automatically.
- Invite staff by email with a role and (optional) location restriction.

### 4.2 Products & inventory
- Products: name, SKU, barcode (optional), category, unit of measure, cost price, selling price, tax treatment, reorder level, active flag. Support simple services (non-stock items).
- **Pack units:** a product can have extra units for selling and/or buying, e.g. "Carton = 24 × bottle", each with its own selling price and optional barcode. Stock is always held in the base unit; sales and purchase lines record the unit, its factor and the base quantity. Scanning a carton barcode adds one carton.
- **Batch & expiry tracking (opt-in per product):** batch number, expiry date, quantity per batch. Sales pick batches first-expiry-first-out (FEFO) automatically; adjustments can target a batch. Dashboard warns about batches expiring within N days (setting, default 60). Needed for pharmacies; other businesses can ignore it.
- Stock is tracked by **stock movements** (append-only ledger): opening balance, purchase receipt, sale, sale return, adjustment (with reason: damaged, expired, count correction, theft), transfer between locations. Movements are the source of truth.
- **`StockLevel` table** (per product + location, and per batch where tracked) holds the current quantity and is updated in the **same transaction** as each movement. Stock checks lock the row (`SELECT … FOR UPDATE`) so two cashiers cannot sell the last unit at the same time. A test/maintenance job verifies `StockLevel` equals the sum of movements.
- Stock cannot go negative unless the business enables "allow negative stock". If enabled, COGS for the negative quantity uses the current average cost and is corrected when stock is received (document the approach).
- Multiple store locations per business (MVP: basic support, transfers between them).
- Stock valuation: weighted average cost, held per product per business (not per location) for MVP.
- Low-stock alerts on the dashboard.
- CSV import for products and opening stock (with a downloadable template and row-level error reporting). Opening stock posts to Inventory against Opening Balance Equity.

### 4.3 Customers
- Name, phone, email, TPIN (optional), address, credit limit, opening balance (posts to Accounts Receivable against Opening Balance Equity).
- **Credit limit rule:** a credit sale that would exceed the limit is blocked for Cashiers and needs Manager/Owner approval (approval is audited). Credit limit of zero/blank means "no credit allowed" vs "unlimited" — make this an explicit choice in the form.
- A built-in "Walk-in customer" for cash sales.
- Customer statement (invoices, payments, credit notes, running balance) — printable/PDF.

### 4.4 Sales
- **Quick Sale (POS-lite):** search/scan product, cart, discount (line or total), payment method (split payments allowed, e.g. part cash part MoMo), change due, print/share receipt. Must work well on a phone/tablet. Requires an open till session (4.5).
- **Discount & price controls:** maximum discount % per role (setting); price overrides and discounts above the limit need Manager/Owner approval (PIN or approval prompt), audited.
- **Quotations** → convert to invoice.
- **Sales invoices** (credit sales): due date, partial payments, status (Draft, Issued, Partially Paid, Paid, Void). **Overdue is computed** at read time (`dueDate < today in Lusaka` and balance > 0), not stored.
- **Receive payment** against one or more invoices; unallocated payments sit as customer credit.
- **Sales returns / credit notes** that restock items (to the original batch where tracked) and reverse revenue, VAT and COGS. Returns and voids need Manager/Owner permission by default.
- **Idempotency:** every create/post action from the client (sale, payment, return, stock adjustment, expense) carries a client-generated idempotency key; the server stores it with a unique constraint per business and returns the original result on retry instead of creating a duplicate.
- **Document numbering:** sequential, gap-free, per business and document type (e.g. INV-000123, RCT-000045, CN-000012). Implemented with a `DocumentSequence` table row locked inside the posting transaction. Drafts and quotes do not consume invoice numbers; numbers are assigned when a document is issued/posted. Voided documents keep their number. Prefixes are configurable.
- Invoice/receipt PDF with business logo, TPIN, VAT breakdown (or no VAT lines for TOT/non-VAT businesses). Share via WhatsApp link / email.
- **ZRA readiness:** invoice and credit note models include nullable fiscal fields (`fiscalStatus`, `fiscalInvoiceNumber`, `fiscalSignature`, `fiscalQrPayload`, `fiscalSubmittedAt`, `fiscalError`) and a `FiscalProvider` hook point called after a document is issued. MVP uses a no-op provider.

### 4.5 Till sessions (cash-up)
- A cashier **opens a till** at a location with an opening float, and all Quick Sale cash goes against that session.
- **Close till:** cashier enters counted cash (optionally per denomination) and confirms MoMo/Airtel/card totals; system shows expected vs counted and the variance.
- Variances post automatically to a "Cash Over/Short" account; Manager/Owner can review and add a note.
- Cash paid out of the till (petty expenses) and cash drops to the safe/bank are recorded within the session.
- Reports: till sessions by cashier and date, with variances.

### 4.6 Suppliers & purchases
- Suppliers: name, phone, email, TPIN, opening balance (posts to Accounts Payable against Opening Balance Equity).
- Purchase orders (optional step) → **Goods Received** (increases stock, records batch/expiry where tracked, updates average cost) → supplier bill. A bill can also be entered directly without a PO.
- Pay supplier bills (partial payments supported). Supplier statement.

### 4.7 Expenses
- Record expenses with category (rent, transport, utilities, salaries, airtime, etc.), amount, VAT (input VAT where claimable), payment account, date, optional receipt photo upload.
- Recurring expenses (monthly rent) — optional, MVP-nice-to-have, run by the background job runner.

### 4.8 Minor accounting (automatic, double-entry under the hood)
- Seeded simple chart of accounts: Cash, Mobile Money (MTN, Airtel), Bank, Accounts Receivable, Inventory, Accounts Payable, VAT Output, VAT Input (or a single VAT Payable/Receivable control — choose and document), Turnover Tax Payable, Owner's Equity, Owner's Drawings, **Opening Balance Equity**, **Retained Earnings**, Sales Revenue, Sales Returns, Discounts Given, Cost of Goods Sold, Stock Adjustments/Shrinkage, **Cash Over/Short**, **Mobile Money & Bank Charges**, Expense categories.
- Every sale, payment, purchase, return, stock adjustment, till variance and expense automatically posts a balanced journal entry. Users never need to touch journals unless they want to.
- **Payment methods are rows, not an enum.** Each payment method maps to a money account, so a business can add its own (e.g. Zamtel Kwacha). Optional fee % per method posts to Mobile Money & Bank Charges.
- Manual journal entry screen for Owner/Accountant only.
- Money accounts (Cash drawer, MoMo, Airtel, Bank): balances, transfers between them, simple reconciliation view (mark entries as reconciled against a statement balance).
- Owner drawings and capital injections.
- **Period locking:** Owner/Accountant can lock a period (e.g. after filing VAT/TOT). Nothing can be posted, edited or voided with a date inside a locked period; corrections go into the current open period.
- **Year-end close:** at the end of the financial year, a closing entry moves net profit to Retained Earnings (can be run by the Owner/Accountant, then the year is locked).
- **Reports:** Profit & Loss, simple Balance Sheet, Trial Balance, Cash flow summary by account, VAT summary (output VAT vs input VAT for a period), **Turnover Tax summary** (gross turnover × configured rate for a period), Receivables ageing, Payables ageing.

### 4.9 Dashboard & reports
- Dashboard: today's sales, this month vs last month, cash position per account, top products, low stock, expiring batches, overdue invoices, unpaid bills, open tills.
- Reports filterable by date range and location; export to CSV and PDF: sales by product / customer / staff / payment method, stock on hand & valuation, stock movement history, expense summary, profit by product (gross margin), till sessions & variances.
- All date-range filters ("today", "this month") use **Africa/Lusaka day boundaries** (UTC+2, no daylight saving), not UTC days.

### 4.10 Subscription & billing (platform level)
- **Module-based pricing** (all prices and rules configurable in the DB by the platform admin, never hard-coded):
  - **Modules:** Core (dashboard, settings, users, product catalogue, customers — always included, free), Sales, Inventory, Purchases, Expenses, Accounting. Modules can depend on others (e.g. Purchases requires Inventory).
  - **Size tiers** (e.g. Micro / Small / Medium): each sets the included users and locations, and has its own price list.
  - **Single modules** are priced per tier per month.
  - **Bundles** group modules at a lower price per tier (e.g. "Retail Starter" = Sales + Inventory). Extra modules can be added on top of a bundle.
  - **Extra users** beyond the tier's allowance at a per-user monthly price set per tier (or the business must move up a tier).
  - **Prepayment discounts:** pay for 1, 3, 6 or 12 months, each term with its own discount %.
  - **Manual discount:** platform admin can set a % discount on a subscription, with a reason.
  - Prices in ZMW. Each subscription invoice stores line-by-line price snapshots.
- **Module access is enforced server-side** (`requireModule`) and in navigation. Removing a module keeps its data; its screens become read-only. Without the Inventory module, stock levels are not checked (products behave as untracked), but movements are still recorded so Inventory can be switched on later.
- **Changes mid-term:** upgrades (more modules, higher tier, extra users) take effect immediately and are charged pro-rata for the rest of the paid term; downgrades take effect at the next renewal.
- 14-day trial with all modules at a default tier → subscription required. Grace period of 7 days after a failed/missed payment, then **read-only mode** (can view and export data, cannot create transactions). Never delete a lapsed business's data.
- **Renewal reminders:** mobile money is usually pay-per-renewal, not automatic debit. Send in-app banners and emails 7, 3 and 1 days before expiry and during grace, each with a one-tap "Pay now" (MoMo/Airtel/card) flow inside the app. Read-only mode starts at a fixed time (e.g. 00:00 Lusaka) and the banner says exactly when.
- **Downgrades:** existing locations, users and data are kept; creating new ones above the new tier's limit is blocked until usage is within limits. The Owner chooses which extra users to deactivate.
- Payment gateway behind an interface (`PaymentProvider`) so it can be swapped. First implementation should support **mobile money (MTN MoMo, Airtel Money) and card** through a Zambian-capable aggregator — leave the concrete provider as a config choice; build a **mock provider** for development and tests.
- Webhook handler for payment confirmations (idempotent, signature-verified). A reconciliation job re-checks pending payments with the provider in case a webhook is missed.
- Billing page: current tier, bundle/modules and term, usage vs limits, price calculator for changes (shows term discount), invoices/receipts for the subscription, upgrade/downgrade.
- Tier limits (users, locations) and module access enforced server-side.
- Trial expiry, grace and read-only transitions are run by background jobs, and are also checked at request time so a missed job cannot leave a business in the wrong state.

### 4.11 Platform admin (internal, for me)
- Separate super-admin area: list businesses, tier, modules, term, status (trial/active/grace/read-only/suspended), sign-up date, last activity, MRR summary (prepaid terms normalised to monthly).
- Ability to extend a trial, apply a manual payment or discount, or suspend a business.
- Pricing catalogue management: modules (names, dependencies), size tiers, module prices, bundles and bundle prices, prepayment term discounts. Price changes apply from a chosen date and never alter issued invoices.
- Super-admin cannot casually browse tenant data — access to a tenant must be explicit (with a reason), time-limited, and logged; the business Owner can see these access events in their audit log.

### 4.12 Settings
- Business profile, logo, tax regime and rates, VAT-inclusive/exclusive pricing, document numbering prefixes, payment methods (and their money accounts/fees), receipt footer text, locations, users, roles & location access, discount limits per role, allow negative stock, expiry warning days, period locks, expense categories, product categories.

## 5. Out of scope for MVP (design so they can be added later)
- **ZRA Smart Invoice (VSDC) integration** — the data model and hook point are built in from Phase 1 (see 4.4); the real integration is planned for Phase 5 follow-up. See §10 on timing.
- Payroll / NAPSA / NHIMA
- Full offline mode (PWA caching of the POS can come later). Idempotency keys (4.4) are designed so offline queuing can be added without schema changes.
- Multi-currency transactions
- Manufacturing / bill of materials
- Native mobile apps
- Phone number + OTP login (auth is designed to allow it)
- WhatsApp/SMS notifications (leave a `NotificationSender` interface; email is the MVP channel)

## 6. Build phases — stop after each phase for my review
1. **Foundation:** project setup, Docker (app, Postgres, MinIO, mail catcher), Prisma schema for core entities (including fiscal fields, idempotency keys, document sequences), auth, business registration wizard, roles/permissions with location scope, tenant scoping layer + composite FKs + RLS + isolation tests, background job runner, file storage and email interfaces, money/rounding module with tests, module catalogue + `requireModule` gating (all modules on during trial), app shell and navigation with brand theme.
2. **Inventory & products:** products, pack units, categories, locations, stock movements + `StockLevel`, batch/expiry tracking, adjustments, transfers, CSV import.
3. **Sales & customers:** till sessions, Quick Sale, quotes, invoices, payments, returns, receipts/PDFs, customer statements, discount/approval controls.
4. **Purchases, expenses & accounting:** suppliers, goods received, bills, expenses, auto-journal posting, money accounts, period locking, year-end close, all financial reports (incl. VAT and TOT), dashboard.
5. **Subscriptions & admin:** pricing catalogue (modules, tiers, bundles, terms), price calculation + proration, trial, billing with mock provider, reminders, read-only enforcement, upgrades/downgrades, super-admin area. Then ZRA Smart Invoice as a follow-up.

Note: Phases 3 and 4 seed and post to the chart of accounts from the start; journal posting for sales is built in Phase 3 (needed for atomic sale posting), and reports/screens for accounting come in Phase 4.

For each phase:
- List the files you will create/change before starting.
- Include seed data for **one small demo retail store** (≈10 products incl. 2 batch-tracked and 2 with carton units, 5 customers, 3 suppliers, 2 locations — shop and back store — a week of transactions incl. till sessions) so I can test on a small dataset first. The owner will also sign up their own retail business on a test environment.
- Add tests for business rules (stock math, concurrency on last unit, journal balancing, tenant isolation, permission checks, idempotent retries, numbering).
- Finish with a short summary: what was built, how to run it, what to test manually, known gaps.

## 7. Business rules to get right
- Every journal entry must balance (debits = credits) — enforce in code and with a DB check, and test.
- Stock cannot go negative unless the business enables "allow negative stock" in settings; checks use row locks on `StockLevel`.
- Sale posting is atomic: document, document number, stock movements, `StockLevel` updates, payment and journal entry succeed or fail together (one DB transaction).
- Retried requests with the same idempotency key never create a second record.
- Voiding a document creates reversing entries; the original stays visible.
- Document numbers are sequential per business and type, assigned on issue, and never reused.
- Nothing can be posted, edited or voided inside a locked period.
- All dates stored in UTC, displayed in Africa/Lusaka time; business-day boundaries use Lusaka time.
- Prices may be entered VAT-inclusive or exclusive (business setting); VAT rounded per line, half-up, to the ngwee; documents show the VAT breakdown (VAT-registered businesses only).
- Weighted average cost recalculates on every goods receipt; sales and returns post COGS at the current average cost.

## 8. Code quality expectations
- Clear folder structure by module (`/modules/sales`, `/modules/inventory`, …) with services holding business logic, separate from UI.
- No business logic in React components.
- Typed end-to-end; no `any`.
- Meaningful error messages to the user; structured logging on the server.
- `README.md` with setup, env variables, seeding, backups and test commands. `.env.example` provided.
- **Backups:** document and script nightly `pg_dump` (plus object storage backup) with retention, and a tested restore procedure.

## 9. First task
Do **not** write application code yet. Reply with:
1. Proposed folder structure
2. Full Prisma schema draft for all MVP entities (including the RLS and composite-FK approach, and which parts need raw SQL migrations)
3. List of any assumptions or questions for me
Then wait for approval before starting Phase 1.

## 10. Open decisions (owner to confirm — build with the default until decided)
| # | Decision | Default for now |
|---|---|---|
| 1 | **ZRA Smart Invoice timing.** It is mandatory for VAT-registered businesses; if they are the main paying customers, Phase 5 may be too late commercially. | Keep as Phase 5 follow-up; data model is fiscal-ready from Phase 1. |
| 2 | **Launch scope.** Option to launch earlier with Quick Sale, inventory, expenses, till cash-up and basic P&L/VAT/TOT reports, adding credit invoicing and full purchasing after. | Build the full MVP in the phases above. |
| 3 | **Pharmacies.** Batch/expiry tracking added to support them. Pharmacy-specific rules (prescriptions, controlled drugs, ZAMRA requirements) are not included. | Batch/expiry only; no prescription features. |
| 4 | **Auth library.** v2 switches Auth.js → Better Auth for database sessions and simpler email/password flows. | Better Auth. |
| 5 | **Data protection & hosting.** Confirm registration obligations under the Data Protection Act, 2021 and whether data must be hosted in Zambia. | Host on a VPS chosen by the owner; region to be confirmed. |
| 6 | **Payment aggregator** for subscriptions (MoMo, Airtel, card). | Mock provider only. |
| 7 | **TOT rate** and VAT registration threshold. | Configurable in data; seed with the current ZRA rate, confirmed by the owner. |
| 8 | **Module split and dependencies.** | Core (free), Sales, Inventory, Purchases (requires Inventory), Expenses, Accounting. |
| 9 | **Actual prices**: tiers, module and bundle prices, extra-user price, term discounts. | Placeholder seed values; needed before Phase 5 goes live. |
| 10 | **Customer price levels** in the tenant's shop (e.g. retail vs trade price per customer). Pack units give carton pricing already. | Not included: one price per unit. |
