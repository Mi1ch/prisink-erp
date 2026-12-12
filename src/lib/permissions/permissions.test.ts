import { describe, expect, it } from "vitest";
import type { ModuleCode } from "@prisma/client";
import { ForbiddenError, ModuleNotEnabledError, ReadOnlyError } from "@/lib/errors";
import { ACTIONS, authorize, canAccessLocation, checkAction, type ActionName } from "./index";

const allModules: ModuleCode[] = ["CORE", "SALES", "INVENTORY", "PURCHASES", "EXPENSES", "ACCOUNTING"];

describe("permission matrix", () => {
  it("lets the owner do everything when all modules are enabled", () => {
    for (const action of Object.keys(ACTIONS) as ActionName[]) {
      expect(checkAction({ role: "OWNER", modules: allModules, writable: true }, action)).toBeNull();
    }
  });

  it("keeps cashiers to front-desk work", () => {
    const cashier = { role: "CASHIER" as const, modules: allModules, writable: true };
    expect(checkAction(cashier, "sales.sell")).toBeNull();
    expect(checkAction(cashier, "tills.operate")).toBeNull();
    expect(checkAction(cashier, "sales.void")).toBe("ROLE");
    expect(checkAction(cashier, "sales.return")).toBe("ROLE");
    expect(checkAction(cashier, "users.manage")).toBe("ROLE");
    expect(checkAction(cashier, "reports.financial")).toBe("ROLE");
    expect(checkAction(cashier, "stock.adjust")).toBe("ROLE");
  });

  it("keeps managers out of owner-only settings and journals", () => {
    const manager = { role: "MANAGER" as const, modules: allModules, writable: true };
    expect(checkAction(manager, "sales.void")).toBeNull();
    expect(checkAction(manager, "users.manage")).toBe("ROLE");
    expect(checkAction(manager, "settings.manage")).toBe("ROLE");
    expect(checkAction(manager, "accounting.journal")).toBe("ROLE");
    expect(checkAction(manager, "accounting.lockPeriod")).toBe("ROLE");
  });

  it("makes accountants read-mostly", () => {
    const accountant = { role: "ACCOUNTANT" as const, modules: allModules, writable: true };
    expect(checkAction(accountant, "accounting.journal")).toBeNull();
    expect(checkAction(accountant, "reports.financial")).toBeNull();
    expect(checkAction(accountant, "sales.sell")).toBe("ROLE");
    expect(checkAction(accountant, "expenses.record")).toBe("ROLE");
  });

  it("blocks actions from modules not in the subscription", () => {
    const owner = { role: "OWNER" as const, modules: ["CORE", "SALES"] as ModuleCode[], writable: true };
    expect(checkAction(owner, "sales.sell")).toBeNull();
    expect(checkAction(owner, "purchases.manage")).toBe("MODULE");
    expect(() => authorize(owner, "purchases.manage")).toThrow(ModuleNotEnabledError);
  });

  it("allows reads but blocks writes when read-only, except renewing", () => {
    const owner = { role: "OWNER" as const, modules: allModules, writable: false };
    expect(checkAction(owner, "sales.view")).toBeNull();
    expect(checkAction(owner, "billing.manage")).toBeNull();
    expect(checkAction(owner, "sales.sell")).toBe("READ_ONLY");
    expect(() => authorize(owner, "sales.sell")).toThrow(ReadOnlyError);
  });

  it("throws Forbidden for the wrong role", () => {
    expect(() => authorize({ role: "CASHIER", modules: allModules, writable: true }, "users.manage")).toThrow(ForbiddenError);
  });
});

describe("location scope", () => {
  it("restricts members to their assigned locations", () => {
    expect(canAccessLocation({ allLocations: true, locationIds: [] }, "a")).toBe(true);
    expect(canAccessLocation({ allLocations: false, locationIds: ["a"] }, "a")).toBe(true);
    expect(canAccessLocation({ allLocations: false, locationIds: ["a"] }, "b")).toBe(false);
  });
});
