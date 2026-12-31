"use server";

import { ObjectId } from "mongodb";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { DEFAULT_SETTINGS } from "@/lib/calc";
import { collections, PARTY_PATH } from "@/lib/db";
import { fineMg } from "@/lib/format";
import { requireSession } from "@/lib/session";
import {
  expenseSchema,
  firstError,
  ghatSchema,
  goldSchema,
  moneySchema,
  objectId,
  orderSchema,
  orderStatusSchema,
  partySchema,
  polishReturnSchema,
  polishSchema,
  salarySchema,
  settingsSchema,
  isoDate,
  upadSchema,
} from "@/lib/validation";

// Every action: 1) check session, 2) validate input, 3) write, 4) refresh pages.

export type FormState = {
  /** goes up after every submit so the form can re-render its fields */
  n: number;
  error?: string;
  /** values to put back in the form (all of them after an error) */
  values?: Record<string, string>;
};

export type DeleteResult = { error?: string };

function read(formData: FormData, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v.slice(0, 500) : "";
  }
  return out;
}

function fail(
  prev: FormState,
  error: string,
  values: Record<string, string>,
): FormState {
  return { n: prev.n + 1, error, values };
}

function done(prev: FormState, values?: Record<string, string>): FormState {
  // the balances changed, so every page that shows them must reload
  updateTag("ledger");
  revalidatePath("/", "layout");
  return { n: prev.n + 1, values };
}

function parseId(id: unknown): ObjectId | null {
  const parsed = objectId.safeParse(id);
  return parsed.success ? new ObjectId(parsed.data) : null;
}

export async function addParty(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["type", "name", "phone"]);
  const parsed = partySchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);

  const { parties } = await collections();
  await parties.insertOne({
    _id: new ObjectId(),
    ...parsed.data,
    createdAt: new Date(),
  });
  return done(prev);
}

export async function deleteParty(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { parties, gold, money, orders, upad, salary } = await collections();
  const party = await parties.findOne({ _id });
  if (!party) return { error: "Not found" };
  const [g, m, o, u] = await Promise.all([
    gold.countDocuments({ partyId: _id }, { limit: 1 }),
    money.countDocuments({ partyId: _id }, { limit: 1 }),
    orders.countDocuments(
      { $or: [{ clientId: _id }, { karigarId: _id }] },
      { limit: 1 },
    ),
    upad.countDocuments({ karigarId: _id }, { limit: 1 }),
  ]);
  if (g || m) return { error: "Delete all entries of this name first." };
  if (o) return { error: "Delete the orders of this name first." };
  if (u) return { error: "Delete the upad (advance) entries of this name first." };
  await parties.deleteOne({ _id });
  await salary.deleteMany({ karigarId: _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  redirect(PARTY_PATH[party.type]);
}

export async function addGold(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, [
    "kind",
    "partyId",
    "dir",
    "weight",
    "touch",
    "date",
    "note",
  ]);
  const parsed = goldSchema.safeParse({
    ...values,
    partyId: values.partyId || undefined,
  });
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { kind, dir, weight, touch, date, note } = parsed.data;

  const { parties, gold } = await collections();
  let partyId: ObjectId | null = null;
  if (kind !== "stock") {
    partyId = parseId(parsed.data.partyId);
    const party = partyId && (await parties.findOne({ _id: partyId, type: kind }));
    if (!party) return fail(prev, "Name not found", values);
  }

  await gold.insertOne({
    _id: new ObjectId(),
    partyId,
    kind,
    dir,
    weightMg: weight,
    touchBp: touch,
    fineMg: fineMg(weight, touch),
    date,
    note,
    createdAt: new Date(),
  });
  return done(prev, { date, touch: values.touch });
}

export async function deleteGold(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { gold } = await collections();
  await gold.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

export async function addMoney(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["partyId", "dir", "amount", "date", "note"]);
  const parsed = moneySchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { dir, amount, date, note } = parsed.data;

  const { parties, money } = await collections();
  const partyId = new ObjectId(parsed.data.partyId);
  const party = await parties.findOne({
    _id: partyId,
    type: { $in: ["client", "supplier"] },
  });
  if (!party) return fail(prev, "Name not found", values);

  await money.insertOne({
    _id: new ObjectId(),
    partyId,
    dir,
    amountPaise: amount,
    date,
    note,
    createdAt: new Date(),
  });
  return done(prev, { date });
}

export async function deleteMoney(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { money } = await collections();
  await money.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

export async function addExpense(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["title", "amount", "date"]);
  const parsed = expenseSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { title, amount, date } = parsed.data;

  const { expenses } = await collections();
  await expenses.insertOne({
    _id: new ObjectId(),
    title,
    amountPaise: amount,
    date,
    createdAt: new Date(),
  });
  return done(prev, { date });
}

export async function deleteExpense(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { expenses } = await collections();
  await expenses.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

/* ---------- Settings ---------- */

export async function saveSettings(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["goldRate", "wastage", "ghatLimit"]);
  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);

  const { settings } = await collections();
  await settings.updateOne(
    { _id: "app" },
    {
      $set: {
        goldRate10Paise: parsed.data.goldRate,
        wastageBp: parsed.data.wastage,
        ghatLimitMg: parsed.data.ghatLimit,
        ghatPenalty: false,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );
  return done(prev, values);
}

/* ---------- Orders and ghat ---------- */

export async function addOrder(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, [
    "clientId",
    "karigarId",
    "item",
    "weight",
    "touch",
    "date",
    "dueDate",
    "note",
  ]);
  const parsed = orderSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { item, weight, touch, date, dueDate, note } = parsed.data;
  if (dueDate && dueDate < date) {
    return fail(prev, "Delivery date cannot be before the order date", values);
  }

  const { parties, orders, settings } = await collections();
  const clientId = new ObjectId(parsed.data.clientId);
  const karigarId = new ObjectId(parsed.data.karigarId);
  const [client, karigar, last, settingsDoc] = await Promise.all([
    parties.findOne({ _id: clientId, type: "client" }),
    parties.findOne({ _id: karigarId, type: "karigar" }),
    orders.find({}, { projection: { no: 1 } }).sort({ no: -1 }).limit(1).next(),
    settings.findOne({ _id: "app" }),
  ]);
  if (!client) return fail(prev, "Client not found", values);
  if (!karigar) return fail(prev, "Karigar not found", values);

  // Wastage stays internal (from Settings) so Dashboard calculates gold profit
  // without exposing wastage or profit in the Orders section.
  const wastage = Math.min(
    settingsDoc?.wastageBp ?? DEFAULT_SETTINGS.wastageBp,
    10_000 - touch,
  );

  const _id = new ObjectId();
  await orders.insertOne({
    _id,
    no: (last?.no ?? 0) + 1,
    clientId,
    karigarId,
    item,
    weightMg: weight,
    touchBp: touch,
    wastageBp: wastage,
    status: "open",
    date,
    dueDate: dueDate || null,
    deliveredAt: null,
    ledgerGoldId: null,
    note,
    createdAt: new Date(),
  });
  updateTag("ledger");
  revalidatePath("/", "layout");
  redirect(`/orders/${_id}`);
}

export async function setOrderStatus(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["orderId", "status", "deliveredAt", "addToLedger"]);
  const parsed = orderStatusSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { status } = parsed.data;

  const { orders, gold } = await collections();
  const _id = new ObjectId(parsed.data.orderId);
  const order = await orders.findOne({ _id });
  if (!order) return fail(prev, "Order not found", values);

  if (status === "open" || status === "working") {
    await orders.updateOne({ _id }, { $set: { status, deliveredAt: null } });
    return done(prev);
  }

  const day = isoDate.safeParse(parsed.data.deliveredAt);
  if (!day.success) return fail(prev, "Enter the delivery date", values);
  if (day.data < order.date) {
    return fail(prev, "Delivery date cannot be before the order date", values);
  }

  // Write the finished piece to the client's gold account, once per order:
  // fine = weight x (touch + wastage) / 100.
  let ledgerGoldId = order.ledgerGoldId;
  if (parsed.data.addToLedger === "on" && !ledgerGoldId) {
    const touchBp = order.touchBp + order.wastageBp;
    if (touchBp > 10_000) {
      return fail(prev, "Touch + wastage is over 100. Add the client entry by hand.", values);
    }
    ledgerGoldId = new ObjectId();
    await gold.insertOne({
      _id: ledgerGoldId,
      partyId: order.clientId,
      kind: "client",
      dir: "out",
      weightMg: order.weightMg,
      touchBp,
      fineMg: fineMg(order.weightMg, touchBp),
      date: day.data,
      note: `Order #${order.no} ${order.item} (touch + wastage)`.slice(0, 200),
      createdAt: new Date(),
    });
  }
  await orders.updateOne(
    { _id },
    { $set: { status, deliveredAt: day.data, ledgerGoldId } },
  );
  return done(prev);
}

export async function deleteOrder(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { orders, ghat, polish } = await collections();
  await Promise.all([
    ghat.deleteMany({ orderId: _id }),
    polish.updateMany({ orderId: _id }, { $set: { orderId: null } }),
  ]);
  await orders.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  redirect("/orders");
}

export async function addGhat(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["orderId", "kind", "stage", "mg", "date", "note"]);
  const parsed = ghatSchema.safeParse({
    ...values,
    kind: values.kind || "karigar",
  });
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { kind, stage, mg, date, note } = parsed.data;

  const { orders, ghat } = await collections();
  const orderId = new ObjectId(parsed.data.orderId);
  const order = await orders.findOne({ _id: orderId });
  if (!order) return fail(prev, "Order not found", values);

  await ghat.insertOne({
    _id: new ObjectId(),
    orderId,
    karigarId: order.karigarId,
    kind,
    stage: kind === "process" ? stage : "",
    mg,
    date,
    note,
    createdAt: new Date(),
  });
  return done(prev, { date });
}

export async function deleteGhat(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { ghat } = await collections();
  await ghat.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

/* ---------- Polish (palish) ---------- */

export async function addPolish(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, [
    "orderId",
    "item",
    "polisher",
    "sentWeight",
    "targetWeight",
    "touch",
    "ghatMode",
    "ghatValue",
    "returnedWeight",
    "charge",
    "date",
    "note",
  ]);
  const parsed = polishSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);

  const {
    item,
    polisher,
    sentWeight,
    targetWeight,
    touch,
    ghatMode,
    ghatValue,
    returnedWeight,
    charge,
    date,
    note,
  } = parsed.data;

  if (sentWeight < targetWeight) {
    return fail(prev, "Sent weight must be greater than or equal to target weight", values);
  }

  const orderId = parseId(parsed.data.orderId);
  if (!orderId) return fail(prev, "Select an order", values);
  const { orders, polish } = await collections();
  const exists = await orders.findOne({ _id: orderId }, { projection: { _id: 1 } });
  if (!exists) return fail(prev, "Order not found", values);

  await polish.insertOne({
    _id: new ObjectId(),
    orderId,
    item,
    polisher,
    sentWeightMg: sentWeight,
    targetWeightMg: targetWeight,
    touchBp: touch,
    ghatMode,
    ghatValueMg: ghatValue,
    returnedWeightMg: returnedWeight,
    chargePaise: charge,
    date,
    note,
    createdAt: new Date(),
  });
  return done(prev, {
    date,
    touch: values.touch,
    ghatMode: values.ghatMode,
    ghatValue: values.ghatValue,
    polisher: values.polisher,
  });
}

export async function updatePolishReturn(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["polishId", "returnedWeight"]);
  const parsed = polishReturnSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);

  const { polish } = await collections();
  const _id = new ObjectId(parsed.data.polishId);
  await polish.updateOne(
    { _id },
    { $set: { returnedWeightMg: parsed.data.returnedWeight } },
  );
  return done(prev);
}

export async function deletePolish(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { polish } = await collections();
  await polish.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

/* ---------- Salary and upad ---------- */

export async function addUpad(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["karigarId", "amount", "date", "note"]);
  const parsed = upadSchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { amount, date, note } = parsed.data;

  const { parties, upad } = await collections();
  const karigarId = new ObjectId(parsed.data.karigarId);
  const karigar = await parties.findOne({ _id: karigarId, type: "karigar" });
  if (!karigar) return fail(prev, "Karigar not found", values);

  await upad.insertOne({
    _id: new ObjectId(),
    karigarId,
    amountPaise: amount,
    date,
    note,
    createdAt: new Date(),
  });
  return done(prev, { date });
}

export async function deleteUpad(id: string): Promise<DeleteResult> {
  await requireSession();
  const _id = parseId(id);
  if (!_id) return { error: "Not found" };
  const { upad } = await collections();
  await upad.deleteOne({ _id });
  updateTag("ledger");
  revalidatePath("/", "layout");
  return {};
}

/** Sets the monthly salary of a karigar from one month onwards. */
export async function setSalary(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const values = read(formData, ["karigarId", "amount", "fromMonth"]);
  const parsed = salarySchema.safeParse(values);
  if (!parsed.success) return fail(prev, firstError(parsed.error), values);
  const { amount, fromMonth } = parsed.data;

  const { parties, salary } = await collections();
  const karigarId = new ObjectId(parsed.data.karigarId);
  const karigar = await parties.findOne({ _id: karigarId, type: "karigar" });
  if (!karigar) return fail(prev, "Karigar not found", values);

  await salary.updateOne(
    { karigarId, fromMonth },
    {
      $set: { amountPaise: amount },
      $setOnInsert: { _id: new ObjectId(), createdAt: new Date() },
    },
    { upsert: true },
  );
  return done(prev);
}
