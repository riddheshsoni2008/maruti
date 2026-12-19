import "server-only";
import { ObjectId } from "mongodb";
import { collections, type Dir, type PartyType } from "./db";
import { requireSession } from "./session";
import { todayIST } from "./format";

// Every exported function checks the session first, then reads.
// Balances are always "out minus in": positive = they owe me (lena),
// negative = I owe them (dena).

export type PartyRow = {
  id: string;
  type: PartyType;
  name: string;
  phone: string;
  goldMg: number;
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

async function balancesByParty() {
  const { gold, money } = await collections();
  const [g, m] = await Promise.all([
    gold
      .aggregate<Balance>([
        { $match: { partyId: { $ne: null } } },
        { $group: { _id: "$partyId", bal: signed("$fineMg") } },
      ])
      .toArray(),
    money
      .aggregate<Balance>([
        { $group: { _id: "$partyId", bal: signed("$amountPaise") } },
      ])
      .toArray(),
  ]);
  return {
    gold: new Map(g.map((r) => [String(r._id), r.bal])),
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
    return {
      id,
      type: p.type,
      name: p.name,
      phone: p.phone,
      goldMg: bal.gold.get(id) ?? 0,
      moneyPaise: bal.money.get(id) ?? 0,
    };
  });
}

export async function listParties(type: PartyType): Promise<PartyRow[]> {
  await requireSession();
  return allParties(type);
}

export async function getParty(id: string, type: PartyType) {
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
      .aggregate<{ _id: Dir; fine: number }>([
        { $match: { partyId: _id } },
        { $group: { _id: "$dir", fine: { $sum: "$fineMg" } } },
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
  const moneyOut = moneyBal.find((r) => r._id === "out")?.amount ?? 0;
  const moneyIn = moneyBal.find((r) => r._id === "in")?.amount ?? 0;

  return {
    id,
    name: party.name,
    phone: party.phone,
    goldOut,
    goldIn,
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
  await requireSession();
  const today = todayIST();
  const ym = today.slice(0, 7);
  const [stock, parties, todayExpense, monthExpense] = await Promise.all([
    stockTotals(),
    allParties(),
    expenseTotal(today, today),
    expenseTotal(`${ym}-01`, `${ym}-31`),
  ]);

  const sum = (rows: PartyRow[], key: "goldMg" | "moneyPaise", sign: 1 | -1) =>
    rows.reduce((t, r) => t + Math.max(0, r[key] * sign), 0);

  const karigars = parties.filter((p) => p.type === "karigar");
  const clients = parties.filter((p) => p.type === "client");
  const suppliers = parties.filter((p) => p.type === "supplier");

  return {
    stock,
    karigarGoldLena: sum(karigars, "goldMg", 1),
    karigarGoldDena: sum(karigars, "goldMg", -1),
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
    dues: parties.filter((p) => p.goldMg !== 0 || p.moneyPaise !== 0),
  };
}

/** `ym` is the month to show ("2026-12"); anything else means this month. */
export async function getExpenses(ym: string | undefined) {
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
