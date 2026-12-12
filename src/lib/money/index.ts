/**
 * Money and tax arithmetic. All amounts are bigint ngwee (1 ZMW = 100 ngwee).
 * Quantities and rates arrive as decimal strings (Prisma Decimal -> toString()) and are
 * converted to scaled bigints, so no floating point is ever involved.
 *
 * Rounding: half away from zero, to the ngwee, per line (spec §2).
 */

export type Ngwee = bigint;

export const QTY_SCALE = 1000n; // Decimal(14,3)
export const RATE_SCALE = 10_000n; // Decimal(7,4) percent, e.g. "16.0000" -> 160000n
const PERCENT = 100n;

/** Divide and round half away from zero. */
export function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new RangeError("Division by zero");
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = (n * 2n + d) / (2n * d);
  return negative ? -q : q;
}

/** Parse a decimal string ("12.5", "-0.125") into a bigint scaled by 10^decimals. Rejects extra precision. */
export function parseScaled(value: string, decimals: number): bigint {
  const s = value.trim();
  const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(s);
  if (!match) throw new RangeError(`Invalid number: "${value}"`);
  const [, sign, whole = "0", frac = ""] = match;
  const trimmed = frac.replace(/0+$/, "");
  if (trimmed.length > decimals) throw new RangeError(`Too many decimal places in "${value}" (max ${decimals})`);
  const scaled = BigInt(whole + frac.padEnd(decimals, "0").slice(0, decimals));
  return sign ? -scaled : scaled;
}

/** Format a scaled bigint back to a plain decimal string. */
export function formatScaled(value: bigint, decimals: number): string {
  const negative = value < 0n;
  const abs = (negative ? -value : value).toString().padStart(decimals + 1, "0");
  const whole = abs.slice(0, abs.length - decimals);
  const frac = abs.slice(abs.length - decimals);
  return `${negative ? "-" : ""}${whole}${decimals > 0 ? `.${frac}` : ""}`;
}

/** "1234.5" -> 123450n. Accepts at most 2 decimals. */
export function toNgwee(kwacha: string): Ngwee {
  return parseScaled(kwacha.replace(/,/g, ""), 2);
}

/** 123450n -> "1234.50" (for inputs and CSV). */
export function ngweeToDecimalString(amount: Ngwee): string {
  return formatScaled(amount, 2);
}

/** 123450n -> "K1,234.50" (for display). */
export function formatZmw(amount: Ngwee, opts: { symbol?: boolean } = {}): string {
  const negative = amount < 0n;
  const [whole = "0", frac = "00"] = formatScaled(negative ? -amount : amount, 2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const symbol = opts.symbol === false ? "" : "K";
  return `${negative ? "-" : ""}${symbol}${grouped}.${frac}`;
}

export type PriceEntryMode = "TAX_INCLUSIVE" | "TAX_EXCLUSIVE";

export interface LineInput {
  /** Price per unit in ngwee, as entered (inclusive or exclusive of tax per `mode`). */
  unitPrice: Ngwee;
  /** Quantity as a decimal string, up to 3 dp. */
  quantity: string;
  /** Discount for the whole line in ngwee, in the same basis as unitPrice. */
  discount?: Ngwee;
  /** Tax rate in percent as a decimal string, e.g. "16" or "16.0000"; "0" for zero-rated/exempt/TOT. */
  ratePercent: string;
  mode: PriceEntryMode;
}

export interface LineAmounts {
  net: Ngwee;
  tax: Ngwee;
  gross: Ngwee;
}

/**
 * Net, tax and gross for one document line. Tax is rounded once per line;
 * net + tax === gross always holds.
 */
export function calculateLine(input: LineInput): LineAmounts {
  const qty = parseScaled(input.quantity, 3);
  if (qty <= 0n) throw new RangeError("Quantity must be greater than zero");
  if (input.unitPrice < 0n) throw new RangeError("Price cannot be negative");
  const rate = parseScaled(input.ratePercent, 4);
  if (rate < 0n) throw new RangeError("Tax rate cannot be negative");
  const discount = input.discount ?? 0n;
  if (discount < 0n) throw new RangeError("Discount cannot be negative");

  const extended = divRound(input.unitPrice * qty, QTY_SCALE);
  const amount = extended - discount;
  if (amount < 0n) throw new RangeError("Discount cannot exceed the line amount");

  const rateDenominator = PERCENT * RATE_SCALE; // 1_000_000
  if (input.mode === "TAX_EXCLUSIVE") {
    const tax = divRound(amount * rate, rateDenominator);
    return { net: amount, tax, gross: amount + tax };
  }
  const net = divRound(amount * rateDenominator, rateDenominator + rate);
  return { net, tax: amount - net, gross: amount };
}

/**
 * Split `total` across `weights` in proportion, using largest remainders so the parts
 * add up exactly to `total`. Used to spread a document-level discount over lines.
 */
export function allocateProRata(total: Ngwee, weights: bigint[]): Ngwee[] {
  if (total < 0n) throw new RangeError("Total must not be negative");
  const sum = weights.reduce((a, b) => a + b, 0n);
  if (weights.some((w) => w < 0n)) throw new RangeError("Weights must not be negative");
  if (sum === 0n) {
    if (total === 0n) return weights.map(() => 0n);
    throw new RangeError("Cannot allocate across zero weights");
  }
  const parts = weights.map((w) => (total * w) / sum);
  let remainder = total - parts.reduce((a, b) => a + b, 0n);
  const order = weights
    .map((w, i) => ({ i, rem: (total * w) % sum }))
    .sort((a, b) => (b.rem === a.rem ? a.i - b.i : b.rem > a.rem ? 1 : -1));
  for (const { i } of order) {
    if (remainder === 0n) break;
    parts[i] = (parts[i] ?? 0n) + 1n;
    remainder -= 1n;
  }
  return parts;
}
