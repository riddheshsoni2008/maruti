"use client";

import { useState } from "react";
import {
  ghatLimitOf,
  goldValuePaise,
  orderMath,
  parseUnits,
} from "@/lib/calc";
import { grams, gramsSigned, plain, rupeesSigned } from "@/lib/format";
import { Line, Stat, TableCard } from "./ui";

/** What-if tool. Nothing typed here is saved. */
export function Calculator({
  wastage,
  ghatLimitMg,
  goldRate,
}: {
  /** defaults from Settings, as typed */
  wastage: string;
  ghatLimitMg: number;
  goldRate: string;
}) {
  const [w, setW] = useState("100");
  const [t, setT] = useState("92");
  const [wp, setWp] = useState(wastage);
  const [g, setG] = useState(String(ghatLimitOf(100_000, ghatLimitMg)));
  const [r, setR] = useState(goldRate);

  const weightMg = parseUnits(w, 3);
  const touchBp = parseUnits(t, 2);
  const wastageBp = wp.trim() === "" ? 0 : parseUnits(wp, 2);
  const ghatMg = g.trim() === "" ? 0 : /^\d{1,7}$/.test(g.trim()) ? Number(g.trim()) : null;
  const rate = r.trim() === "" ? 0 : parseUnits(r, 2);
  const ok =
    weightMg !== null && weightMg > 0 &&
    touchBp !== null && touchBp > 0 &&
    wastageBp !== null && touchBp + wastageBp <= 10_000 &&
    ghatMg !== null && rate !== null;

  const field = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    mode: "decimal" | "numeric" = "decimal",
  ) => (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input"
        inputMode={mode}
        autoComplete="off"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );

  let result = (
    <p role="alert" className="mt-4 text-sm text-neg">
      Enter valid numbers: weight up to 3 decimals, touch + wastage up to 100,
      ghat in whole mg.
    </p>
  );
  if (ok) {
    const m = orderMath({ weightMg, touchBp, wastageBp }, ghatMg, ghatLimitMg);
    const options = [...new Set([300, 350, 400, wastageBp])]
      .filter((x) => touchBp + x <= 10_000)
      .sort((a, b) => a - b);
    result = (
      <>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Fine to take from client">{grams(m.totalMg)}</Stat>
          <Stat label="Left with me" className="border-accent/40">
            <span className="text-accent">{gramsSigned(m.netMg)}</span>
          </Stat>
          <Stat label="In rupees" className="col-span-2 sm:col-span-1">
            {rupeesSigned(goldValuePaise(m.netMg, rate))}
          </Stat>
        </div>
        <div className="card mt-3 px-4 py-2">
          <Line label="Fine of the piece (weight × touch ÷ 100)">{grams(m.fineMg)}</Line>
          <Line label="Wastage fine (weight × wastage ÷ 100)">{grams(m.wastageMg)}</Line>
          <Line label={`Total fine (${plain(touchBp)} to ${plain(touchBp + wastageBp)})`} strong>
            {grams(m.totalMg)}
          </Line>
          <Line label="Karigar ghat">− {grams(m.ghatMg)}</Line>
          <Line label="Ghat limit for this weight">{grams(m.limitMg)}</Line>
          <Line label="My gold profit" strong>
            {gramsSigned(m.netMg)}
          </Line>
        </div>
        {m.level === "red" && (
          <p className="mt-2 text-sm text-neg">
            This ghat is {m.excessMg} mg over the limit.
          </p>
        )}
        <h2 className="mt-8 mb-3 text-sm font-medium text-muted">
          Same order at other wastage
        </h2>
        <TableCard>
          <table className="table">
            <thead>
              <tr>
                <th>Wastage</th>
                <th className="num">From client</th>
                <th className="num">Wastage fine</th>
                <th className="num">Left with me</th>
                <th className="num">In rupees</th>
              </tr>
            </thead>
            <tbody>
              {options.map((x) => {
                const o = orderMath({ weightMg, touchBp, wastageBp: x }, ghatMg, ghatLimitMg);
                return (
                  <tr key={x} className={x === wastageBp ? "bg-subtle font-medium" : ""}>
                    <td>{plain(x)}%</td>
                    <td className="num">{grams(o.totalMg)}</td>
                    <td className="num">{grams(o.wastageMg)}</td>
                    <td className="num">{gramsSigned(o.netMg)}</td>
                    <td className="num">{rupeesSigned(goldValuePaise(o.netMg, rate))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      </>
    );
  }

  return (
    <>
      <div className="card grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
        {field("c-weight", "Order weight (g)", w, setW)}
        {field("c-touch", "Touch", t, setT)}
        {field("c-wastage", "Wastage (%)", wp, setWp)}
        {field("c-ghat", "Karigar ghat (mg)", g, setG, "numeric")}
        {field("c-rate", "Gold rate (₹ per 10 g)", r, setR)}
      </div>
      {result}
    </>
  );
}
