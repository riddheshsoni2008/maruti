"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { collections, PARTY_PATH } from "@/lib/db";
import { fineMg } from "@/lib/format";
import { requireSession } from "@/lib/session";
import {
  expenseSchema,
  firstError,
  goldSchema,
  moneySchema,
  objectId,
  partySchema,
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
  const { parties, gold, money } = await collections();
  const party = await parties.findOne({ _id });
  if (!party) return { error: "Not found" };
  const [g, m] = await Promise.all([
    gold.countDocuments({ partyId: _id }, { limit: 1 }),
    money.countDocuments({ partyId: _id }, { limit: 1 }),
  ]);
  if (g || m) return { error: "Delete all entries of this name first." };
  await parties.deleteOne({ _id });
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
  revalidatePath("/", "layout");
  return {};
}
