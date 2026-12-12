import type {
  AccountType,
  DocumentType,
  MembershipRole,
  MoneyAccountKind,
  Prisma,
  SystemAccount,
  TaxKind,
  TaxRegime,
} from "@prisma/client";
import { randomUUID } from "node:crypto";
import { financialYearOf, lusakaToday, dateStringToDbDate } from "@/lib/dates";
import { DEFAULT_PREFIXES } from "@/lib/numbering";

type Db = Prisma.TransactionClient;

interface AccountDef {
  code: string;
  name: string;
  type: AccountType;
  systemKey?: SystemAccount;
}

/** Simple chart of accounts for a small Zambian business (spec §4.8). */
export const CHART_OF_ACCOUNTS: AccountDef[] = [
  // Assets (money accounts get their own ledger accounts, see MONEY_ACCOUNTS)
  { code: "1100", name: "Accounts Receivable", type: "ASSET", systemKey: "ACCOUNTS_RECEIVABLE" },
  { code: "1200", name: "Inventory", type: "ASSET", systemKey: "INVENTORY" },
  { code: "1300", name: "VAT Input (claimable)", type: "ASSET", systemKey: "VAT_INPUT" },
  // Liabilities
  { code: "2000", name: "Accounts Payable", type: "LIABILITY", systemKey: "ACCOUNTS_PAYABLE" },
  { code: "2050", name: "Goods Received Not Billed", type: "LIABILITY", systemKey: "GOODS_RECEIVED_NOT_BILLED" },
  { code: "2100", name: "VAT Output", type: "LIABILITY", systemKey: "VAT_OUTPUT" },
  { code: "2150", name: "Turnover Tax Payable", type: "LIABILITY", systemKey: "TURNOVER_TAX_PAYABLE" },
  { code: "2200", name: "Customer Credit", type: "LIABILITY", systemKey: "CUSTOMER_CREDIT" },
  // Equity
  { code: "3000", name: "Owner's Equity", type: "EQUITY", systemKey: "OWNERS_EQUITY" },
  { code: "3100", name: "Owner's Drawings", type: "EQUITY", systemKey: "OWNERS_DRAWINGS" },
  { code: "3200", name: "Opening Balance Equity", type: "EQUITY", systemKey: "OPENING_BALANCE_EQUITY" },
  { code: "3300", name: "Retained Earnings", type: "EQUITY", systemKey: "RETAINED_EARNINGS" },
  // Income
  { code: "4000", name: "Sales Revenue", type: "INCOME", systemKey: "SALES_REVENUE" },
  { code: "4100", name: "Sales Returns", type: "INCOME", systemKey: "SALES_RETURNS" },
  { code: "4200", name: "Discounts Given", type: "INCOME", systemKey: "DISCOUNTS_GIVEN" },
  // Cost of sales and system expenses
  { code: "5000", name: "Cost of Goods Sold", type: "EXPENSE", systemKey: "COST_OF_GOODS_SOLD" },
  { code: "5100", name: "Stock Losses & Adjustments", type: "EXPENSE", systemKey: "STOCK_SHRINKAGE" },
  { code: "5200", name: "Cash Over/Short", type: "EXPENSE", systemKey: "CASH_OVER_SHORT" },
  { code: "5300", name: "Mobile Money & Bank Charges", type: "EXPENSE", systemKey: "PAYMENT_CHARGES" },
];

/** Expense categories, each with its own expense account. */
export const EXPENSE_CATEGORIES: { code: string; name: string }[] = [
  { code: "6000", name: "Rent" },
  { code: "6010", name: "Transport & Fuel" },
  { code: "6020", name: "Electricity & Water" },
  { code: "6030", name: "Salaries & Wages" },
  { code: "6040", name: "Airtime & Data" },
  { code: "6050", name: "Repairs & Maintenance" },
  { code: "6060", name: "Licences & Council Fees" },
  { code: "6070", name: "Marketing" },
  { code: "6080", name: "Office & Shop Supplies" },
  { code: "6090", name: "Security" },
  { code: "6900", name: "General Expenses" },
];

interface MoneyAccountDef {
  code: string;
  name: string;
  kind: MoneyAccountKind;
  atMainLocation?: boolean;
  method?: { name: string; isCash?: boolean };
}

export const MONEY_ACCOUNTS: MoneyAccountDef[] = [
  { code: "1010", name: "Cash Drawer - Main", kind: "CASH", atMainLocation: true, method: { name: "Cash", isCash: true } },
  { code: "1020", name: "MTN MoMo", kind: "MOBILE_MONEY", method: { name: "MTN MoMo" } },
  { code: "1030", name: "Airtel Money", kind: "MOBILE_MONEY", method: { name: "Airtel Money" } },
  { code: "1040", name: "Bank Account", kind: "BANK", method: { name: "Bank Transfer" } },
  { code: "1050", name: "Card Settlements", kind: "CARD", method: { name: "Card" } },
];

export const PRODUCT_CATEGORIES = ["General"];

/** Default discount limits per role (Owner can change them in settings). */
export const ROLE_POLICIES: { role: MembershipRole; maxDiscountPercent: string; canOverridePrice: boolean }[] = [
  { role: "OWNER", maxDiscountPercent: "100", canOverridePrice: true },
  { role: "MANAGER", maxDiscountPercent: "20", canOverridePrice: true },
  { role: "CASHIER", maxDiscountPercent: "5", canOverridePrice: false },
  { role: "ACCOUNTANT", maxDiscountPercent: "0", canOverridePrice: false },
];

/** Turnover Tax rate seeded for TOT businesses. Confirm against current ZRA guidance (spec §10 #7). */
export const DEFAULT_TOT_RATE = "5";

export function taxRatesFor(regime: TaxRegime): { name: string; kind: TaxKind; rate: string; isDefault: boolean }[] {
  switch (regime) {
    case "VAT":
      return [
        { name: "VAT 16%", kind: "VAT_STANDARD", rate: "16", isDefault: true },
        { name: "Zero-rated", kind: "VAT_ZERO_RATED", rate: "0", isDefault: false },
        { name: "Exempt", kind: "VAT_EXEMPT", rate: "0", isDefault: false },
      ];
    case "TURNOVER_TAX":
      return [
        { name: "No VAT", kind: "VAT_EXEMPT", rate: "0", isDefault: true },
        { name: "Turnover Tax", kind: "TURNOVER_TAX", rate: DEFAULT_TOT_RATE, isDefault: false },
      ];
    case "NONE":
      return [{ name: "No tax", kind: "VAT_EXEMPT", rate: "0", isDefault: true }];
  }
}

export interface DefaultsInput {
  businessId: string;
  taxRegime: TaxRegime;
  financialYearStartMonth: number;
}

/**
 * Creates everything a new business needs to start trading (spec §4.1). Runs inside the
 * registration transaction.
 */
export async function createBusinessDefaults(tx: Db, input: DefaultsInput): Promise<{ mainLocationId: string }> {
  const { businessId } = input;

  await tx.businessSettings.create({ data: { businessId } });

  const mainLocationId = randomUUID();
  await tx.location.create({ data: { id: mainLocationId, businessId, name: "Main", isDefault: true } });

  await tx.taxRate.createMany({ data: taxRatesFor(input.taxRegime).map((t) => ({ ...t, businessId })) });

  await tx.ledgerAccount.createMany({
    data: CHART_OF_ACCOUNTS.map((a) => ({ businessId, code: a.code, name: a.name, type: a.type, systemKey: a.systemKey, isSystem: true })),
  });

  for (const def of MONEY_ACCOUNTS) {
    const ledger = await tx.ledgerAccount.create({
      data: { businessId, code: def.code, name: def.name, type: "ASSET", isSystem: true },
    });
    const money = await tx.moneyAccount.create({
      data: {
        businessId,
        name: def.name,
        kind: def.kind,
        ledgerAccountId: ledger.id,
        locationId: def.atMainLocation ? mainLocationId : null,
      },
    });
    if (def.method) {
      await tx.paymentMethod.create({
        data: {
          businessId,
          name: def.method.name,
          moneyAccountId: money.id,
          isCash: def.method.isCash ?? false,
          sortOrder: MONEY_ACCOUNTS.indexOf(def),
        },
      });
    }
  }

  for (const cat of EXPENSE_CATEGORIES) {
    const account = await tx.ledgerAccount.create({ data: { businessId, code: cat.code, name: cat.name, type: "EXPENSE" } });
    await tx.expenseCategory.create({ data: { businessId, name: cat.name, accountId: account.id } });
  }

  await tx.productCategory.createMany({ data: PRODUCT_CATEGORIES.map((name) => ({ businessId, name })) });

  await tx.documentSequence.createMany({
    data: (Object.entries(DEFAULT_PREFIXES) as [DocumentType, string][]).map(([documentType, prefix]) => ({
      businessId,
      documentType,
      prefix,
    })),
  });

  await tx.rolePolicy.createMany({ data: ROLE_POLICIES.map((p) => ({ ...p, businessId })) });

  await tx.customer.create({ data: { businessId, name: "Walk-in customer", isWalkIn: true } });

  const fy = financialYearOf(lusakaToday(), input.financialYearStartMonth);
  await tx.financialYear.create({
    data: { businessId, startDate: dateStringToDbDate(fy.from), endDate: dateStringToDbDate(fy.to) },
  });

  return { mainLocationId };
}
