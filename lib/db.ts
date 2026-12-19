import "server-only";
import { MongoClient, type Db, type ObjectId } from "mongodb";

/** supplier = someone I take stock from to show and sell to my clients */
export type PartyType = "karigar" | "client" | "supplier";

export const PARTY_PATH: Record<PartyType, string> = {
  karigar: "/karigar",
  client: "/clients",
  supplier: "/suppliers",
};

export const PARTY_LABEL: Record<PartyType, string> = {
  karigar: "Karigar",
  client: "Client",
  supplier: "Supplier",
};
/** out = gold/money went from me to them, in = came from them to me */
export type Dir = "out" | "in";

export type PartyDoc = {
  _id: ObjectId;
  type: PartyType;
  name: string;
  phone: string;
  createdAt: Date;
};

export type GoldDoc = {
  _id: ObjectId;
  /** null for my own stock entries (opening stock, purchase, sale) */
  partyId: ObjectId | null;
  kind: PartyType | "stock";
  dir: Dir;
  weightMg: number;
  /** touch in hundredths of a percent, 9160 = 91.60% */
  touchBp: number;
  fineMg: number;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: Date;
};

export type MoneyDoc = {
  _id: ObjectId;
  partyId: ObjectId;
  dir: Dir;
  amountPaise: number;
  date: string;
  note: string;
  createdAt: Date;
};

export type ExpenseDoc = {
  _id: ObjectId;
  date: string;
  title: string;
  amountPaise: number;
  createdAt: Date;
};

export type AttemptDoc = { ip: string; at: Date };

const globalForMongo = globalThis as unknown as {
  _mjClient?: Promise<MongoClient>;
  _mjIndexes?: Promise<void>;
};

function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!globalForMongo._mjClient) {
    const promise = new MongoClient(uri, {
      // the dashboard reads 6 things at once, none of them should wait
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    }).connect();
    promise.catch(() => {
      globalForMongo._mjClient = undefined;
    });
    globalForMongo._mjClient = promise;
  }
  return globalForMongo._mjClient;
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("parties").createIndex({ type: 1, name: 1 }),
    db.collection("gold").createIndex({ partyId: 1, date: -1 }),
    db.collection("gold").createIndex({ kind: 1, date: -1 }),
    db.collection("money").createIndex({ partyId: 1, date: -1 }),
    db.collection("expenses").createIndex({ date: -1 }),
    // MongoDB itself removes old failed-PIN records after 15 minutes
    db
      .collection("login_attempts")
      .createIndex({ at: 1 }, { expireAfterSeconds: 15 * 60 }),
  ]);
}

export async function getDb(): Promise<Db> {
  const client = await connect();
  const db = client.db();
  if (!globalForMongo._mjIndexes) {
    const promise = ensureIndexes(db);
    promise.catch(() => {
      globalForMongo._mjIndexes = undefined;
    });
    globalForMongo._mjIndexes = promise;
  }
  await globalForMongo._mjIndexes;
  return db;
}

export async function collections() {
  const db = await getDb();
  return {
    parties: db.collection<PartyDoc>("parties"),
    gold: db.collection<GoldDoc>("gold"),
    money: db.collection<MoneyDoc>("money"),
    expenses: db.collection<ExpenseDoc>("expenses"),
    attempts: db.collection<AttemptDoc>("login_attempts"),
  };
}
