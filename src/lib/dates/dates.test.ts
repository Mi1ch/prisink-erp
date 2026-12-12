import { describe, expect, it } from "vitest";
import { addDays, financialYearOf, isDateString, lusakaDayStart, lusakaRange, monthOf, toLusakaDate } from "./index";

describe("Lusaka dates", () => {
  it("maps late-evening UTC instants to the next Lusaka day", () => {
    expect(toLusakaDate(new Date("2026-10-28T21:59:59Z"))).toBe("2026-10-28");
    expect(toLusakaDate(new Date("2026-10-28T22:00:00Z"))).toBe("2026-10-29");
  });

  it("gives day boundaries at 22:00 UTC", () => {
    expect(lusakaDayStart("2026-10-29").toISOString()).toBe("2026-10-28T22:00:00.000Z");
    const { start, end } = lusakaRange("2026-10-01", "2026-10-31");
    expect(start.toISOString()).toBe("2026-09-30T22:00:00.000Z");
    expect(end.toISOString()).toBe("2026-10-31T22:00:00.000Z");
  });

  it("validates date strings", () => {
    expect(isDateString("2026-02-28")).toBe(true);
    expect(isDateString("2026-02-30")).toBe(false);
    expect(isDateString("28/02/2026")).toBe(false);
  });

  it("computes months, day offsets and financial years", () => {
    expect(monthOf("2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(financialYearOf("2026-10-29", 1)).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(financialYearOf("2026-03-15", 4)).toEqual({ from: "2025-04-01", to: "2026-03-31" });
    expect(financialYearOf("2026-04-01", 4)).toEqual({ from: "2026-04-01", to: "2027-03-31" });
  });
});
