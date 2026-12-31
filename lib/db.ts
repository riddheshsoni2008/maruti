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

export type OrderStatus = "open" | "working" | "delivered" | "closed";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  open: "Open",
  working: "In progress",
  delivered: "Delivered",
  closed: "Closed",
};

export type OrderDoc = {
  _id: ObjectId;
  /** running order number, 1, 2, 3… */
  no: number;
  clientId: ObjectId;
  karigarId: ObjectId;
  item: string;
  weightMg: number;
  touchBp: number;
  /** wastage in hundredths of a percent, 350 = 3.5% */
  wastageBp: number;
  status: OrderStatus;
  date: string; // order date, YYYY-MM-DD
  dueDate?: string | null; // expected delivery date, YYYY-MM-DD
  deliveredAt: string | null;
  /** the client gold entry written when the order was delivered, if any */
  ledgerGoldId: ObjectId | null;
  note: string;
  createdAt: Date;
};

export type GhatKind = "karigar" | "process";

/** one small ghat (loss) entry on an order: karigar or work/process loss */
export type GhatDoc = {
  _id: ObjectId;
  orderId: ObjectId;
  karigarId: ObjectId;
  /** missing on older records = "karigar" */
  kind?: GhatKind;
  /** process stage label when kind = "process" (e.g. "Sona galana", "Filing") */
  stage?: string;
  mg: number;
  date: string;
  note: string;
  createdAt: Date;
};

/** one polish (palish) batch sent to a polish wala */
export type PolishDoc = {
  _id: ObjectId;
  orderId: ObjectId | null;
  item: string;
  polisher: string;
  /** weight sent to polish in mg (e.g. 103000 = 103.000 g) */
  sentWeightMg: number;
  /** target weight after polish in mg (e.g. 100000 = 100.000 g) */
  targetWeightMg: number;
  /** touch in hundredths of a percent (e.g. 9200 = 92%) */
  touchBp: number;
  /** "per100" = mg per 100 g of sent weight, "flat" = direct total mg */
  ghatMode: "per100" | "flat";
  /** manual ghat value entered by the user */
  ghatValueMg: number;
  /** actual weight returned by polish wala (null if pending) */
  returnedWeightMg: number | null;
  /** cash polish labour charge in paise */
  chargePaise: number;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: Date;
};

/** advance (upad) paid to a karigar */
export type UpadDoc = {
  _id: ObjectId;
  karigarId: ObjectId;
  amountPaise: number;
  date: string;
  note: string;
  createdAt: Date;
};

/** monthly salary of a karigar, in force from `fromMonth` until the next one */
export type SalaryDoc = {
  _id: ObjectId;
  karigarId: ObjectId;
  fromMonth: string; // YYYY-MM
  amountPaise: number;
  createdAt: Date;
};

export type SettingsDoc = {
  _id: "app";
  goldRate10Paise: number;
  wastageBp: number;
  ghatLimitMg: number;
  ghatPenalty: boolean;
  updatedAt: Date;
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
    db.collection("orders").createIndex({ date: -1 }),
    db.collection("orders").createIndex({ deliveredAt: -1 }),
    db.collection("orders").createIndex({ status: 1, no: -1 }),
    db.collection("ghat").createIndex({ orderId: 1, date: -1 }),
    db.collection("polish").createIndex({ date: -1 }),
    db.collection("polish").createIndex({ orderId: 1 }),
    db.collection("upad").createIndex({ karigarId: 1, date: -1 }),
    db.collection("salary").createIndex({ karigarId: 1, fromMonth: -1 }),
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
    orders: db.collection<OrderDoc>("orders"),
    ghat: db.collection<GhatDoc>("ghat"),
    polish: db.collection<PolishDoc>("polish"),
    upad: db.collection<UpadDoc>("upad"),
    salary: db.collection<SalaryDoc>("salary"),
    settings: db.collection<SettingsDoc>("settings"),
    attempts: db.collection<AttemptDoc>("login_attempts"),
  };
}
