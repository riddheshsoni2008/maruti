"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addExpense,
  addGold,
  addMoney,
  addParty,
  type DeleteResult,
  type FormState,
} from "@/app/actions";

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
