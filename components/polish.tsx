"use client";

import { useActionState, useState } from "react";
import { addPolish, updatePolishReturn, type FormState } from "@/app/actions";
import {
  DEFAULT_POLISH_GHAT_MG,
  goldValuePaise,
  parseUnits,
  polishMath,
  wastageFineOf,
  type PolishGhatMode,
} from "@/lib/calc";
import type { PolishOrderOption } from "@/lib/data";
import { grams, gramsSigned, plain, rupees, rupeesSigned } from "@/lib/format";
import { Line, Stat } from "./ui";

const START: FormState = { n: 0 };

const ITEMS = [
  "Haar", "Butti", "Jhumar", "Chain", "Anguthi",
  "Kangan", "Mangalsutra", "Payal", "Bali", "Pendant",
];

const GHAT_PRESETS = [350, 375, 400];

function PolishFields({
  values,
  orderOptions,
  today,
  goldRate10Paise,
}: {
  values: Record<string, string> | undefined;
  orderOptions: PolishOrderOption[];
  today: string;
  goldRate10Paise: number;
}) {
  const [orderId, setOrderId] = useState(values?.orderId ?? "");
  const [item, setItem] = useState(values?.item ?? "");
  const [polisher, setPolisher] = useState(values?.polisher ?? "");
  const [sent, setSent] = useState(values?.sentWeight ?? "");
  const [target, setTarget] = useState(values?.targetWeight ?? "");
  const [touch, setTouch] = useState(values?.touch ?? "92");
  const [ghatMode, setGhatMode] = useState<PolishGhatMode>(
    values?.ghatMode === "flat" ? "flat" : "per100",
  );
  const [ghatValue, setGhatValue] = useState(
    values?.ghatValue ?? String(DEFAULT_POLISH_GHAT_MG),
  );
  const [returned, setReturned] = useState(values?.returnedWeight ?? "");
  const [charge, setCharge] = useState(values?.charge ?? "");

  function pickOrder(nextId: string) {
    setOrderId(nextId);
    const o = orderOptions.find((x) => x.id === nextId);
    if (!o) return;
    setItem(o.item);
    setTarget((o.weightMg / 1000).toFixed(3));
    setTouch(plain(o.touchBp));
  }

  const sentMg = parseUnits(sent, 3);
  const targetMg = parseUnits(target, 3);
  const touchBp = parseUnits(touch, 2);
  const ghatValMg = /^\d{1,7}$/.test(ghatValue.trim()) ? Number(ghatValue.trim()) : null;
  const returnedMg =
    returned.trim() === "" ? null : parseUnits(returned, 3);
  const chargePaise = charge.trim() === "" ? 0 : parseUnits(charge, 2);

  const validReturn = returned.trim() === "" || returnedMg !== null;
  const validCharge = chargePaise !== null;
  const canCalc =
    sentMg !== null &&
    sentMg > 0 &&
    targetMg !== null &&
    targetMg > 0 &&
    sentMg >= targetMg &&
    touchBp !== null &&
    touchBp > 0 &&
    touchBp <= 10_000 &&
    ghatValMg !== null &&
    validReturn &&
    validCharge;

  const safeChargePaise = chargePaise ?? 0;

  const preview = canCalc
    ? polishMath(
        {
          sentWeightMg: sentMg,
          targetWeightMg: targetMg,
          touchBp,
          ghatMode,
          ghatValueMg: ghatValMg,
          returnedWeightMg: returnedMg,
          chargePaise: safeChargePaise,
        },
        goldRate10Paise,
      )
    : null;

  const linkedOrder = orderOptions.find((o) => o.id === orderId) ?? null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2 sm:col-span-3">
          <label className="label" htmlFor="pl-order">
            Order
          </label>
          <select
            id="pl-order"
            name="orderId"
            className="input"
            required
            value={orderId}
            onChange={(e) => pickOrder(e.target.value)}
          >
            <option value="" disabled>
              Select an order…
            </option>
            {orderOptions.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.no} {o.item} — {grams(o.weightMg)} ({o.karigarName})
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="pl-item">
            Item
          </label>
          <input
            id="pl-item"
            name="item"
            className="input"
            list="pl-items"
            maxLength={60}
            autoComplete="off"
            placeholder="Haar, chain, bangle…"
            required
            value={item}
            onChange={(e) => setItem(e.target.value)}
          />
          <datalist id="pl-items">
            {ITEMS.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="pl-date">
            Date
          </label>
          <input
            id="pl-date"
            name="date"
            type="date"
            className="input"
            required
            defaultValue={values?.date || today}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="pl-sent">
            Sent weight (g)
          </label>
          <input
            id="pl-sent"
            name="sentWeight"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="103.000"
            required
            value={sent}
            onChange={(e) => setSent(e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="pl-target">
            Target weight (g)
          </label>
          <input
            id="pl-target"
            name="targetWeight"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="100.000"
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="pl-touch">
            Touch (%)
          </label>
          <input
            id="pl-touch"
            name="touch"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="92"
            required
            value={touch}
            onChange={(e) => setTouch(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="pl-charge">
            Polish charge (₹)
          </label>
          <input
            id="pl-charge"
            name="charge"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={charge}
            onChange={(e) => setCharge(e.target.value)}
          />
        </div>

        <div className="col-span-2 sm:col-span-2">
          <span className="label">Polish ghat calculation</span>
          <div className="seg">
            <label>
              <input
                type="radio"
                name="ghatMode"
                value="per100"
                checked={ghatMode === "per100"}
                onChange={() => setGhatMode("per100")}
              />
              Per 100 g
            </label>
            <label>
              <input
                type="radio"
                name="ghatMode"
                value="flat"
                checked={ghatMode === "flat"}
                onChange={() => setGhatMode("flat")}
              />
              Flat mg
            </label>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="pl-ghat">
            {ghatMode === "per100"
              ? "Manual ghat (mg per 100 g)"
              : "Manual ghat (total mg)"}
          </label>
          <input
            id="pl-ghat"
            name="ghatValue"
            className="input"
            inputMode="numeric"
            autoComplete="off"
            placeholder="350"
            required
            value={ghatValue}
            onChange={(e) => setGhatValue(e.target.value)}
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {GHAT_PRESETS.map((preset) => {
              const active = ghatValue.trim() === String(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGhatValue(String(preset))}
                  className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                    active
                      ? "border-accent bg-accent-soft text-accent font-medium"
                      : "border-border bg-subtle text-muted hover:text-text"
                  }`}
                >
                  {preset} mg
                </button>
              );
            })}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="pl-returned">
            Actual returned (g, optional)
          </label>
          <input
            id="pl-returned"
            name="returnedWeight"
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Leave blank if pending"
            value={returned}
            onChange={(e) => setReturned(e.target.value)}
          />
        </div>

        <div className="col-span-2 sm:col-span-2">
          <label className="label" htmlFor="pl-polisher">
            Polish wala (optional)
          </label>
          <input
            id="pl-polisher"
            name="polisher"
            className="input"
            maxLength={60}
            autoComplete="off"
            placeholder="Name"
            value={polisher}
            onChange={(e) => setPolisher(e.target.value)}
          />
        </div>

        <div className="col-span-2 sm:col-span-4">
          <label className="label" htmlFor="pl-note">
            Note (optional)
          </label>
          <input
            id="pl-note"
            name="note"
            className="input"
            maxLength={200}
            autoComplete="off"
            placeholder="Batch note or details"
            defaultValue={values?.note ?? ""}
          />
        </div>
      </div>

      {sentMg !== null && targetMg !== null && sentMg < targetMg && (
        <p role="alert" className="text-sm text-neg">
          Sent weight must be greater than or equal to target weight.
        </p>
      )}

      {preview && (
        <div className="rounded-xl border border-accent/30 bg-subtle/50 p-3 sm:p-4">
          <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Stat label="Excess removed">
              {grams(preview.excessMg)}
            </Stat>
            <Stat
              label="Polish ghat"
              sub={
                ghatMode === "per100"
                  ? `${ghatValMg} mg / 100 g`
                  : "Flat total"
              }
            >
              <span className="text-neg">{preview.ghatMg} mg</span>
            </Stat>
            <Stat
              label={preview.settled ? "Actual return" : "Expected return"}
              sub={`Fine ${grams(preview.effectiveReturnFineMg)}`}
            >
              <span className="text-pos">
                {grams(preview.effectiveReturnMg)}
              </span>
            </Stat>
            {goldRate10Paise > 0 ? (
              <Stat
                label="Net profit (value)"
                sub={`${rupees(goldRate10Paise)} / 10 g`}
              >
                <span className={preview.netPaise < 0 ? "text-neg" : "text-accent"}>
                  {rupeesSigned(preview.netPaise)}
                </span>
              </Stat>
            ) : (
              <Stat
                label="Fine return"
                sub={touchBp !== null ? `Touch ${plain(touchBp)}%` : undefined}
              >
                <span className="text-accent">
                  {grams(preview.effectiveReturnFineMg)}
                </span>
              </Stat>
            )}
          </div>

          <div className="px-1">
            <Line label="Excess gold (sent − target)">
              {grams(preview.excessMg)}{" "}
              <span className="text-xs text-muted">
                (fine {grams(preview.excessFineMg)})
              </span>
            </Line>
            <Line label="Polish wala ghat">
              − {grams(preview.ghatMg)}{" "}
              <span className="text-xs text-muted">
                (fine {grams(preview.ghatFineMg)}
                {goldRate10Paise > 0 && ` · ${rupees(preview.ghatLossPaise)}`})
              </span>
            </Line>
            <Line label="Expected back from polish wala" strong>
              {grams(preview.expectedReturnMg)}
            </Line>
            {preview.varianceMg !== null && (
              <Line label="Return variance (actual − expected)">
                <span
                  className={
                    preview.varianceMg < 0
                      ? "font-medium text-neg"
                      : preview.varianceMg > 0
                        ? "font-medium text-pos"
                        : "text-muted"
                  }
                >
                  {gramsSigned(preview.varianceMg)} (
                  {preview.varianceMg > 0 ? "+" : ""}
                  {preview.varianceMg} mg)
                </span>
              </Line>
            )}
            {goldRate10Paise > 0 && (
              <>
                <Line label="Recovered gold value">
                  {rupees(preview.recoveryPaise)}
                </Line>
                {safeChargePaise > 0 && (
                  <Line label="Polish charge">− {rupees(safeChargePaise)}</Line>
                )}
                <Line label="Net value after ghat & charge" strong>
                  <span className={preview.netPaise < 0 ? "text-neg" : "text-pos"}>
                    {rupeesSigned(preview.netPaise)}
                  </span>
                </Line>
              </>
            )}
            {linkedOrder && (
              <Line
                label={`Linked #${linkedOrder.no} wastage (${plain(linkedOrder.wastageBp)}%) − polish ghat`}
              >
                {(() => {
                  const wFine = wastageFineOf(
                    linkedOrder.weightMg,
                    linkedOrder.wastageBp,
                  );
                  const afterPolishMg = wFine - preview.ghatFineMg;
                  return (
                    <span className={afterPolishMg < 0 ? "text-neg" : "text-pos"}>
                      {gramsSigned(afterPolishMg)}
                      {goldRate10Paise > 0 &&
                        ` (${rupeesSigned(
                          goldValuePaise(afterPolishMg, goldRate10Paise) - safeChargePaise,
                        )})`}
                    </span>
                  );
                })()}
              </Line>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PolishForm({
  orderOptions,
  today,
  goldRate10Paise,
}: {
  orderOptions: PolishOrderOption[];
  today: string;
  goldRate10Paise: number;
}) {
  const [state, action, pending] = useActionState(addPolish, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="card p-4"
    >
      <PolishFields
        key={state.n}
        values={state.values}
        orderOptions={orderOptions}
        today={today}
        goldRate10Paise={goldRate10Paise}
      />
      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          className="btn w-full sm:w-auto"
          disabled={pending}
        >
          {pending ? "Saving…" : "Save polish entry"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="mt-3 text-sm text-neg">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function PolishReturnForm({
  polishId,
  initialWeight,
}: {
  polishId: string;
  initialWeight: string;
}) {
  const [state, action, pending] = useActionState(updatePolishReturn, START);
  return (
    <form
      action={action}
      onSubmit={(e) => pending && e.preventDefault()}
      className="flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="polishId" value={polishId} />
      <input
        name="returnedWeight"
        className="input h-8 w-28 text-xs sm:w-28"
        inputMode="decimal"
        autoComplete="off"
        placeholder="Actual g"
        aria-label="Actual returned weight in grams"
        defaultValue={state.values?.returnedWeight ?? initialWeight}
      />
      <button
        type="submit"
        className="btn-quiet border border-border bg-subtle px-2.5 text-xs text-text hover:bg-surface"
        disabled={pending}
      >
        {pending ? "…" : "Save"}
      </button>
      {state.error && (
        <span className="text-xs text-neg">{state.error}</span>
      )}
    </form>
  );
}
