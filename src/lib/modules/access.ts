import type { ModuleCode, SubscriptionStatus } from "@prisma/client";

export const MODULE_LABELS: Record<ModuleCode, string> = {
  CORE: "Core",
  SALES: "Sales",
  INVENTORY: "Inventory",
  PURCHASES: "Purchases",
  EXPENSES: "Expenses",
  ACCOUNTING: "Accounting",
};

export const GRACE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SubscriptionSnapshot {
  status: SubscriptionStatus;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
  graceEndsAt: Date | null;
}

/**
 * Status as of `now`, even if the background job that moves subscriptions between states
 * hasn't run yet (spec §4.10): trial over -> read-only; paid period over -> grace for 7 days
 * -> read-only.
 */
export function effectiveStatus(sub: SubscriptionSnapshot, now: Date = new Date()): SubscriptionStatus {
  switch (sub.status) {
    case "SUSPENDED":
    case "READ_ONLY":
      return sub.status;
    case "TRIALING":
      return sub.trialEndsAt && sub.trialEndsAt <= now ? "READ_ONLY" : "TRIALING";
    case "ACTIVE": {
      if (!sub.currentPeriodEnd || sub.currentPeriodEnd > now) return "ACTIVE";
      const graceEnd = new Date(sub.currentPeriodEnd.getTime() + GRACE_DAYS * DAY_MS);
      return graceEnd > now ? "GRACE" : "READ_ONLY";
    }
    case "GRACE":
      return sub.graceEndsAt && sub.graceEndsAt <= now ? "READ_ONLY" : "GRACE";
  }
}

export function isWritable(status: SubscriptionStatus): boolean {
  return status === "TRIALING" || status === "ACTIVE" || status === "GRACE";
}

export interface SubscriptionAccess {
  status: SubscriptionStatus;
  writable: boolean;
  trialEndsAt: Date | null;
  /** Whole days left in the trial (rounded up), or null when not trialling. */
  trialDaysLeft: number | null;
  currentPeriodEnd: Date | null;
  modules: ModuleCode[];
  tierName: string;
  maxUsers: number | null; // null = unlimited
  maxLocations: number | null;
}
