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
    .max(20, "Phone is too long")
    .regex(/^[0-9+ -]*$/, "Phone can only have digits"),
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

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}
