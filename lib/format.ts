// Shared by server and client. All amounts are stored as whole numbers:
// gold in milligrams, touch in hundredths of a percent, money in paise.

export function grams(mg: number): string {
  return `${(Math.abs(mg) / 1000).toFixed(3)} g`;
}

export function touch(bp: number): string {
  return `${(bp / 100).toFixed(2)}%`;
}

const inrWhole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const inrPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹25,000 for whole rupees, ₹10,000.50 when there are paise. */
export function rupees(paise: number): string {
  const abs = Math.abs(paise);
  return (abs % 100 === 0 ? inrWhole : inrPaise).format(abs / 100);
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2026-12-16" -> "16 Dec 2026" */
export function niceDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** "2026-12" -> "Dec 2026" */
export function niceMonth(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

export function fineMg(weightMg: number, touchBp: number): number {
  return Math.round((weightMg * touchBp) / 10000);
}

/** Today's date in India, as YYYY-MM-DD. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}

/** like `grams` but keeps the minus sign: "-0.250 g" */
export function gramsSigned(mg: number): string {
  return `${mg < 0 ? "-" : ""}${grams(mg)}`;
}

/** like `rupees` but keeps the minus sign */
export function rupeesSigned(paise: number): string {
  return `${paise < 0 ? "-" : ""}${rupees(paise)}`;
}

/** 350 -> "3.5", 9200 -> "92", 9160 -> "91.6" (no % sign) */
export function plain(bp: number): string {
  return String(bp / 100);
}
