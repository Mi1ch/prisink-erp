/**
 * Africa/Lusaka is UTC+2 all year (no daylight saving), so business-day boundaries are
 * fixed offsets from UTC. Timestamps are stored in UTC; "business dates" (@db.Date) are
 * Lusaka calendar dates, passed around as "YYYY-MM-DD" strings.
 */

export const LUSAKA_TZ = "Africa/Lusaka";
const OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type DateString = string; // "YYYY-MM-DD"

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateString(value: string): value is DateString {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/** The Lusaka calendar date of an instant. */
export function toLusakaDate(instant: Date): DateString {
  return new Date(instant.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Today's Lusaka date. */
export function lusakaToday(now: Date = new Date()): DateString {
  return toLusakaDate(now);
}

/** UTC instant at which a Lusaka day starts. */
export function lusakaDayStart(date: DateString): Date {
  if (!isDateString(date)) throw new RangeError(`Invalid date: ${date}`);
  return new Date(Date.parse(`${date}T00:00:00Z`) - OFFSET_MS);
}

/** Half-open UTC range [start, end) covering the given Lusaka dates (inclusive). */
export function lusakaRange(from: DateString, to: DateString = from): { start: Date; end: Date } {
  const start = lusakaDayStart(from);
  const end = new Date(lusakaDayStart(to).getTime() + DAY_MS);
  if (end <= start) throw new RangeError("End date is before start date");
  return { start, end };
}

/** First and last Lusaka date of the month containing `date`. */
export function monthOf(date: DateString): { from: DateString; to: DateString } {
  if (!isDateString(date)) throw new RangeError(`Invalid date: ${date}`);
  const [y, m] = date.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}

/** Adds whole days to a date string. */
export function addDays(date: DateString, days: number): DateString {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Converts a "YYYY-MM-DD" business date to the Date Prisma expects for @db.Date columns. */
export function dateStringToDbDate(date: DateString): Date {
  if (!isDateString(date)) throw new RangeError(`Invalid date: ${date}`);
  return new Date(`${date}T00:00:00Z`);
}

/** Reads a @db.Date column back as "YYYY-MM-DD". */
export function dbDateToDateString(value: Date): DateString {
  return value.toISOString().slice(0, 10);
}

/** Financial year containing `date`, given the month (1-12) the year starts in. */
export function financialYearOf(date: DateString, startMonth: number): { from: DateString; to: DateString } {
  if (startMonth < 1 || startMonth > 12) throw new RangeError("Start month must be 1-12");
  const [y, m] = date.split("-").map(Number) as [number, number];
  const startYear = m >= startMonth ? y : y - 1;
  const from = `${startYear}-${String(startMonth).padStart(2, "0")}-01`;
  const nextStart = startMonth === 1 ? `${startYear + 1}-01-01` : `${startYear + 1}-${String(startMonth).padStart(2, "0")}-01`;
  return { from, to: addDays(nextStart, -1) };
}

const displayDate = new Intl.DateTimeFormat("en-ZM", { timeZone: LUSAKA_TZ, day: "2-digit", month: "short", year: "numeric" });
const displayDateTime = new Intl.DateTimeFormat("en-ZM", {
  timeZone: LUSAKA_TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: Date | DateString): string {
  return displayDate.format(typeof value === "string" ? new Date(`${value}T12:00:00Z`) : value);
}

export function formatDateTime(value: Date): string {
  return displayDateTime.format(value);
}
