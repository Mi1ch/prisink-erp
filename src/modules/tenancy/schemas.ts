import { z } from "zod";

export const INDUSTRIES = [
  "Retail shop",
  "Wholesale",
  "Hardware store",
  "Pharmacy",
  "Distributor",
  "Restaurant / Food",
  "Services",
  "Other",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? undefined : v))
    .optional();

/** Zambian phone: +260 / 0 followed by 9 digits (spaces and dashes allowed). */
export const zambianPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+260|0)\d{9}$/.test(v), "Enter a Zambian phone number, e.g. 0977 123456 or +260 977 123456")
  .transform((v) => (v.startsWith("0") ? `+260${v.slice(1)}` : v));

export const tpin = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{10}$/.test(v), "A TPIN has 10 digits")
  .transform((v) => (v === "" ? undefined : v))
  .optional();

export const registerBusinessSchema = z.object({
  /** Generated in the browser so a double-submit can't create two businesses. */
  businessId: z.uuid(),
  name: z.string().trim().min(2, "Enter the business name").max(120),
  tradingName: optionalText(120),
  tpin,
  phone: zambianPhone,
  email: z
    .union([z.literal(""), z.email("Enter a valid email address")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  address: z.string().trim().min(3, "Enter the business address").max(300),
  industry: z.enum(INDUSTRIES),
  taxRegime: z.enum(["VAT", "TURNOVER_TAX", "NONE"]),
  priceEntryMode: z.enum(["TAX_INCLUSIVE", "TAX_EXCLUSIVE"]),
  financialYearStartMonth: z.coerce.number().int().min(1).max(12),
});
export type RegisterBusinessInput = z.input<typeof registerBusinessSchema>;

export const updateBusinessSchema = registerBusinessSchema.omit({ businessId: true, taxRegime: true, financialYearStartMonth: true });

export const roleSchema = z.enum(["OWNER", "MANAGER", "CASHIER", "ACCOUNTANT"]);

export const inviteSchema = z
  .object({
    email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()),
    role: roleSchema,
    allLocations: z.boolean(),
    locationIds: z.array(z.uuid()).default([]),
  })
  .refine((v) => v.allLocations || v.locationIds.length > 0, {
    message: "Choose at least one location",
    path: ["locationIds"],
  });

export const updateMemberSchema = z
  .object({
    membershipId: z.uuid(),
    role: roleSchema,
    allLocations: z.boolean(),
    locationIds: z.array(z.uuid()).default([]),
  })
  .refine((v) => v.allLocations || v.locationIds.length > 0, {
    message: "Choose at least one location",
    path: ["locationIds"],
  });

export const idSchema = z.object({ id: z.uuid() });

export const locationSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a name").max(80),
  address: optionalText(300),
  active: z.boolean().default(true),
});
