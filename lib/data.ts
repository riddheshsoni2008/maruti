import "server-only";
import { ObjectId } from "mongodb";
import { cacheLife, cacheTag } from "next/cache";
import {
  collections,
  type Dir,
  type GhatKind,
  type OrderDoc,
  type OrderStatus,
  type PartyType,
} from "./db";
import { requireSession } from "./session";
import { todayIST } from "./format";
import {
  DEFAULT_SETTINGS,
  ghatLevelOf,
  ghatLimitOf,
  goldValuePaise,
  karigarSalaryTotals,
  orderMath,
  polishMath,
  salaryPayable,
  type GhatLevel,
  type OrderMath,
  type PolishGhatMode,
  type PolishMath,
  type Settings,
} from "./calc";

// Every exported function checks the session first, then reads.
// Balances are always "out minus in": positive = they owe me (lena),
// negative = I owe them (dena).

export type PartyRow = {
  id: string;
  type: PartyType;
  name: string;
  phone: string;
  goldMg: number;
  goldWeightMg: number;
  goldWeightOutMg: number;
  goldWeightInMg: number;
  moneyPaise: number;
};

export type GoldRow = {
  id: string;
  dir: Dir;
  weightMg: number;
  touchBp: number;
  fineMg: number;
  date: string;
  note: string;
};

export type MoneyRow = {
  id: string;
  dir: Dir;
  amountPaise: number;
  date: string;
  note: string;
};

export type ExpenseRow = {
  id: string;
  date: string;
  title: string;
  amountPaise: number;
};

export const LIST_LIMIT = 500;

const signed = (field: string) => ({
  $sum: {
    $cond: [{ $eq: ["$dir", "out"] }, field, { $multiply: [field, -1] }],
  },
});

type Balance = { _id: ObjectId; bal: number };
type GoldBalance = {
  _id: ObjectId;
  fine: number;
  weight: number;
  weightOut: number;
  weightIn: number;
};

async function balancesByParty() {
  const { gold, money } = await collections();
  const [g, m] = await Promise.all([
    gold
      .aggregate<GoldBalance>([
        { $match: { partyId: { $ne: null } } },
        {
          $group: {
            _id: "$partyId",
            fine: signed("$fineMg"),
            weight: signed("$weightMg"),
            weightOut: {
              $sum: { $cond: [{ $eq: ["$dir", "out"] }, "$weightMg", 0] },
            },
            weightIn: {
              $sum: { $cond: [{ $eq: ["$dir", "in"] }, "$weightMg", 0] },
            },
          },
        },
      ])
      .toArray(),
    money
      .aggregate<Balance>([
        { $group: { _id: "$partyId", bal: signed("$amountPaise") } },
      ])
      .toArray(),
  ]);
  return {
    gold: new Map(g.map((r) => [String(r._id), r])),
    money: new Map(m.map((r) => [String(r._id), r.bal])),
  };
}

async function allParties(type?: PartyType): Promise<PartyRow[]> {
  const { parties } = await collections();
  const [docs, bal] = await Promise.all([
    parties
      .find(type ? { type } : {})
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    balancesByParty(),
  ]);
  return docs.map((p) => {
    const id = String(p._id);
    const gb = bal.gold.get(id);
    return {
      id,
      type: p.type,
      name: p.name,
      phone: p.phone,
      goldMg: gb?.fine ?? 0,
      goldWeightMg: gb?.weight ?? 0,
      goldWeightOutMg: gb?.weightOut ?? 0,
      goldWeightInMg: gb?.weightIn ?? 0,
      moneyPaise: bal.money.get(id) ?? 0,
    };
  });
}

export async function listParties(type: PartyType): Promise<PartyRow[]> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  return allParties(type);
}

export async function getParty(id: string, type: PartyType) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const { parties, gold, money } = await collections();

  // one trip to the database: the name and all its entries are read together
  const [party, goldDocs, moneyDocs, goldBal, moneyBal] = await Promise.all([
    parties.findOne({ _id, type }),
    gold
      .find({ partyId: _id })
      .sort({ date: -1, createdAt: -1 })
      .limit(LIST_LIMIT)
      .toArray(),
    type !== "karigar"
      ? money
          .find({ partyId: _id })
          .sort({ date: -1, createdAt: -1 })
          .limit(LIST_LIMIT)
          .toArray()
      : [],
    gold
      .aggregate<{ _id: Dir; fine: number; weight: number }>([
        { $match: { partyId: _id } },
        {
          $group: {
            _id: "$dir",
            fine: { $sum: "$fineMg" },
            weight: { $sum: "$weightMg" },
          },
        },
      ])
      .toArray(),
    money
      .aggregate<{ _id: Dir; amount: number }>([
        { $match: { partyId: _id } },
        { $group: { _id: "$dir", amount: { $sum: "$amountPaise" } } },
      ])
      .toArray(),
  ]);
  if (!party) return null;

  const goldOut = goldBal.find((r) => r._id === "out")?.fine ?? 0;
  const goldIn = goldBal.find((r) => r._id === "in")?.fine ?? 0;
  const goldWeightOut = goldBal.find((r) => r._id === "out")?.weight ?? 0;
  const goldWeightIn = goldBal.find((r) => r._id === "in")?.weight ?? 0;
  const moneyOut = moneyBal.find((r) => r._id === "out")?.amount ?? 0;
  const moneyIn = moneyBal.find((r) => r._id === "in")?.amount ?? 0;

  return {
    id,
    name: party.name,
    phone: party.phone,
    goldOut,
    goldIn,
    goldWeightOut,
    goldWeightIn,
    moneyOut,
    moneyIn,
    gold: goldDocs.map<GoldRow>((d) => ({
      id: String(d._id),
      dir: d.dir,
      weightMg: d.weightMg,
      touchBp: d.touchBp,
      fineMg: d.fineMg,
      date: d.date,
      note: d.note,
    })),
    money: moneyDocs.map<MoneyRow>((d) => ({
      id: String(d._id),
      dir: d.dir,
      amountPaise: d.amountPaise,
      date: d.date,
      note: d.note,
    })),
    today: todayIST(),
  };
}

/** Gold physically with me = everything that came in minus everything that went out. */
async function stockTotals() {
  const { gold } = await collections();
  const rows = await gold
    .aggregate<{ _id: Dir; fine: number; weight: number }>([
      {
        $group: {
          _id: "$dir",
          fine: { $sum: "$fineMg" },
          weight: { $sum: "$weightMg" },
        },
      },
    ])
    .toArray();
  const inn = rows.find((r) => r._id === "in");
  const out = rows.find((r) => r._id === "out");
  return {
    fineMg: (inn?.fine ?? 0) - (out?.fine ?? 0),
    weightMg: (inn?.weight ?? 0) - (out?.weight ?? 0),
  };
}

export async function getStock() {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const { gold } = await collections();
  const [totals, docs] = await Promise.all([
    stockTotals(),
    gold
      .find({ kind: "stock" })
      .sort({ date: -1, createdAt: -1 })
      .limit(LIST_LIMIT)
      .toArray(),
  ]);
  return {
    ...totals,
    today: todayIST(),
    entries: docs.map<GoldRow>((d) => ({
      id: String(d._id),
      dir: d.dir,
      weightMg: d.weightMg,
      touchBp: d.touchBp,
      fineMg: d.fineMg,
      date: d.date,
      note: d.note,
    })),
  };
}

async function expenseTotal(from: string, to: string): Promise<number> {
  const { expenses } = await collections();
  const [row] = await expenses
    .aggregate<{ total: number }>([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: null, total: { $sum: "$amountPaise" } } },
    ])
    .toArray();
  return row?.total ?? 0;
}

export async function getDashboard() {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const today = todayIST();
  const ym = today.slice(0, 7);
  const settings = await readSettings();
  const [stock, parties, todayExpense, monthExpense, profit, openOrders] =
    await Promise.all([
      stockTotals(),
      allParties(),
      expenseTotal(today, today),
      expenseTotal(`${ym}-01`, `${ym}-31`),
      monthSummary(ym, settings),
      orderRows({ status: { $in: ["open", "working"] } }, settings),
    ]);

  const sum = (
    rows: PartyRow[],
    key: "goldMg" | "goldWeightMg" | "moneyPaise",
    sign: 1 | -1,
  ) => rows.reduce((t, r) => t + Math.max(0, r[key] * sign), 0);

  const karigars = parties.filter((p) => p.type === "karigar");
  const clients = parties.filter((p) => p.type === "client");
  const suppliers = parties.filter((p) => p.type === "supplier");

  return {
    stock,
    karigarGoldLena: sum(karigars, "goldWeightMg", 1),
    karigarGoldDena: sum(karigars, "goldWeightMg", -1),
    clientGoldLena: sum(clients, "goldMg", 1),
    clientGoldDena: sum(clients, "goldMg", -1),
    moneyLena: sum(clients, "moneyPaise", 1),
    moneyDena: sum(clients, "moneyPaise", -1),
    supplierGoldLena: sum(suppliers, "goldMg", 1),
    supplierGoldDena: sum(suppliers, "goldMg", -1),
    supplierMoneyLena: sum(suppliers, "moneyPaise", 1),
    supplierMoneyDena: sum(suppliers, "moneyPaise", -1),
    todayExpense,
    monthExpense,
    month: ym,
    dues: parties.filter(
      (p) =>
        (p.type === "karigar" ? p.goldWeightMg !== 0 : p.goldMg !== 0) ||
        p.moneyPaise !== 0,
    ),
    settings,
    profit,
    openOrders: openOrders.length,
    /** open orders whose ghat is near or over the limit, worst first */
    warnings: openOrders
      .filter((o) => o.math.level !== "ok")
      .sort((a, b) => Number(b.math.level === "red") - Number(a.math.level === "red")),
  };
}

/** `ym` is the month to show ("2026-12"); anything else means this month. */
export async function getExpenses(ym: string | undefined) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const today = todayIST();
  const thisMonth = today.slice(0, 7);
  const month = ym && /^\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? ym : thisMonth;
  const { expenses } = await collections();
  const docs = await expenses
    .find({ date: { $gte: `${month}-01`, $lte: `${month}-31` } })
    .sort({ date: -1, createdAt: -1 })
    .toArray();
  const rows = docs.map<ExpenseRow>((d) => ({
    id: String(d._id),
    date: d.date,
    title: d.title,
    amountPaise: d.amountPaise,
  }));
  return {
    rows,
    total: rows.reduce((t, r) => t + r.amountPaise, 0),
    today,
    thisMonth,
    month,
  };
}

/* ---------- Settings ---------- */

async function readSettings(): Promise<Settings> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "app" });
  return {
    goldRate10Paise: doc?.goldRate10Paise ?? DEFAULT_SETTINGS.goldRate10Paise,
    wastageBp: doc?.wastageBp ?? DEFAULT_SETTINGS.wastageBp,
    ghatLimitMg: doc?.ghatLimitMg ?? DEFAULT_SETTINGS.ghatLimitMg,
    ghatPenalty: false,
  };
}

export async function getSettings(): Promise<Settings> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  return readSettings();
}

/* ---------- Orders and ghat ---------- */

export type OrderRow = {
  id: string;
  no: number;
  clientId: string;
  clientName: string;
  karigarId: string;
  karigarName: string;
  item: string;
  weightMg: number;
  touchBp: number;
  wastageBp: number;
  status: OrderStatus;
  date: string;
  dueDate: string | null;
  deliveredAt: string | null;
  /** true once the delivery was written to the client's gold account */
  inLedger: boolean;
  note: string;
  math: OrderMath;
};

export type GhatRow = {
  id: string;
  kind: GhatKind;
  stage: string;
  mg: number;
  date: string;
  note: string;
};

export type PolishRow = {
  id: string;
  orderId: string | null;
  orderLabel: string | null;
  item: string;
  polisher: string;
  sentWeightMg: number;
  targetWeightMg: number;
  touchBp: number;
  ghatMode: PolishGhatMode;
  ghatValueMg: number;
  returnedWeightMg: number | null;
  chargePaise: number;
  date: string;
  note: string;
  math: PolishMath;
};

export type KarigarActiveStats = {
  activeOrders: number;
  activeWeightMg: number;
  allowedGhatMg: number;
  usedGhatMg: number;
  processGhatMg: number;
  excessMg: number;
  level: GhatLevel;
  deliveredCount: number;
};

export type Option = { id: string; name: string };

function validMonth(ym: string | undefined, fallback: string): string {
  return ym && /^\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? ym : fallback;
}

/** Orders matching `filter`, newest number first, with names and all maths. */
async function orderRows(
  filter: Record<string, unknown>,
  settings: Settings,
): Promise<OrderRow[]> {
  const { orders, ghat, parties } = await collections();
  const docs: OrderDoc[] = await orders
    .find(filter)
    .sort({ no: -1 })
    .limit(LIST_LIMIT)
    .toArray();
  if (docs.length === 0) return [];

  const partyIds = [
    ...new Map(
      docs.flatMap((d) => [d.clientId, d.karigarId]).map((id) => [String(id), id]),
    ).values(),
  ];
  const [ghatSums, names] = await Promise.all([
    ghat
      .aggregate<{ _id: { orderId: ObjectId; kind: GhatKind }; mg: number }>([
        { $match: { orderId: { $in: docs.map((d) => d._id) } } },
        {
          $group: {
            _id: {
              orderId: "$orderId",
              kind: { $ifNull: ["$kind", "karigar"] },
            },
            mg: { $sum: "$mg" },
          },
        },
      ])
      .toArray(),
    parties
      .find({ _id: { $in: partyIds } }, { projection: { name: 1 } })
      .toArray(),
  ]);
  const ghatOf = new Map<string, number>();
  const processGhatOf = new Map<string, number>();
  for (const r of ghatSums) {
    const key = String(r._id.orderId);
    if (r._id.kind === "process") {
      processGhatOf.set(key, (processGhatOf.get(key) ?? 0) + r.mg);
    } else {
      ghatOf.set(key, (ghatOf.get(key) ?? 0) + r.mg);
    }
  }
  const nameOf = new Map(names.map((p) => [String(p._id), p.name]));

  return docs.map((d) => {
    const id = String(d._id);
    return {
      id,
      no: d.no,
      clientId: String(d.clientId),
      clientName: nameOf.get(String(d.clientId)) ?? "(deleted)",
      karigarId: String(d.karigarId),
      karigarName: nameOf.get(String(d.karigarId)) ?? "(deleted)",
      item: d.item,
      weightMg: d.weightMg,
      touchBp: d.touchBp,
      wastageBp: d.wastageBp,
      status: d.status,
      date: d.date,
      dueDate: d.dueDate ?? null,
      deliveredAt: d.deliveredAt,
      inLedger: d.ledgerGoldId !== null,
      note: d.note,
      math: orderMath(
        d,
        ghatOf.get(id) ?? 0,
        settings.ghatLimitMg,
        processGhatOf.get(id) ?? 0,
      ),
    };
  });
}

/** Clients and karigar for the new-order form, plus the defaults. */
export async function getOrderOptions() {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const { parties } = await collections();
  const [docs, settings] = await Promise.all([
    parties
      .find({ type: { $in: ["client", "karigar"] } }, { projection: { name: 1, type: 1 } })
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    readSettings(),
  ]);
  const pick = (type: PartyType): Option[] =>
    docs.filter((p) => p.type === type).map((p) => ({ id: String(p._id), name: p.name }));
  return {
    clients: pick("client"),
    karigars: pick("karigar"),
    settings,
    today: todayIST(),
  };
}

export type OrderShow = "open" | "done" | "all";

export async function listOrders(show: OrderShow) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const settings = await readSettings();
  const filter =
    show === "open"
      ? { status: { $in: ["open", "working"] } }
      : show === "done"
        ? { status: { $in: ["delivered", "closed"] } }
        : {};
  return { rows: await orderRows(filter, settings), settings };
}

export async function getOrder(id: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const settings = await readSettings();
  const { ghat, polish } = await collections();
  const [rows, ghatDocs, polishDocs] = await Promise.all([
    orderRows({ _id }, settings),
    ghat.find({ orderId: _id }).sort({ date: -1, createdAt: -1 }).toArray(),
    polish.find({ orderId: _id }).sort({ date: -1, createdAt: -1 }).toArray(),
  ]);
  const order = rows[0];
  if (!order) return null;
  const allGhat = ghatDocs.map<GhatRow>((g) => ({
    id: String(g._id),
    kind: g.kind === "process" ? "process" : "karigar",
    stage: g.stage ?? "",
    mg: g.mg,
    date: g.date,
    note: g.note,
  }));
  return {
    order,
    settings,
    today: todayIST(),
    ghat: allGhat.filter((g) => g.kind === "karigar"),
    processGhat: allGhat.filter((g) => g.kind === "process"),
    polish: polishDocs.map<PolishRow>((p) => ({
      id: String(p._id),
      orderId: String(_id),
      orderLabel: `#${order.no} ${order.item}`,
      item: p.item,
      polisher: p.polisher,
      sentWeightMg: p.sentWeightMg,
      targetWeightMg: p.targetWeightMg,
      touchBp: p.touchBp,
      ghatMode: p.ghatMode,
      ghatValueMg: p.ghatValueMg,
      returnedWeightMg: p.returnedWeightMg,
      chargePaise: p.chargePaise,
      date: p.date,
      note: p.note,
      math: polishMath(p, settings.goldRate10Paise),
    })),
  };
}

/* ---------- Karigar active work & ghat (excludes delivered/closed) ---------- */

export async function getKarigarListWithWork() {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const thisMonth = todayIST().slice(0, 7);
  const settings = await readSettings();
  const [karigars, activeOrders, deliveredCounts, salaryOf] = await Promise.all([
    allParties("karigar"),
    orderRows({ status: { $in: ["open", "working"] } }, settings),
    (await collections()).orders
      .aggregate<{ _id: ObjectId; count: number }>([
        { $match: { status: { $in: ["delivered", "closed"] } } },
        { $group: { _id: "$karigarId", count: { $sum: 1 } } },
      ])
      .toArray(),
    readKarigarSalaries(thisMonth),
  ]);
  const deliveredMap = new Map(deliveredCounts.map((r) => [String(r._id), r.count]));
  const rows = karigars.map((k) => {
    const mine = activeOrders.filter((o) => o.karigarId === k.id);
    const activeWeightMg = mine.reduce((t, o) => t + o.weightMg, 0);
    const allowedGhatMg = ghatLimitOf(activeWeightMg, settings.ghatLimitMg);
    const usedGhatMg = mine.reduce((t, o) => t + o.math.ghatMg, 0);
    const processGhatMg = mine.reduce((t, o) => t + o.math.processGhatMg, 0);
    const active: KarigarActiveStats = {
      activeOrders: mine.length,
      activeWeightMg,
      allowedGhatMg,
      usedGhatMg,
      processGhatMg,
      excessMg: Math.max(0, usedGhatMg - allowedGhatMg),
      level: ghatLevelOf(usedGhatMg, allowedGhatMg),
      deliveredCount: deliveredMap.get(k.id) ?? 0,
    };
    return { ...k, active, salary: salaryOf(k.id) };
  });
  return { rows, settings, month: thisMonth };
}

export async function getKarigarSalary(karigarId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  if (!ObjectId.isValid(karigarId)) return null;
  const _id = new ObjectId(karigarId);
  const today = todayIST();
  const month = today.slice(0, 7);
  const { upad } = await collections();
  const [salaryOf, upadDocs] = await Promise.all([
    readKarigarSalaries(month, _id),
    upad
      .find({ karigarId: _id })
      .sort({ date: -1, createdAt: -1 })
      .limit(LIST_LIMIT)
      .toArray(),
  ]);
  return {
    month,
    today,
    ...salaryOf(karigarId),
    upad: upadDocs.map<UpadRow>((u) => ({
      id: String(u._id),
      karigarId: String(u.karigarId),
      amountPaise: u.amountPaise,
      date: u.date,
      note: u.note,
    })),
  };
}

export async function getKarigarActiveWork(karigarId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  if (!ObjectId.isValid(karigarId)) return null;
  const _id = new ObjectId(karigarId);
  const settings = await readSettings();
  const { orders } = await collections();
  const [activeOrders, deliveredCount] = await Promise.all([
    orderRows({ karigarId: _id, status: { $in: ["open", "working"] } }, settings),
    orders.countDocuments({
      karigarId: _id,
      status: { $in: ["delivered", "closed"] },
    }),
  ]);
  const activeWeightMg = activeOrders.reduce((t, o) => t + o.weightMg, 0);
  const allowedGhatMg = ghatLimitOf(activeWeightMg, settings.ghatLimitMg);
  const usedGhatMg = activeOrders.reduce((t, o) => t + o.math.ghatMg, 0);
  const processGhatMg = activeOrders.reduce((t, o) => t + o.math.processGhatMg, 0);
  return {
    settings,
    orders: activeOrders,
    stats: {
      activeOrders: activeOrders.length,
      activeWeightMg,
      allowedGhatMg,
      usedGhatMg,
      processGhatMg,
      excessMg: Math.max(0, usedGhatMg - allowedGhatMg),
      level: ghatLevelOf(usedGhatMg, allowedGhatMg),
      deliveredCount,
    } satisfies KarigarActiveStats,
  };
}

/* ---------- Polish (palish) section ---------- */

export type PolishOrderOption = {
  id: string;
  no: number;
  item: string;
  weightMg: number;
  touchBp: number;
  wastageBp: number;
  karigarName: string;
};

export async function getPolishPage(ym: string | undefined) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const today = todayIST();
  const thisMonth = today.slice(0, 7);
  const month = validMonth(ym, thisMonth);
  const settings = await readSettings();
  const { polish, orders, parties } = await collections();

  const [docs, orderDocs] = await Promise.all([
    polish
      .find({ date: { $gte: `${month}-01`, $lte: `${month}-31` } })
      .sort({ date: -1, createdAt: -1 })
      .limit(LIST_LIMIT)
      .toArray(),
    orders
      .find({})
      .sort({ no: -1 })
      .limit(100)
      .toArray(),
  ]);

  const karigarIds = [
    ...new Map(orderDocs.map((o) => [String(o.karigarId), o.karigarId])).values(),
  ];
  const referencedOrderIds = [
    ...new Map(
      docs
        .filter((p): p is typeof p & { orderId: ObjectId } => p.orderId !== null)
        .map((p) => [String(p.orderId), p.orderId]),
    ).values(),
  ];
  const [karigars, extraOrders] = await Promise.all([
    karigarIds.length > 0
      ? parties.find({ _id: { $in: karigarIds } }, { projection: { name: 1 } }).toArray()
      : [],
    referencedOrderIds.length > 0
      ? orders.find({ _id: { $in: referencedOrderIds } }, { projection: { no: 1, item: 1 } }).toArray()
      : [],
  ]);

  const karigarName = new Map(karigars.map((k) => [String(k._id), k.name]));
  const orderLabelMap = new Map(
    [...orderDocs, ...extraOrders].map((o) => [String(o._id), `#${o.no} ${o.item}`]),
  );

  const rows: PolishRow[] = docs.map((p) => ({
    id: String(p._id),
    orderId: p.orderId ? String(p.orderId) : null,
    orderLabel: p.orderId ? (orderLabelMap.get(String(p.orderId)) ?? "(deleted)") : null,
    item: p.item,
    polisher: p.polisher,
    sentWeightMg: p.sentWeightMg,
    targetWeightMg: p.targetWeightMg,
    touchBp: p.touchBp,
    ghatMode: p.ghatMode,
    ghatValueMg: p.ghatValueMg,
    returnedWeightMg: p.returnedWeightMg,
    chargePaise: p.chargePaise,
    date: p.date,
    note: p.note,
    math: polishMath(p, settings.goldRate10Paise),
  }));

  const totals = rows.reduce(
    (acc, r) => ({
      sentWeightMg: acc.sentWeightMg + r.sentWeightMg,
      targetWeightMg: acc.targetWeightMg + r.targetWeightMg,
      excessMg: acc.excessMg + r.math.excessMg,
      ghatMg: acc.ghatMg + r.math.ghatMg,
      ghatFineMg: acc.ghatFineMg + r.math.ghatFineMg,
      expectedReturnMg: acc.expectedReturnMg + r.math.expectedReturnMg,
      effectiveReturnMg: acc.effectiveReturnMg + r.math.effectiveReturnMg,
      effectiveReturnFineMg: acc.effectiveReturnFineMg + r.math.effectiveReturnFineMg,
      recoveryPaise: acc.recoveryPaise + r.math.recoveryPaise,
      ghatLossPaise: acc.ghatLossPaise + r.math.ghatLossPaise,
      chargePaise: acc.chargePaise + r.chargePaise,
      netPaise: acc.netPaise + r.math.netPaise,
      pendingCount: acc.pendingCount + (r.math.settled ? 0 : 1),
    }),
    {
      sentWeightMg: 0,
      targetWeightMg: 0,
      excessMg: 0,
      ghatMg: 0,
      ghatFineMg: 0,
      expectedReturnMg: 0,
      effectiveReturnMg: 0,
      effectiveReturnFineMg: 0,
      recoveryPaise: 0,
      ghatLossPaise: 0,
      chargePaise: 0,
      netPaise: 0,
      pendingCount: 0,
    },
  );

  const orderOptions: PolishOrderOption[] = orderDocs.map((o) => ({
    id: String(o._id),
    no: o.no,
    item: o.item,
    weightMg: o.weightMg,
    touchBp: o.touchBp,
    wastageBp: o.wastageBp,
    karigarName: karigarName.get(String(o.karigarId)) ?? "",
  }));

  return {
    rows,
    totals,
    orderOptions,
    settings,
    month,
    thisMonth,
    today,
  };
}

/* ---------- Month profit, salary and reports ---------- */

export type KarigarSalaryBalance = {
  /** salary in force this month */
  basePaise: number;
  prevEarnedPaise: number;
  prevUpadPaise: number;
  /** prevEarnedPaise - prevUpadPaise (negative = advance upad carried forward) */
  prevBalancePaise: number;
  upadPaise: number;
  totalEarnedPaise: number;
  totalUpadPaise: number;
  payablePaise: number;
};

export type KarigarMonth = KarigarSalaryBalance & {
  id: string;
  name: string;
  penaltyPaise: number;
  orders: number;
  weightMg: number;
  ghatMg: number;
  limitMg: number;
  excessMg: number;
};

export type UpadRow = {
  id: string;
  karigarId: string;
  amountPaise: number;
  date: string;
  note: string;
};

/**
 * Computes monthly salary, carry-forward balance (from earlier months' salary vs upad),
 * and this month's upad for one or all karigars as of month `ym`.
 */
async function readKarigarSalaries(
  ym: string,
  karigarId?: ObjectId,
): Promise<(id: string) => KarigarSalaryBalance> {
  const from = `${ym}-01`;
  const to = `${ym}-31`;
  const { salary, upad } = await collections();
  const [salaryDocs, upadSums] = await Promise.all([
    salary
      .find({ fromMonth: { $lte: ym }, ...(karigarId ? { karigarId } : {}) })
      .sort({ fromMonth: 1, createdAt: 1 })
      .toArray(),
    upad
      .aggregate<{ _id: { karigarId: ObjectId; before: boolean }; total: number }>([
        { $match: { date: { $lte: to }, ...(karigarId ? { karigarId } : {}) } },
        {
          $group: {
            _id: { karigarId: "$karigarId", before: { $lt: ["$date", from] } },
            total: { $sum: "$amountPaise" },
          },
        },
      ])
      .toArray(),
  ]);

  const salaryHistory = new Map<string, { fromMonth: string; amountPaise: number }[]>();
  for (const s of salaryDocs) {
    const key = String(s.karigarId);
    const list = salaryHistory.get(key) ?? [];
    list.push({ fromMonth: s.fromMonth, amountPaise: s.amountPaise });
    salaryHistory.set(key, list);
  }

  const prevUpadOf = new Map<string, number>();
  const upadOf = new Map<string, number>();
  for (const u of upadSums) {
    const key = String(u._id.karigarId);
    if (u._id.before) prevUpadOf.set(key, u.total);
    else upadOf.set(key, u.total);
  }

  return (id: string): KarigarSalaryBalance => {
    const { basePaise, prevEarnedPaise } = karigarSalaryTotals(
      salaryHistory.get(id) ?? [],
      ym,
    );
    const prevUpadPaise = prevUpadOf.get(id) ?? 0;
    const upadPaise = upadOf.get(id) ?? 0;
    const prevBalancePaise = prevEarnedPaise - prevUpadPaise;
    return {
      basePaise,
      prevEarnedPaise,
      prevUpadPaise,
      prevBalancePaise,
      upadPaise,
      totalEarnedPaise: prevEarnedPaise + basePaise,
      totalUpadPaise: prevUpadPaise + upadPaise,
      payablePaise: salaryPayable(basePaise, upadPaise, prevBalancePaise),
    };
  };
}

/**
 * Everything about one month. An order counts in the month it was delivered;
 * until it is delivered it counts in the month of its order date.
 */
async function monthSummary(ym: string, settings: Settings) {
  const from = `${ym}-01`;
  const to = `${ym}-31`;
  const { parties } = await collections();
  const [orders, expensePaise, karigarDocs, salaryOf] = await Promise.all([
    orderRows(
      {
        $or: [
          { deliveredAt: { $gte: from, $lte: to } },
          { deliveredAt: null, date: { $gte: from, $lte: to } },
        ],
      },
      settings,
    ),
    expenseTotal(from, to),
    parties
      .find({ type: "karigar" })
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    readKarigarSalaries(ym),
  ]);

  const gold = { grossMg: 0, ghatMg: 0, netMg: 0 };
  for (const o of orders) {
    gold.grossMg += o.math.wastageMg;
    gold.ghatMg += o.math.ghatMg;
    gold.netMg += o.math.netMg;
  }

  const karigars = karigarDocs.map<KarigarMonth>((k) => {
    const id = String(k._id);
    const mine = orders.filter((o) => o.karigarId === id);
    const excessMg = mine.reduce((t, o) => t + o.math.excessMg, 0);
    return {
      id,
      name: k.name,
      ...salaryOf(id),
      penaltyPaise: 0,
      orders: mine.length,
      weightMg: mine.reduce((t, o) => t + o.weightMg, 0),
      ghatMg: mine.reduce((t, o) => t + o.math.ghatMg, 0),
      limitMg: mine.reduce((t, o) => t + o.math.limitMg, 0),
      excessMg,
    };
  });

  const salaryPaise = karigars.reduce((t, k) => t + k.basePaise, 0);
  const penaltyPaise = 0;
  const goldPaise = goldValuePaise(gold.netMg, settings.goldRate10Paise);
  // the advances are part of the salary, so they are not counted again
  const costPaise = expensePaise + salaryPaise;

  return {
    month: ym,
    orders,
    gold,
    goldPaise,
    expensePaise,
    salaryPaise,
    penaltyPaise,
    costPaise,
    netPaise: goldPaise - costPaise,
    karigars,
  };
}

export type MonthSummary = Awaited<ReturnType<typeof monthSummary>>;

export async function getReports(ym: string | undefined) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const thisMonth = todayIST().slice(0, 7);
  const month = validMonth(ym, thisMonth);
  const settings = await readSettings();
  const [summary, clients] = await Promise.all([
    monthSummary(month, settings),
    allParties("client"),
  ]);
  return { summary, clients, settings, month, thisMonth };
}

export async function getSalary(ym: string | undefined) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag("ledger");
  await requireSession();
  const today = todayIST();
  const thisMonth = today.slice(0, 7);
  const month = validMonth(ym, thisMonth);
  const settings = await readSettings();
  const { upad } = await collections();
  const [summary, upadDocs] = await Promise.all([
    monthSummary(month, settings),
    upad
      .find({ date: { $gte: `${month}-01`, $lte: `${month}-31` } })
      .sort({ date: -1, createdAt: -1 })
      .toArray(),
  ]);
  return {
    karigars: summary.karigars,
    upad: upadDocs.map<UpadRow>((u) => ({
      id: String(u._id),
      karigarId: String(u.karigarId),
      amountPaise: u.amountPaise,
      date: u.date,
      note: u.note,
    })),
    settings,
    month,
    thisMonth,
    today,
  };
}
