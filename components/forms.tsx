"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addExpense,
  addGhat,
  addGold,
  addMoney,
  addOrder,
  addParty,
  addUpad,
  saveSettings,
  setOrderStatus,
  setSalary,
  type DeleteResult,
  type FormState,
} from "@/app/actions";
import {
  ghatLevelOf,
  ghatLimitOf,
  orderMath,
  parseUnits,
} from "@/lib/calc";
import { grams, plain } from "@/lib/format";

const START: FormState = { n: 0 };

type Values = Record<string, string> | undefined;

function ErrorLine({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="mt-3 text-sm text-neg">
      {state.error}
    </p>
  );
}

function Submit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}

function DirSwitch({
  first,
  second,
  selected,
}: {
  first: { value: "out" | "in"; label: string };
  second: { value: "out" | "in"; label: string };
  selected: string;
}) {
  return (
    <div className="seg">
      {[first, second].map((o) => (
        <label key={o.value}>
          <input
            type="radio"
            name="dir"
            value={o.value}
            defaultChecked={selected === o.value}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/* ---------- Gold ---------- */

function finePreview(weight: string, touch: string): string {
  const w = Number(weight.replace(/,/g, ""));
  const t = Number(touch);
  if (!weight || !touch || !(w > 0) || !(t > 0) || t > 100) return "—";
  return `${((w * t) / 100).toFixed(3)} g`;
}

function GoldFields({
  values,
  today,
  first,
  second,
}: {
  values: Values;
  today: string;
  first: { value: "out" | "in"; label: string };
  second: { value: "out" | "in"; label: string };
}) {
  const [weight, setWeight] = useState(values?.weight ?? "");
  const [touch, setTouch] = useState(values?.touch ?? "");
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="col-span-2 sm:col-span-2">
        <span className="label">Type</span>
        <DirSwitch
          first={first}
          second={second}
          selected={values?.dir || first.value}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="g-weight">
          Weight (g)
        </label>
        <input
          id="g-weight"
          name="weight"
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.000"
          required
          defaultValue={values?.weight ?? ""}
          onChange={(e) => setWeight(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="g-touch">
          Touch (%)
        </label>
        <input
          id="g-touch"
          name="touch"
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="91.60"
          required
          defaultValue={values?.touch ?? ""}
          onChange={(e) => setTouch(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="g-date">
          Date
        </label>
        <input
          id="g-date"
          name="date"
          type="date"
          className="input"
          required
          defaultValue={values?.date || today}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="g-note">
          Note
        </label>
        <input
          id="g-note"
          name="note"
          className="input"
          maxLength={200}
          autoComplete="off"
          placeholder="Optional"
          defaultValue={values?.note ?? ""}
        />
      </div>
      <div className="col-span-2 sm:col-span-2">
        <span className="label">Fine gold</span>
        <div className="flex h-[38px] items-center text-sm font-medium tabular-nums">
          {finePreview(weight, touch)}
        </div>
      </div>
    </div>
  );
}

export function GoldForm({
  kind,
  partyId,
  today,
  first,
  second,
}: {
  kind: "karigar" | "client" | "supplier" | "stock";
  partyId?: string;
  today: string;
  /** the two entry types, the first one is selected by default */
  first: { value: "out" | "in"; label: string };
  second: { value: "out" | "in"; label: string };
}) {
  const [state, action, pending] = useActionState(addGold, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="kind" value={kind} />
      {partyId && <input type="hidden" name="partyId" value={partyId} />}
      <GoldFields
        key={state.n}
        values={state.values}
        today={today}
        first={first}
        second={second}
      />
      <div className="mt-4 flex justify-end">
        <Submit pending={pending}>Add gold entry</Submit>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Money ---------- */

export function MoneyForm({
  partyId,
  today,
  first,
  second,
}: {
  partyId: string;
  today: string;
  /** the two entry types, the first one is selected by default */
  first: { value: "out" | "in"; label: string };
  second: { value: "out" | "in"; label: string };
}) {
  const [state, action, pending] = useActionState(addMoney, START);
  const v = state.values;
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="partyId" value={partyId} />
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2 sm:col-span-2">
          <span className="label">Type</span>
          <DirSwitch
            first={first}
            second={second}
            selected={v?.dir || first.value}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="m-amount">
            Amount (₹)
          </label>
          <input
            id="m-amount"
            name="amount"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            required
            defaultValue={v?.amount ?? ""}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="m-date">
            Date
          </label>
          <input
            id="m-date"
            name="date"
            type="date"
            className="input"
            required
            defaultValue={v?.date || today}
          />
        </div>
        <div className="col-span-2 sm:col-span-4">
          <label className="label" htmlFor="m-note">
            Note
          </label>
          <input
            id="m-note"
            name="note"
            className="input"
            maxLength={200}
            autoComplete="off"
            placeholder="Optional"
            defaultValue={v?.note ?? ""}
          />
        </div>
        <div className="col-span-2 flex items-end justify-end sm:col-span-2">
          <Submit pending={pending}>Add money entry</Submit>
        </div>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Expense ---------- */

export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addExpense, START);
  const v = state.values;
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="e-title">
            Expense
          </label>
          <input
            id="e-title"
            name="title"
            className="input"
            maxLength={100}
            autoComplete="off"
            placeholder="Chai, light bill, courier…"
            required
            defaultValue={v?.title ?? ""}
          />
        </div>
        <div>
          <label className="label" htmlFor="e-amount">
            Amount (₹)
          </label>
          <input
            id="e-amount"
            name="amount"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            required
            defaultValue={v?.amount ?? ""}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="e-date">
            Date
          </label>
          <input
            id="e-date"
            name="date"
            type="date"
            className="input"
            required
            defaultValue={v?.date || today}
          />
        </div>
        <div className="col-span-2 flex items-end justify-end sm:col-span-1">
          <Submit pending={pending}>Add</Submit>
        </div>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Karigar / Client ---------- */

export function PartyForm({
  type,
}: {
  type: "karigar" | "client" | "supplier";
}) {
  const [state, action, pending] = useActionState(addParty, START);
  const v = state.values;
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="type" value={type} />
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2 sm:col-span-3">
          <label className="label" htmlFor="p-name">
            Name
          </label>
          <input
            id="p-name"
            name="name"
            className="input"
            maxLength={60}
            autoComplete="off"
            required
            defaultValue={v?.name ?? ""}
          />
        </div>
        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="p-phone">
            Phone
          </label>
          <input
            id="p-phone"
            name="phone"
            className="input"
            inputMode="numeric"
            maxLength={10}
            pattern="[0-9]{10}"
            title="10 digit phone number"
            autoComplete="off"
            placeholder="Optional"
            onInput={(e) => {
              const el = e.currentTarget;
              const digits = el.value.replace(/\D/g, "").slice(0, 10);
              if (digits !== el.value) el.value = digits;
            }}
            defaultValue={v?.phone ?? ""}
          />
        </div>
        <div className="col-span-2 flex items-end justify-end sm:col-span-1">
          <Submit pending={pending}>Add</Submit>
        </div>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Orders ---------- */

type Opt = { id: string; name: string };

const ITEMS = [
  "Haar", "Butti", "Jhumar", "Chain", "Anguthi",
  "Kangan", "Mangalsutra", "Payal", "Bali", "Pendant",
];

function OrderFields({
  values,
  clients,
  karigars,
  today,
  wastage,
  ghatLimitMg,
}: {
  values: Values;
  clients: Opt[];
  karigars: Opt[];
  today: string;
  /** default wastage, as typed: "3.5" */
  wastage: string;
  ghatLimitMg: number;
}) {
  const [w, setW] = useState(values?.weight ?? "");
  const [t, setT] = useState(values?.touch ?? "");
  const [wp, setWp] = useState(values?.wastage ?? wastage);

  const weightMg = parseUnits(w, 3);
  const touchBp = parseUnits(t, 2);
  const wastageBp = wp.trim() === "" ? 0 : parseUnits(wp, 2);
  const ok =
    weightMg !== null && weightMg > 0 &&
    touchBp !== null && touchBp > 0 &&
    wastageBp !== null && touchBp + wastageBp <= 10_000;
  const m = ok
    ? orderMath({ weightMg, touchBp, wastageBp }, 0, ghatLimitMg)
    : null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="o-client">
          Client
        </label>
        <select
          id="o-client"
          name="clientId"
          className="input"
          required
          defaultValue={values?.clientId ?? clients[0]?.id ?? ""}
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="o-karigar">
          Karigar
        </label>
        <select
          id="o-karigar"
          name="karigarId"
          className="input"
          required
          defaultValue={values?.karigarId ?? karigars[0]?.id ?? ""}
        >
          {karigars.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </div>
      <div className="col-span-2 sm:col-span-2">
        <label className="label" htmlFor="o-item">
          Item
        </label>
        <input
          id="o-item"
          name="item"
          className="input"
          list="o-items"
          maxLength={60}
          autoComplete="off"
          placeholder="Haar, butti, jhumar…"
          required
          defaultValue={values?.item ?? ""}
        />
        <datalist id="o-items">
          {ITEMS.map((i) => (
            <option key={i} value={i} />
          ))}
        </datalist>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="o-weight">
          Weight (g)
        </label>
        <input
          id="o-weight"
          name="weight"
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="100.000"
          required
          defaultValue={values?.weight ?? ""}
          onChange={(e) => setW(e.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="o-touch">
          Touch
        </label>
        <input
          id="o-touch"
          name="touch"
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="92"
          required
          defaultValue={values?.touch ?? ""}
          onChange={(e) => setT(e.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="o-wastage">
          Wastage (%)
        </label>
        <input
          id="o-wastage"
          name="wastage"
          className="input"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={values?.wastage ?? wastage}
          onChange={(e) => setWp(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="o-date">
          Order date
        </label>
        <input
          id="o-date"
          name="date"
          type="date"
          className="input"
          required
          defaultValue={values?.date || today}
        />
      </div>
      <div className="col-span-2 sm:col-span-4">
        <label className="label" htmlFor="o-note">
          Note
        </label>
        <input
          id="o-note"
          name="note"
          className="input"
          maxLength={200}
          autoComplete="off"
          placeholder="Optional"
          defaultValue={values?.note ?? ""}
        />
      </div>
      <div className="col-span-2 sm:col-span-2">
        <span className="label">Fine to take from client</span>
        <div className="flex min-h-[38px] items-center text-sm tabular-nums">
          {m && touchBp !== null && wastageBp !== null ? (
            <span>
              <span className="font-medium">{grams(m.totalMg)}</span>
              <span className="ml-1.5 text-xs text-muted">
                {grams(m.fineMg)} + {grams(m.wastageMg)} wastage ({plain(touchBp)}{" "}
                to {plain(touchBp + wastageBp)}) · ghat limit {m.limitMg} mg
              </span>
            </span>
          ) : (
            "—"
          )}
        </div>
      </div>
    </div>
  );
}

export function OrderForm({
  clients,
  karigars,
  today,
  wastage,
  ghatLimitMg,
}: {
  clients: Opt[];
  karigars: Opt[];
  today: string;
  wastage: string;
  ghatLimitMg: number;
}) {
  const [state, action, pending] = useActionState(addOrder, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <OrderFields
        key={state.n}
        values={state.values}
        clients={clients}
        karigars={karigars}
        today={today}
        wastage={wastage}
        ghatLimitMg={ghatLimitMg}
      />
      <div className="mt-4 flex justify-end">
        <Submit pending={pending}>Add order</Submit>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

function GhatFields({
  values,
  today,
  weightMg,
  ghatLimitMg,
  ghatSoFarMg,
}: {
  values: Values;
  today: string;
  weightMg: number;
  ghatLimitMg: number;
  ghatSoFarMg: number;
}) {
  const [mg, setMg] = useState(values?.mg ?? "");
  const add = /^\d{1,7}$/.test(mg.trim()) ? Number(mg.trim()) : null;
  const limit = ghatLimitOf(weightMg, ghatLimitMg);
  const total = add === null ? null : ghatSoFarMg + add;
  const level = total === null ? "ok" : ghatLevelOf(total, limit);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="sm:col-span-1">
        <label className="label" htmlFor="gh-mg">
          Ghat (mg)
        </label>
        <input
          id="gh-mg"
          name="mg"
          className="input"
          inputMode="numeric"
          autoComplete="off"
          placeholder="50"
          required
          defaultValue={values?.mg ?? ""}
          onChange={(e) => setMg(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="gh-date">
          Date
        </label>
        <input
          id="gh-date"
          name="date"
          type="date"
          className="input"
          required
          defaultValue={values?.date || today}
        />
      </div>
      <div className="col-span-2 sm:col-span-3">
        <label className="label" htmlFor="gh-note">
          Note
        </label>
        <input
          id="gh-note"
          name="note"
          className="input"
          maxLength={200}
          autoComplete="off"
          placeholder="Optional"
          defaultValue={values?.note ?? ""}
        />
      </div>
      {total !== null && (
        <p
          className={`col-span-2 text-sm sm:col-span-6 ${
            level === "red" ? "text-neg" : level === "amber" ? "text-warn" : "text-muted"
          }`}
        >
          After this entry: {total} mg of {limit} mg.
          {level === "red" && ` That is ${total - limit} mg over the limit.`}
          {level === "amber" && " That is above 80% of the limit."}
        </p>
      )}
    </div>
  );
}

export function GhatForm({
  orderId,
  today,
  weightMg,
  ghatLimitMg,
  ghatSoFarMg,
}: {
  orderId: string;
  today: string;
  weightMg: number;
  ghatLimitMg: number;
  ghatSoFarMg: number;
}) {
  const [state, action, pending] = useActionState(addGhat, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="kind" value="karigar" />
      <GhatFields
        key={state.n}
        values={state.values}
        today={today}
        weightMg={weightMg}
        ghatLimitMg={ghatLimitMg}
        ghatSoFarMg={ghatSoFarMg}
      />
      <div className="mt-4 flex justify-end">
        <button type="submit" className="btn h-11 w-full text-base sm:w-auto" disabled={pending}>
          {pending ? "Saving…" : "+ Add karigar ghat"}
        </button>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

const PROCESS_STAGES = [
  "Sona galana",
  "Filing / Reti",
  "Soldering / Tankai",
  "Cutting",
  "Setting",
  "Buffing / Polish",
];

const PROCESS_MG_PRESETS = [10, 20, 50];

function ProcessGhatFields({
  values,
  today,
}: {
  values: Values;
  today: string;
}) {
  const [stage, setStage] = useState(values?.stage ?? "Sona galana");
  const [mg, setMg] = useState(values?.mg ?? "");

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="col-span-2 sm:col-span-2">
        <label className="label" htmlFor="pg-stage">
          Work / process
        </label>
        <input
          id="pg-stage"
          name="stage"
          className="input"
          list="pg-stages"
          maxLength={40}
          autoComplete="off"
          placeholder="Sona galana, filing…"
          required
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        />
        <datalist id="pg-stages">
          {PROCESS_STAGES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {PROCESS_STAGES.slice(0, 4).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStage(s)}
              className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                stage === s
                  ? "border-accent bg-accent-soft text-accent font-medium"
                  : "border-border bg-subtle text-muted hover:text-text"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor="pg-mg">
          Ghat (mg)
        </label>
        <input
          id="pg-mg"
          name="mg"
          className="input"
          inputMode="numeric"
          autoComplete="off"
          placeholder="10"
          required
          value={mg}
          onChange={(e) => setMg(e.target.value)}
        />
        <div className="mt-1.5 flex flex-wrap gap-1">
          {PROCESS_MG_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setMg(String(p))}
              className="rounded-md border border-border bg-subtle px-1.5 py-0.5 text-xs text-muted hover:text-text"
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor="pg-date">
          Date
        </label>
        <input
          id="pg-date"
          name="date"
          type="date"
          className="input"
          required
          defaultValue={values?.date || today}
        />
      </div>
      <div className="col-span-2 sm:col-span-2">
        <label className="label" htmlFor="pg-note">
          Note
        </label>
        <input
          id="pg-note"
          name="note"
          className="input"
          maxLength={200}
          autoComplete="off"
          placeholder="Optional detail"
          defaultValue={values?.note ?? ""}
        />
      </div>
    </div>
  );
}

export function ProcessGhatForm({
  orderId,
  today,
}: {
  orderId: string;
  today: string;
}) {
  const [state, action, pending] = useActionState(addGhat, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="kind" value="process" />
      <ProcessGhatFields key={state.n} values={state.values} today={today} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Tracked separately from the karigar&apos;s ghat limit.
        </p>
        <button type="submit" className="btn h-11 w-full text-base sm:w-auto" disabled={pending}>
          {pending ? "Saving…" : "+ Add work ghat"}
        </button>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

export function OrderStatusForm({
  orderId,
  status,
  deliveredAt,
  today,
  inLedger,
  ledgerText,
}: {
  orderId: string;
  status: string;
  deliveredAt: string | null;
  today: string;
  /** the delivery is already in the client's gold account */
  inLedger: boolean;
  /** "95.500 g" — what would be written to the client's account */
  ledgerText: string;
}) {
  const [state, action, pending] = useActionState(setOrderStatus, START);
  const [picked, setPicked] = useState(state.values?.status ?? status);
  const done = picked === "delivered" || picked === "closed";
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="os-status">
            Status
          </label>
          <select
            id="os-status"
            name="status"
            className="input"
            value={picked}
            onChange={(e) => setPicked(e.target.value)}
          >
            <option value="open">Open</option>
            <option value="working">In progress</option>
            <option value="delivered">Delivered</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        {done && (
          <div className="sm:col-span-2">
            <label className="label" htmlFor="os-date">
              Delivery date
            </label>
            <input
              id="os-date"
              name="deliveredAt"
              type="date"
              className="input"
              required
              defaultValue={deliveredAt || today}
            />
          </div>
        )}
        <div className="col-span-2 flex items-end justify-end sm:col-span-2">
          <Submit pending={pending}>Save status</Submit>
        </div>
        {done && !inLedger && (
          <label className="col-span-2 flex items-center gap-2 text-sm sm:col-span-6">
            <input
              type="checkbox"
              name="addToLedger"
              defaultChecked
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Add {ledgerText} fine (with wastage) to the client&apos;s gold account
          </label>
        )}
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Salary and upad ---------- */

export function UpadForm({ karigarId, today }: { karigarId: string; today: string }) {
  const [state, action, pending] = useActionState(addUpad, START);
  const v = state.values;
  const id = `u-${karigarId}`;
  return (
    <form action={action} onSubmit={(e) => pending && e.preventDefault()}>
      <input type="hidden" name="karigarId" value={karigarId} />
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div>
          <label className="label" htmlFor={`${id}-amount`}>
            Upad (₹)
          </label>
          <input
            id={`${id}-amount`}
            name="amount"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            required
            defaultValue={v?.amount ?? ""}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-date`}>
            Date
          </label>
          <input
            id={`${id}-date`}
            name="date"
            type="date"
            className="input"
            required
            defaultValue={v?.date || today}
          />
        </div>
        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor={`${id}-note`}>
            Note
          </label>
          <input
            id={`${id}-note`}
            name="note"
            className="input"
            maxLength={200}
            autoComplete="off"
            placeholder="Optional"
            defaultValue={v?.note ?? ""}
          />
        </div>
        <div className="col-span-2 flex items-end justify-end sm:col-span-1">
          <Submit pending={pending}>Add upad</Submit>
        </div>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

export function SalaryForm({
  karigarId,
  month,
  amount,
}: {
  karigarId: string;
  /** the month being viewed, the new salary starts from it */
  month: string;
  /** salary in force now, as typed: "20000" */
  amount: string;
}) {
  const [state, action, pending] = useActionState(setSalary, START);
  const id = `s-${karigarId}`;
  return (
    <form action={action} onSubmit={(e) => pending && e.preventDefault()}>
      <input type="hidden" name="karigarId" value={karigarId} />
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-amount`}>
            Monthly salary (₹)
          </label>
          <input
            id={`${id}-amount`}
            name="amount"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            defaultValue={state.values?.amount ?? amount}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-from`}>
            From month
          </label>
          <input
            id={`${id}-from`}
            name="fromMonth"
            type="month"
            className="input"
            required
            defaultValue={state.values?.fromMonth ?? month}
          />
        </div>
        <div className="col-span-2 flex items-end justify-end sm:col-span-2">
          <Submit pending={pending}>Save salary</Submit>
        </div>
      </div>
      <ErrorLine state={state} />
    </form>
  );
}

/* ---------- Settings ---------- */

export function SettingsForm({
  goldRate,
  wastage,
  ghatLimit,
  ghatPenalty,
}: {
  goldRate: string;
  wastage: string;
  ghatLimit: string;
  ghatPenalty: boolean;
}) {
  const [state, action, pending] = useActionState(saveSettings, START);
  const v = state.values;
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <div key={state.n} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="st-rate">
            Gold rate (₹ per 10 g)
          </label>
          <input
            id="st-rate"
            name="goldRate"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            defaultValue={v?.goldRate ?? goldRate}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="st-wastage">
            Default wastage (%)
          </label>
          <input
            id="st-wastage"
            name="wastage"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={v?.wastage ?? wastage}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="st-limit">
            Ghat limit (mg per 100 g)
          </label>
          <input
            id="st-limit"
            name="ghatLimit"
            className="input"
            inputMode="numeric"
            autoComplete="off"
            required
            defaultValue={v?.ghatLimit ?? ghatLimit}
          />
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm sm:col-span-4">
          <input
            type="checkbox"
            name="ghatPenalty"
            defaultChecked={v ? v.ghatPenalty === "on" : ghatPenalty}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Cut ghat above the limit from the karigar&apos;s salary
        </label>
        <div className="col-span-2 flex items-end justify-end sm:col-span-2">
          <Submit pending={pending}>Save</Submit>
        </div>
      </div>
      {state.n > 0 && !state.error && (
        <p role="status" className="mt-3 text-sm text-pos">
          Saved.
        </p>
      )}
      <ErrorLine state={state} />
    </form>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="btn-quiet print:hidden" onClick={() => window.print()}>
      Print
    </button>
  );
}

/* ---------- Delete ---------- */

export function DeleteButton({
  id,
  action,
  confirmText = "Delete this entry?",
  label = "Delete",
}: {
  id: string;
  action: (id: string) => Promise<DeleteResult>;
  confirmText?: string;
  label?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn-quiet hover:!text-neg"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirmText)) return;
        start(async () => {
          const result = await action(id);
          if (result?.error) window.alert(result.error);
        });
      }}
    >
      {pending ? "…" : label}
    </button>
  );
}
