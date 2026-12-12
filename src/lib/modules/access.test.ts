import { describe, expect, it } from "vitest";
import { effectiveStatus, isWritable } from "./access";

const now = new Date("2026-10-29T10:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

describe("effectiveStatus", () => {
  it("keeps an unexpired trial and makes an expired one read-only", () => {
    const base = { currentPeriodEnd: null, graceEndsAt: null };
    expect(effectiveStatus({ ...base, status: "TRIALING", trialEndsAt: days(3) }, now)).toBe("TRIALING");
    expect(effectiveStatus({ ...base, status: "TRIALING", trialEndsAt: days(-1) }, now)).toBe("READ_ONLY");
  });

  it("moves a lapsed paid period into 7 days of grace, then read-only", () => {
    const base = { status: "ACTIVE" as const, trialEndsAt: null, graceEndsAt: null };
    expect(effectiveStatus({ ...base, currentPeriodEnd: days(10) }, now)).toBe("ACTIVE");
    expect(effectiveStatus({ ...base, currentPeriodEnd: days(-3) }, now)).toBe("GRACE");
    expect(effectiveStatus({ ...base, currentPeriodEnd: days(-8) }, now)).toBe("READ_ONLY");
  });

  it("ends grace on graceEndsAt and never revives suspended businesses", () => {
    expect(effectiveStatus({ status: "GRACE", trialEndsAt: null, currentPeriodEnd: null, graceEndsAt: days(-1) }, now)).toBe(
      "READ_ONLY",
    );
    expect(effectiveStatus({ status: "SUSPENDED", trialEndsAt: days(5), currentPeriodEnd: null, graceEndsAt: null }, now)).toBe(
      "SUSPENDED",
    );
  });

  it("allows writes only in trial, active and grace", () => {
    expect(isWritable("TRIALING")).toBe(true);
    expect(isWritable("GRACE")).toBe(true);
    expect(isWritable("READ_ONLY")).toBe(false);
    expect(isWritable("SUSPENDED")).toBe(false);
  });
});
