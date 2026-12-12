import { describe, expect, it } from "vitest";
import {
  allocateProRata,
  calculateLine,
  divRound,
  formatScaled,
  formatZmw,
  ngweeToDecimalString,
  parseScaled,
  toNgwee,
} from "./index";

describe("divRound", () => {
  it("rounds half away from zero", () => {
    expect(divRound(5n, 2n)).toBe(3n);
    expect(divRound(-5n, 2n)).toBe(-3n);
    expect(divRound(4n, 3n)).toBe(1n);
    expect(divRound(5n, 3n)).toBe(2n);
  });
});

describe("parsing and formatting", () => {
  it("parses decimal strings exactly", () => {
    expect(parseScaled("12.5", 3)).toBe(12500n);
    expect(parseScaled("-0.125", 3)).toBe(-125n);
    expect(parseScaled("16.0000", 4)).toBe(160000n);
    expect(() => parseScaled("1.2345", 3)).toThrow();
    expect(() => parseScaled("abc", 2)).toThrow();
  });

  it("round-trips scaled values", () => {
    expect(formatScaled(12500n, 3)).toBe("12.500");
    expect(formatScaled(-5n, 2)).toBe("-0.05");
  });

  it("converts kwacha and ngwee", () => {
    expect(toNgwee("1,234.5")).toBe(123450n);
    expect(ngweeToDecimalString(123450n)).toBe("1234.50");
    expect(formatZmw(123456789n)).toBe("K1,234,567.89");
    expect(formatZmw(-50n)).toBe("-K0.50");
  });
});

describe("calculateLine", () => {
  it("adds VAT on top of exclusive prices", () => {
    // 3 x K10.00 at 16% = K30.00 + K4.80
    expect(calculateLine({ unitPrice: 1000n, quantity: "3", ratePercent: "16", mode: "TAX_EXCLUSIVE" })).toEqual({
      net: 3000n,
      tax: 480n,
      gross: 3480n,
    });
  });

  it("extracts VAT from inclusive prices", () => {
    // K116.00 inclusive at 16% -> K100.00 net + K16.00 VAT
    expect(calculateLine({ unitPrice: 11600n, quantity: "1", ratePercent: "16", mode: "TAX_INCLUSIVE" })).toEqual({
      net: 10000n,
      tax: 1600n,
      gross: 11600n,
    });
  });

  it("rounds once per line and keeps net + tax = gross", () => {
    // K9.99 inclusive at 16%: net = 999 / 1.16 = 861.21 -> 861, tax = 138
    const r = calculateLine({ unitPrice: 999n, quantity: "1", ratePercent: "16", mode: "TAX_INCLUSIVE" });
    expect(r).toEqual({ net: 861n, tax: 138n, gross: 999n });
    expect(r.net + r.tax).toBe(r.gross);
  });

  it("handles fractional quantities and discounts", () => {
    // 2.5 kg x K12.00 = K30.00, less K5.00 discount = K25.00 exclusive, VAT K4.00
    expect(
      calculateLine({ unitPrice: 1200n, quantity: "2.5", discount: 500n, ratePercent: "16", mode: "TAX_EXCLUSIVE" }),
    ).toEqual({ net: 2500n, tax: 400n, gross: 2900n });
  });

  it("charges no tax at zero rate", () => {
    expect(calculateLine({ unitPrice: 1000n, quantity: "2", ratePercent: "0", mode: "TAX_INCLUSIVE" })).toEqual({
      net: 2000n,
      tax: 0n,
      gross: 2000n,
    });
  });

  it("rejects invalid input", () => {
    expect(() => calculateLine({ unitPrice: 100n, quantity: "0", ratePercent: "16", mode: "TAX_EXCLUSIVE" })).toThrow();
    expect(() =>
      calculateLine({ unitPrice: 100n, quantity: "1", discount: 200n, ratePercent: "16", mode: "TAX_EXCLUSIVE" }),
    ).toThrow();
  });
});

describe("allocateProRata", () => {
  it("splits exactly, giving remainders to the largest fractions", () => {
    expect(allocateProRata(100n, [1n, 1n, 1n])).toEqual([34n, 33n, 33n]);
    expect(allocateProRata(1000n, [3000n, 1000n])).toEqual([750n, 250n]);
    const parts = allocateProRata(997n, [123n, 456n, 789n]);
    expect(parts.reduce((a, b) => a + b, 0n)).toBe(997n);
  });

  it("handles zero totals and rejects impossible splits", () => {
    expect(allocateProRata(0n, [0n, 0n])).toEqual([0n, 0n]);
    expect(() => allocateProRata(5n, [0n, 0n])).toThrow();
  });
});
