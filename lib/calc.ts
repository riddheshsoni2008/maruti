// Shared by server and client. All the order maths lives here, as plain
// functions on whole numbers: gold in milligrams, touch and wastage in
// hundredths of a percent, money in paise.

export type Settings = {
  /** gold rate for 10 grams, in paise */
  goldRate10Paise: number;
  /** default wastage for a new order, 350 = 3.5% */
  wastageBp: number;
  /** ghat allowed per 100 g of order weight, in mg */
  ghatLimitMg: number;
  /** cut ghat above the limit from the karigar's salary */
  ghatPenalty: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  goldRate10Paise: 0,
  wastageBp: 350,
  ghatLimitMg: 800,
  ghatPenalty: false,
};

export type GhatLevel = "ok" | "amber" | "red";

/** "12.345" -> 12345 (decimals = 3). null when it is not a plain number. */
export function parseUnits(value: string, decimals: number): number | null {
  const cleaned = value.trim().replace(/,/g, "");
  const m = new RegExp(`^(\\d{0,9})(?:\\.(\\d{0,${decimals}}))?$`).exec(cleaned);
  if (!m || (!m[1] && !m[2])) return null;
  const units = Number((m[1] || "0") + (m[2] ?? "").padEnd(decimals, "0"));
  return Number.isSafeInteger(units) ? units : null;
}

/** fine = weight x touch / 100 */
export function fineOf(weightMg: number, touchBp: number): number {
  return Math.round((weightMg * touchBp) / 10000);
}

/** wastage fine = weight x wastage% / 100 */
export function wastageFineOf(weightMg: number, wastageBp: number): number {
  return Math.round((weightMg * wastageBp) / 10000);
}

/** ghat limit = (weight / 100 g) x limit per 100 g */
export function ghatLimitOf(weightMg: number, per100Mg: number): number {
  return Math.round((weightMg * per100Mg) / 100000);
}

/** above 80% of the limit = amber, above the limit = red */
export function ghatLevelOf(ghatMg: number, limitMg: number): GhatLevel {
  if (ghatMg > limitMg) return "red";
  if (ghatMg > 0 && ghatMg * 5 > limitMg * 4) return "amber";
  return "ok";
}

export type OrderMath = {
  /** fine of the finished piece */
  fineMg: number;
  /** my extra: weight x wastage% */
  wastageMg: number;
  /** total fine to take from the client = weight x (touch + wastage) / 100 */
  totalMg: number;
  ghatMg: number;
  limitMg: number;
  level: GhatLevel;
  /** ghat above the limit */
  excessMg: number;
  /** my gold profit = wastage fine - ghat */
  netMg: number;
};

export function orderMath(
  o: { weightMg: number; touchBp: number; wastageBp: number },
  ghatMg: number,
  per100Mg: number,
): OrderMath {
  const fineMg = fineOf(o.weightMg, o.touchBp);
  const wastageMg = wastageFineOf(o.weightMg, o.wastageBp);
  const limitMg = ghatLimitOf(o.weightMg, per100Mg);
  return {
    fineMg,
    wastageMg,
    totalMg: fineMg + wastageMg,
    ghatMg,
    limitMg,
    level: ghatLevelOf(ghatMg, limitMg),
    excessMg: Math.max(0, ghatMg - limitMg),
    netMg: wastageMg - ghatMg,
  };
}

/** fine gold (mg) x rate for 10 g (paise) -> paise */
export function goldValuePaise(fineMg: number, rate10Paise: number): number {
  return Math.round((fineMg * rate10Paise) / 10000);
}

/**
 * The month an order counts in: the delivery month once it is delivered,
 * the order date's month until then.
 */
export function orderMonth(o: { date: string; deliveredAt: string | null }): string {
  return (o.deliveredAt || o.date).slice(0, 7);
}

/** payable = salary - advances of that month - ghat penalty */
export function salaryPayable(
  basePaise: number,
  upadPaise: number,
  penaltyPaise: number,
): number {
  return basePaise - upadPaise - penaltyPaise;
}
