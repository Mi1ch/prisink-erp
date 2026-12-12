import type { MembershipRole, ModuleCode } from "@prisma/client";
import { ForbiddenError, ModuleNotEnabledError, ReadOnlyError } from "@/lib/errors";
import { MODULE_LABELS } from "@/lib/modules/access";

const ALL: MembershipRole[] = ["OWNER", "MANAGER", "CASHIER", "ACCOUNTANT"];
const OWNER: MembershipRole[] = ["OWNER"];
const OWNER_MANAGER: MembershipRole[] = ["OWNER", "MANAGER"];
const OWNER_ACCOUNTANT: MembershipRole[] = ["OWNER", "ACCOUNTANT"];
const BACK_OFFICE_VIEW: MembershipRole[] = ["OWNER", "MANAGER", "ACCOUNTANT"];
const FRONT_DESK: MembershipRole[] = ["OWNER", "MANAGER", "CASHIER"];

interface ActionRule {
  roles: MembershipRole[];
  module: ModuleCode;
  /** Writes are blocked while the subscription is read-only. */
  write: boolean;
}

/**
 * The permission matrix: every server action names one of these. Review this table to see
 * exactly who can do what. Manager approvals (discount over limit, voids...) are checked
 * separately at the point of use, against RolePolicy.
 */
export const ACTIONS = {
  // Core
  "dashboard.view": { roles: ALL, module: "CORE", write: false },
  "business.view": { roles: ALL, module: "CORE", write: false },
  "business.update": { roles: OWNER, module: "CORE", write: true },
  "users.view": { roles: BACK_OFFICE_VIEW, module: "CORE", write: false },
  "users.manage": { roles: OWNER, module: "CORE", write: true },
  "locations.manage": { roles: OWNER, module: "CORE", write: true },
  "settings.manage": { roles: OWNER, module: "CORE", write: true },
  "billing.manage": { roles: OWNER, module: "CORE", write: false }, // must work while read-only, to renew
  "audit.view": { roles: OWNER_ACCOUNTANT, module: "CORE", write: false },
  "products.view": { roles: ALL, module: "CORE", write: false },
  "products.manage": { roles: OWNER_MANAGER, module: "CORE", write: true },
  "customers.view": { roles: ALL, module: "CORE", write: false },
  "customers.manage": { roles: FRONT_DESK, module: "CORE", write: true },
  "reports.view": { roles: BACK_OFFICE_VIEW, module: "CORE", write: false },

  // Inventory
  "stock.view": { roles: ALL, module: "INVENTORY", write: false },
  "stock.adjust": { roles: OWNER_MANAGER, module: "INVENTORY", write: true },
  "stock.transfer": { roles: OWNER_MANAGER, module: "INVENTORY", write: true },
  "stock.import": { roles: OWNER_MANAGER, module: "INVENTORY", write: true },

  // Sales
  "sales.view": { roles: ALL, module: "SALES", write: false },
  "sales.sell": { roles: FRONT_DESK, module: "SALES", write: true },
  "sales.quote": { roles: FRONT_DESK, module: "SALES", write: true },
  "sales.invoice": { roles: FRONT_DESK, module: "SALES", write: true },
  "sales.return": { roles: OWNER_MANAGER, module: "SALES", write: true },
  "sales.void": { roles: OWNER_MANAGER, module: "SALES", write: true },
  "payments.receive": { roles: FRONT_DESK, module: "SALES", write: true },
  "tills.operate": { roles: FRONT_DESK, module: "SALES", write: true },
  "tills.review": { roles: OWNER_MANAGER, module: "SALES", write: true },

  // Purchases
  "purchases.view": { roles: BACK_OFFICE_VIEW, module: "PURCHASES", write: false },
  "purchases.manage": { roles: OWNER_MANAGER, module: "PURCHASES", write: true },
  "suppliers.manage": { roles: OWNER_MANAGER, module: "PURCHASES", write: true },
  "bills.pay": { roles: OWNER_MANAGER, module: "PURCHASES", write: true },

  // Expenses
  "expenses.view": { roles: BACK_OFFICE_VIEW, module: "EXPENSES", write: false },
  "expenses.record": { roles: OWNER_MANAGER, module: "EXPENSES", write: true },

  // Accounting
  "accounting.view": { roles: BACK_OFFICE_VIEW, module: "ACCOUNTING", write: false },
  "accounting.journal": { roles: OWNER_ACCOUNTANT, module: "ACCOUNTING", write: true },
  "accounting.reconcile": { roles: OWNER_ACCOUNTANT, module: "ACCOUNTING", write: true },
  "accounting.transfer": { roles: OWNER_MANAGER, module: "ACCOUNTING", write: true },
  "accounting.lockPeriod": { roles: OWNER_ACCOUNTANT, module: "ACCOUNTING", write: true },
  "accounting.closeYear": { roles: OWNER_ACCOUNTANT, module: "ACCOUNTING", write: true },
  "reports.financial": { roles: OWNER_ACCOUNTANT, module: "ACCOUNTING", write: false },
} as const satisfies Record<string, ActionRule>;

export type ActionName = keyof typeof ACTIONS;

export interface AuthzSubject {
  role: MembershipRole;
  modules: readonly ModuleCode[];
  writable: boolean;
}

export type Denial = "ROLE" | "MODULE" | "READ_ONLY";

/** Why `subject` may not perform `action`, or null if allowed. */
export function checkAction(subject: AuthzSubject, action: ActionName): Denial | null {
  const rule: ActionRule = ACTIONS[action];
  if (!rule.roles.includes(subject.role)) return "ROLE";
  if (rule.module !== "CORE" && !subject.modules.includes(rule.module)) return "MODULE";
  if (rule.write && !subject.writable) return "READ_ONLY";
  return null;
}

export function can(subject: AuthzSubject, action: ActionName): boolean {
  return checkAction(subject, action) === null;
}

/** Throws a user-facing error unless `subject` may perform `action`. */
export function authorize(subject: AuthzSubject, action: ActionName): void {
  const denial = checkAction(subject, action);
  if (denial === "ROLE") throw new ForbiddenError();
  if (denial === "MODULE") throw new ModuleNotEnabledError(MODULE_LABELS[ACTIONS[action].module]);
  if (denial === "READ_ONLY") throw new ReadOnlyError();
}

export interface LocationScope {
  allLocations: boolean;
  locationIds: readonly string[];
}

export function canAccessLocation(scope: LocationScope, locationId: string): boolean {
  return scope.allLocations || scope.locationIds.includes(locationId);
}

export function assertLocationAccess(scope: LocationScope, locationId: string): void {
  if (!canAccessLocation(scope, locationId)) throw new ForbiddenError("You don't have access to that location.");
}

export const ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  ACCOUNTANT: "Accountant",
};
