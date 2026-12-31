import { Suspense } from "react";
import Link from "next/link";
import { deletePolish } from "@/app/actions";
import { DeleteButton } from "@/components/forms";
import { PolishForm, PolishReturnForm } from "@/components/polish";
import {
  Empty,
  Line,
  Loading,
  MonthNav,
  PageTitle,
  SectionTitle,
  Stat,
  TableCard,
} from "@/components/ui";
import { getPolishPage } from "@/lib/data";
import {
  grams,
  gramsSigned,
  niceDate,
  niceMonth,
  plain,
  rupees,
  rupeesSigned,
} from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/polish">) {
  return (
    <>
      <PageTitle
        title="Polish (Palish)"
        hint="Track extra gold removed in polish, manual polish ghat (350–400 mg or exact), and return balance."
      />
      <Suspense fallback={<Loading />}>
        <PolishContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PolishContent({
  searchParams,
}: {
  searchParams: PageProps<"/polish">["searchParams"];
}) {
  const { m } = await searchParams;
  const data = await getPolishPage(typeof m === "string" ? m : undefined);
  const { rows, totals, orderOptions, settings, month, thisMonth, today } = data;

  const hasRate = settings.goldRate10Paise > 0;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <MonthNav path="/polish" month={month} thisMonth={thisMonth} />
        {totals.pendingCount > 0 && (
          <span className="rounded-md bg-warn-soft px-2.5 py-1 text-xs font-medium text-warn">
            {totals.pendingCount} pending return
            {totals.pendingCount === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Excess removed" sub={`Sent ${grams(totals.sentWeightMg)}`}>
          {grams(totals.excessMg)}
        </Stat>
        <Stat
          label="Total polish ghat"
          sub={`Fine ${grams(totals.ghatFineMg)}`}
        >
          <span className="text-neg">{grams(totals.ghatMg)}</span>
        </Stat>
        <Stat
          label="Return from polish"
          sub={`Fine ${grams(totals.effectiveReturnFineMg)}`}
        >
          <span className="text-pos">{grams(totals.effectiveReturnMg)}</span>
        </Stat>
        {hasRate ? (
          <Stat
            label="Net recovery (value)"
            className="border-accent/40"
            sub={
              totals.chargePaise > 0
                ? `After ${rupees(totals.chargePaise)} charge`
                : `${niceMonth(month)}`
            }
          >
            <span className={totals.netPaise < 0 ? "text-neg" : "text-accent"}>
              {rupeesSigned(totals.netPaise)}
            </span>
          </Stat>
        ) : (
          <Stat
            label="Polish charge"
            className="border-accent/40"
            sub={`${rows.length} entr${rows.length === 1 ? "y" : "ies"} in ${niceMonth(month)}`}
          >
            {rupees(totals.chargePaise)}
          </Stat>
        )}
      </div>

      {orderOptions.length === 0 ? (
        <Empty>
          Add an{" "}
          <Link href="/orders" className="text-accent hover:underline">
            order
          </Link>{" "}
          first, then polish entries can be added here.
        </Empty>
      ) : (
        <PolishForm
          orderOptions={orderOptions}
          today={today}
          goldRate10Paise={settings.goldRate10Paise}
        />
      )}

      <SectionTitle>Polish entries in {niceMonth(month)}</SectionTitle>

      {rows.length === 0 ? (
        <Empty>
          No polish entries in {niceMonth(month)}. Enter a batch above — for example 103 g sent, 100 g target, 350 mg ghat.
        </Empty>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 md:hidden">
            {rows.map((r) => (
              <article key={r.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{r.item}</h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs ${
                          r.math.settled
                            ? "bg-subtle text-pos"
                            : "bg-warn-soft text-warn"
                        }`}
                      >
                        {r.math.settled ? "Received" : "Pending"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {niceDate(r.date)}
                      {r.polisher && ` · ${r.polisher}`}
                      {r.orderId && r.orderLabel && (
                        <>
                          {" · "}
                          <Link
                            href={`/orders/${r.orderId}`}
                            className="text-accent hover:underline"
                          >
                            {r.orderLabel}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                  <DeleteButton id={r.id} action={deletePolish} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm tabular-nums">
                  <div>
                    <div className="text-xs text-muted">Sent → Target</div>
                    <div className="font-medium">
                      {grams(r.sentWeightMg)} → {grams(r.targetWeightMg)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">Excess ({plain(r.touchBp)}%)</div>
                    <div className="font-medium">{grams(r.math.excessMg)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted">
                      Polish ghat ({r.ghatMode === "per100" ? `${r.ghatValueMg} mg/100g` : "flat"})
                    </div>
                    <div className="text-neg">− {r.math.ghatMg} mg</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">
                      {r.math.settled ? "Actual return" : "Expected return"}
                    </div>
                    <div className="font-medium text-pos">
                      {grams(r.math.effectiveReturnMg)}
                    </div>
                  </div>
                </div>

                {r.math.varianceMg !== null && r.math.varianceMg !== 0 && (
                  <p
                    className={`mt-2 text-xs tabular-nums ${
                      r.math.varianceMg < 0 ? "text-neg" : "text-pos"
                    }`}
                  >
                    Variance: {gramsSigned(r.math.varianceMg)} (
                    {r.math.varianceMg > 0 ? "+" : ""}
                    {r.math.varianceMg} mg) vs expected {grams(r.math.expectedReturnMg)}
                  </p>
                )}

                <div className="mt-3 border-t border-border pt-3">
                  {hasRate ? (
                    <Line label="Net value (after ghat & charge)" strong>
                      <span className={r.math.netPaise < 0 ? "text-neg" : "text-pos"}>
                        {rupeesSigned(r.math.netPaise)}
                      </span>
                    </Line>
                  ) : (
                    <Line label="Return fine" strong>
                      <span className="text-pos">
                        {grams(r.math.effectiveReturnFineMg)}
                      </span>
                    </Line>
                  )}
                  {r.chargePaise > 0 && (
                    <p className="text-xs text-muted">
                      Polish charge: {rupees(r.chargePaise)}
                    </p>
                  )}
                  {r.note && (
                    <p className="mt-1 text-xs text-muted">{r.note}</p>
                  )}
                </div>

                {!r.math.settled && (
                  <div className="mt-3 border-t border-border pt-3">
                    <div className="label mb-1">Mark gold returned from polish wala</div>
                    <PolishReturnForm polishId={r.id} initialWeight="" />
                  </div>
                )}
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block">
            <TableCard label="Polish entries table">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date / Item</th>
                    <th>Polisher</th>
                    <th className="num">Sent → Target</th>
                    <th className="num">Excess</th>
                    <th className="num">Polish ghat</th>
                    <th className="num">Return</th>
                    <th className="num">Charge</th>
                    <th className="num">{hasRate ? "Net recovery" : "Return fine"}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="font-medium whitespace-nowrap">
                          {r.item}
                          {r.orderId && r.orderLabel && (
                            <Link
                              href={`/orders/${r.orderId}`}
                              className="ml-1.5 text-xs font-normal text-accent hover:underline"
                            >
                              {r.orderLabel}
                            </Link>
                          )}
                        </div>
                        <div className="text-xs text-muted">
                          {niceDate(r.date)} · {plain(r.touchBp)}%
                          {r.note && ` · ${r.note}`}
                        </div>
                      </td>
                      <td className="text-muted">
                        {r.polisher || "—"}
                      </td>
                      <td className="num whitespace-nowrap">
                        {grams(r.sentWeightMg)} → {grams(r.targetWeightMg)}
                      </td>
                      <td className="num">
                        {grams(r.math.excessMg)}
                        <div className="text-xs text-muted">
                          fine {grams(r.math.excessFineMg)}
                        </div>
                      </td>
                      <td className="num">
                        <span className="text-neg">− {r.math.ghatMg} mg</span>
                        <div className="text-xs text-muted">
                          {r.ghatMode === "per100"
                            ? `${r.ghatValueMg} mg/100g`
                            : "flat"}
                        </div>
                      </td>
                      <td className="num">
                        <div className="font-medium text-pos">
                          {grams(r.math.effectiveReturnMg)}
                        </div>
                        {r.math.settled ? (
                          <div
                            className={`text-xs ${
                              r.math.varianceMg && r.math.varianceMg < 0
                                ? "text-neg"
                                : "text-muted"
                            }`}
                          >
                            Received
                            {r.math.varianceMg
                              ? ` (${r.math.varianceMg > 0 ? "+" : ""}${r.math.varianceMg} mg)`
                              : ""}
                          </div>
                        ) : (
                          <div className="mt-1 flex justify-end">
                            <PolishReturnForm polishId={r.id} initialWeight="" />
                          </div>
                        )}
                      </td>
                      <td className="num text-muted">
                        {r.chargePaise > 0 ? rupees(r.chargePaise) : "—"}
                      </td>
                      <td className="num font-medium">
                        {hasRate ? (
                          <>
                            <span className={r.math.netPaise < 0 ? "text-neg" : "text-pos"}>
                              {rupeesSigned(r.math.netPaise)}
                            </span>
                            <div className="text-xs font-normal text-muted">
                              fine {grams(r.math.effectiveReturnFineMg)}
                            </div>
                          </>
                        ) : (
                          <span className="text-pos">
                            {grams(r.math.effectiveReturnFineMg)}
                          </span>
                        )}
                      </td>
                      <td className="num">
                        <DeleteButton id={r.id} action={deletePolish} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          </div>

          <div className="card mt-4 px-4 py-2">
            <Line label="Total sent weight">{grams(totals.sentWeightMg)}</Line>
            <Line label="Total target weight">{grams(totals.targetWeightMg)}</Line>
            <Line label="Total excess removed">{grams(totals.excessMg)}</Line>
            <Line label="Total polish ghat">
              − {grams(totals.ghatMg)}{" "}
              <span className="text-xs text-muted">
                (fine {grams(totals.ghatFineMg)}
                {settings.goldRate10Paise > 0 && ` · ${rupees(totals.ghatLossPaise)}`})
              </span>
            </Line>
            <Line label="Total expected return">{grams(totals.expectedReturnMg)}</Line>
            <Line label="Total effective return (fine)">
              {grams(totals.effectiveReturnFineMg)}
            </Line>
            {settings.goldRate10Paise > 0 && (
              <>
                <Line label="Recovered gold value">
                  {rupees(totals.recoveryPaise)}
                </Line>
                {totals.chargePaise > 0 && (
                  <Line label="Total polish charges">
                    − {rupees(totals.chargePaise)}
                  </Line>
                )}
                <Line label={`Net recovery in ${niceMonth(month)}`} strong>
                  <span className={totals.netPaise < 0 ? "text-neg" : "text-pos"}>
                    {rupeesSigned(totals.netPaise)}
                  </span>
                </Line>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
