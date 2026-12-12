-- =============================================================================
-- Tenant isolation (Row-Level Security), grants for the restricted app role,
-- and constraints Prisma cannot express.
--
-- The app connects as `erp_app` (no BYPASSRLS, not table owner). Each tenant request
-- runs in a transaction that sets:
--   app.business_id  -> the active business (uuid)
--   app.user_id      -> the signed-in user (text)
-- Without app.business_id, tenant tables return no rows and reject writes.
-- New tables get NO access by default: every later migration must grant + add a policy
-- (tests/integration/rls-coverage.test.ts fails otherwise).
-- =============================================================================

CREATE OR REPLACE FUNCTION app_business_id() RETURNS uuid
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.business_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION app_user_id() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.user_id', true), '') $$;

GRANT USAGE ON SCHEMA public TO erp_app;
GRANT EXECUTE ON FUNCTION app_business_id(), app_user_id() TO erp_app;

-- --- Auth tables (Better Auth): not tenant data -------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON "User", "Session", "Account", "Verification" TO erp_app;

-- --- Standard tenant tables: full tenant policy -------------------------------
DO $$
DECLARE
  t text;
  tenant_tables text[] := ARRAY[
    'BusinessSettings', 'MembershipLocation', 'Invitation', 'RolePolicy', 'DocumentSequence',
    'IdempotencyKey', 'AuditLog', 'StoredFile', 'Approval',
    'Location', 'TaxRate', 'ProductCategory', 'Product', 'ProductUnit', 'Batch',
    'StockLevel', 'BatchStockLevel', 'StockMovement', 'StockAdjustment', 'StockAdjustmentLine',
    'StockTransfer', 'StockTransferLine',
    'Customer', 'SalesDocument', 'SalesDocumentLine', 'SalesAllocation', 'CustomerPayment',
    'TillSession', 'TillCashEvent',
    'Supplier', 'PurchaseOrder', 'PurchaseOrderLine', 'GoodsReceipt', 'GoodsReceiptLine',
    'SupplierBill', 'SupplierBillLine', 'SupplierPayment', 'SupplierPaymentAllocation',
    'ExpenseCategory', 'Expense', 'RecurringExpense',
    'LedgerAccount', 'MoneyAccount', 'PaymentMethod', 'MoneyTransfer', 'EquityTransaction',
    'JournalEntry', 'JournalLine', 'Reconciliation', 'FinancialYear'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING ("businessId" = app_business_id()) WITH CHECK ("businessId" = app_business_id())',
      t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %I TO erp_app', t);
  END LOOP;
END
$$;

-- --- Business: own row, plus businesses the user belongs to (for the switcher) ---
ALTER TABLE "Business" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Business"
  USING (
    id = app_business_id()
    OR EXISTS (
      SELECT 1 FROM "Membership" m
      WHERE m."businessId" = "Business".id AND m."userId" = app_user_id() AND m.status = 'ACTIVE'
    )
  )
  WITH CHECK (id = app_business_id());
GRANT SELECT, UPDATE ON "Business" TO erp_app; -- created by onboarding (platform role)

-- --- Membership: rows of the active business, plus the user's own memberships ----
ALTER TABLE "Membership" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Membership"
  USING ("businessId" = app_business_id() OR "userId" = app_user_id())
  WITH CHECK ("businessId" = app_business_id());
GRANT SELECT, INSERT, UPDATE ON "Membership" TO erp_app;

-- --- Append-only / immutable tables: take back UPDATE ---------------------------
REVOKE UPDATE ON "AuditLog", "StockMovement", "JournalEntry", "JournalLine" FROM erp_app;
-- Reconciliation only marks lines as reconciled.
GRANT UPDATE ("reconciliationId", "reconciledAt") ON "JournalLine" TO erp_app;

-- --- Hard deletes are only allowed where nothing financial is lost --------------
GRANT DELETE ON "MembershipLocation", "SalesDocumentLine", "PurchaseOrderLine" TO erp_app;

-- Platform tables (catalogue, subscriptions, billing, admin) get no erp_app grants:
-- they are read and written through the platform client only.

-- =============================================================================
-- Constraints
-- =============================================================================

ALTER TABLE "JournalLine"
  ADD CONSTRAINT journal_line_one_sided
  CHECK ("debit" >= 0 AND "credit" >= 0 AND (("debit" = 0) <> ("credit" = 0)));

ALTER TABLE "SalesAllocation"
  ADD CONSTRAINT sales_allocation_one_source CHECK (num_nonnulls("paymentId", "creditNoteId") = 1),
  ADD CONSTRAINT sales_allocation_positive CHECK ("amount" > 0);

ALTER TABLE "SupplierPaymentAllocation"
  ADD CONSTRAINT supplier_allocation_positive CHECK ("amount" > 0);

ALTER TABLE "StockMovement"
  ADD CONSTRAINT stock_movement_single_source
  CHECK (num_nonnulls("salesDocumentLineId", "goodsReceiptLineId", "stockAdjustmentLineId", "stockTransferLineId") <= 1);

ALTER TABLE "SalesDocument"
  ADD CONSTRAINT sales_document_number_when_issued CHECK ("status" = 'DRAFT' OR "number" IS NOT NULL);

ALTER TABLE "ProductUnit"
  ADD CONSTRAINT product_unit_factor_positive CHECK ("factor" > 0);

ALTER TABLE "Product"
  ADD CONSTRAINT product_price_non_negative CHECK ("sellingPrice" >= 0);

ALTER TABLE "DocumentSequence"
  ADD CONSTRAINT document_sequence_positive CHECK ("nextNumber" >= 1);

ALTER TABLE "TaxRate"
  ADD CONSTRAINT tax_rate_range CHECK ("rate" >= 0 AND "rate" <= 100);

-- Partial unique indexes
CREATE UNIQUE INDEX customer_one_walk_in ON "Customer" ("businessId") WHERE "isWalkIn";
CREATE UNIQUE INDEX location_one_default ON "Location" ("businessId") WHERE "isDefault";
CREATE UNIQUE INDEX tax_rate_one_default ON "TaxRate" ("businessId") WHERE "isDefault";
CREATE UNIQUE INDEX till_one_open_per_user_location
  ON "TillSession" ("businessId", "openedById", "locationId") WHERE "status" = 'OPEN';
