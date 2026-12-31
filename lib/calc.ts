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
  /** karigar ghat (checked against the per-100g limit) */
  ghatMg: number;
  /** separate work/process ghat (e.g. sona galana, filing, cutting) */
  processGhatMg: number;
  /** karigar ghat + process ghat */
  totalGhatMg: number;
  limitMg: number;
  level: GhatLevel;
  /** karigar ghat above the limit */
  excessMg: number;
  /** my gold profit = wastage fine - karigar ghat - process ghat */
  netMg: number;
};

export function orderMath(
  o: { weightMg: number; touchBp: number; wastageBp: number },
  ghatMg: number,
  per100Mg: number,
  processGhatMg = 0,
): OrderMath {
  const fineMg = fineOf(o.weightMg, o.touchBp);
  const wastageMg = wastageFineOf(o.weightMg, o.wastageBp);
  const limitMg = ghatLimitOf(o.weightMg, per100Mg);
  const totalGhatMg = ghatMg + processGhatMg;
  return {
    fineMg,
    wastageMg,
    totalMg: fineMg + wastageMg,
    ghatMg,
    processGhatMg,
    totalGhatMg,
    limitMg,
    level: ghatLevelOf(ghatMg, limitMg),
    excessMg: Math.max(0, ghatMg - limitMg),
    netMg: wastageMg - totalGhatMg,
  };
}

/* ---------- Polish (palish) maths ---------- */

export type PolishGhatMode = "per100" | "flat";

/** Default polish ghat rate (mg per 100 g). Typical range: 350–400 mg. */
export const DEFAULT_POLISH_GHAT_MG = 350;

/** Polish wala ghat in mg. "per100" scales on sent weight; "flat" is direct mg. */
export function polishGhatOf(
  sentWeightMg: number,
  mode: PolishGhatMode,
  valueMg: number,
): number {
  if (mode === "flat") return valueMg;
  return Math.round((sentWeightMg * valueMg) / 100_000);
}

export type PolishMath = {
  /** excess gold stripped off during polish = sent - target */
  excessMg: number;
  excessFineMg: number;
  /** polish wala ghat in gross mg */
  ghatMg: number;
  /** polish wala ghat in fine mg */
  ghatFineMg: number;
  /** expected gross gold back from polish wala = excess - ghat */
  expectedReturnMg: number;
  /** expected fine gold back from polish wala */
  expectedReturnFineMg: number;
  /** actual return if entered, else expected return */
  effectiveReturnMg: number;
  effectiveReturnFineMg: number;
  /** actual returned - expected (null if pending) */
  varianceMg: number | null;
  /** gross value of effective return gold in paise */
  recoveryPaise: number;
  /** value of polish ghat loss in paise */
  ghatLossPaise: number;
  /** net profit/recovery value in paise = recovery - polish charge */
  netPaise: number;
  settled: boolean;
};

export function polishMath(
  p: {
    sentWeightMg: number;
    targetWeightMg: number;
    touchBp: number;
    ghatMode: PolishGhatMode;
    ghatValueMg: number;
    returnedWeightMg: number | null;
    chargePaise: number;
  },
  goldRate10Paise: number,
): PolishMath {
  const excessMg = p.sentWeightMg - p.targetWeightMg;
  const ghatMg = polishGhatOf(p.sentWeightMg, p.ghatMode, p.ghatValueMg);
  const expectedReturnMg = excessMg - ghatMg;
  const settled = p.returnedWeightMg !== null;
  const effectiveReturnMg = settled ? p.returnedWeightMg! : expectedReturnMg;

  const excessFineMg = fineOf(excessMg, p.touchBp);
  const ghatFineMg = fineOf(ghatMg, p.touchBp);
  const expectedReturnFineMg = fineOf(expectedReturnMg, p.touchBp);
  const effectiveReturnFineMg = fineOf(effectiveReturnMg, p.touchBp);

  const recoveryPaise = goldValuePaise(effectiveReturnFineMg, goldRate10Paise);
  const ghatLossPaise = goldValuePaise(ghatFineMg, goldRate10Paise);
  const netPaise = recoveryPaise - p.chargePaise;

  return {
    excessMg,
    excessFineMg,
    ghatMg,
    ghatFineMg,
    expectedReturnMg,
    expectedReturnFineMg,
    effectiveReturnMg,
    effectiveReturnFineMg,
    varianceMg: settled ? p.returnedWeightMg! - expectedReturnMg : null,
    recoveryPaise,
    ghatLossPaise,
    netPaise,
    settled,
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

function monthIndex(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
}

/**
 * Given a karigar's salary records (sorted ascending by `fromMonth`),
 * returns the active monthly salary for `ym` and total salary earned across
 * all months strictly before `ym`.
 */
export function karigarSalaryTotals(
  history: { fromMonth: string; amountPaise: number }[],
  ym: string,
): { basePaise: number; prevEarnedPaise: number } {
  const eligible = history.filter((s) => s.fromMonth <= ym);
  if (eligible.length === 0) return { basePaise: 0, prevEarnedPaise: 0 };

  const byMonth = new Map<string, number>();
  for (const s of eligible) byMonth.set(s.fromMonth, s.amountPaise);
  const steps = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  const target = monthIndex(ym);
  let prevEarnedPaise = 0;
  for (let i = 0; i < steps.length; i++) {
    const start = monthIndex(steps[i][0]);
    const end =
      i + 1 < steps.length ? Math.min(monthIndex(steps[i + 1][0]), target) : target;
    prevEarnedPaise += Math.max(0, end - start) * steps[i][1];
  }
  return {
    basePaise: steps[steps.length - 1][1],
    prevEarnedPaise,
  };
}

/** payable = previous carry-forward + salary of that month - upad of that month */
export function salaryPayable(
  basePaise: number,
  upadPaise: number,
  prevBalancePaise = 0,
): number {
  return prevBalancePaise + basePaise - upadPaise;
}
