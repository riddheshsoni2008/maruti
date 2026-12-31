import { z } from "zod";

/**
 * Turns a decimal string like "12.345" into a whole number of the smallest
 * unit (12345) without floating point. Also accepts ".5", "5." and commas
 * ("25,000"). Returns null when it is not a plain positive decimal with at
 * most `decimals` digits after the point.
 */
function toUnits(value: string, decimals: number): number | null {
  const cleaned = value.replace(/,/g, "");
  const m = new RegExp(`^(\\d{0,9})(?:\\.(\\d{0,${decimals}}))?$`).exec(cleaned);
  if (!m || (!m[1] && !m[2])) return null;
  const units = Number((m[1] || "0") + (m[2] ?? "").padEnd(decimals, "0"));
  return Number.isSafeInteger(units) ? units : null;
}

const units = (decimals: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = toUnits(v, decimals);
      if (n === null || n <= 0 || n > max) {
        ctx.addIssue({ code: "custom", message: `Enter a valid ${label}` });
        return z.NEVER;
      }
      return n;
    });

export const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return (
      !Number.isNaN(d.getTime()) &&
      d.toISOString().slice(0, 10) === v &&
      v >= "2000-01-01" &&
      v <= "2100-12-31"
    );
  }, "Enter a valid date");

const note = z.string().trim().max(200, "Note is too long");
const dir = z.enum(["out", "in"], { message: "Choose a type" });

/** weight in mg (max 1,000 kg), touch in 1/100 % (max 100%) */
const weight = units(3, 1_000_000_000, "weight");
const touch = units(2, 10_000, "touch (1 to 100)");
/** amount in paise (max ₹100 crore) */
const amount = units(2, 100_000_000_000, "amount");

export const partySchema = z.object({
  type: z.enum(["karigar", "client", "supplier"]),
  name: z.string().trim().min(1, "Enter a name").max(60, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(/^(\d{10})?$/, "Phone must be exactly 10 digits"),
});

export const goldSchema = z.object({
  kind: z.enum(["karigar", "client", "supplier", "stock"]),
  partyId: objectId.optional(),
  dir,
  weight,
  touch,
  date: isoDate,
  note,
});

export const moneySchema = z.object({
  partyId: objectId,
  dir,
  amount,
  date: isoDate,
  note,
});

export const expenseSchema = z.object({
  title: z.string().trim().min(1, "Enter what it was for").max(100),
  amount,
  date: isoDate,
});

/** like `units` but 0 and an empty box are allowed (both mean 0) */
const unitsOrZero = (decimals: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return 0;
      const n = toUnits(v, decimals);
      if (n === null || n > max) {
        ctx.addIssue({ code: "custom", message: `Enter a valid ${label}` });
        return z.NEVER;
      }
      return n;
    });

/** whole milligrams, 1 to 1,000,000 (1 kg) */
const milligrams = (label: string, min: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = /^\d{1,7}$/.test(v) ? Number(v) : NaN;
      if (!(n >= min) || n > 1_000_000) {
        ctx.addIssue({
          code: "custom",
          message: `Enter ${label} in whole mg (no decimals)`,
        });
        return z.NEVER;
      }
      return n;
    });

export const yearMonth = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month");

export const orderStatus = z.enum(["open", "working", "delivered", "closed"], {
  message: "Choose a status",
});

export const orderSchema = z.object({
  clientId: objectId,
  karigarId: objectId,
  item: z.string().trim().min(1, "Enter the item").max(60, "Item is too long"),
  weight,
  touch,
  /** wastage in 1/100 %, 0 to 50% */
  wastage: unitsOrZero(2, 5_000, "wastage (0 to 50)"),
  date: isoDate,
  note,
});

export const orderStatusSchema = z.object({
  orderId: objectId,
  status: orderStatus,
  deliveredAt: z.string(),
  addToLedger: z.string(),
});

export const ghatSchema = z.object({
  orderId: objectId,
  kind: z.enum(["karigar", "process"]).default("karigar"),
  stage: z.string().trim().max(40, "Stage name is too long").default(""),
  mg: milligrams("ghat", 1),
  date: isoDate,
  note,
});

export const polishSchema = z.object({
  orderId: z
    .string()
    .trim()
    .min(1, "Select an order")
    .regex(/^[a-f0-9]{24}$/, "Select a valid order"),
  item: z.string().trim().min(1, "Enter the item").max(60, "Item is too long"),
  polisher: z.string().trim().max(60, "Name is too long"),
  sentWeight: weight,
  targetWeight: weight,
  touch,
  ghatMode: z.enum(["per100", "flat"]),
  ghatValue: milligrams("polish ghat", 0),
  returnedWeight: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = toUnits(v, 3);
      if (n === null || n < 0 || n > 1_000_000_000) {
        ctx.addIssue({ code: "custom", message: "Enter a valid returned weight" });
        return z.NEVER;
      }
      return n;
    }),
  charge: unitsOrZero(2, 100_000_000_000, "polish charge"),
  date: isoDate,
  note,
});

export const polishReturnSchema = z.object({
  polishId: objectId,
  returnedWeight: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = toUnits(v, 3);
      if (n === null || n < 0 || n > 1_000_000_000) {
        ctx.addIssue({ code: "custom", message: "Enter a valid returned weight" });
        return z.NEVER;
      }
      return n;
    }),
});

export const upadSchema = z.object({
  karigarId: objectId,
  amount,
  date: isoDate,
  note,
});

export const salarySchema = z.object({
  karigarId: objectId,
  amount: unitsOrZero(2, 100_000_000_000, "salary"),
  fromMonth: yearMonth,
});

export const settingsSchema = z.object({
  /** rate for 10 g in paise (max ₹1 crore) */
  goldRate: unitsOrZero(2, 1_000_000_000, "gold rate"),
  wastage: unitsOrZero(2, 5_000, "wastage (0 to 50)"),
  ghatLimit: milligrams("the ghat limit", 0),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}
