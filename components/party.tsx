import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGold, deleteMoney, deleteParty, deleteUpad } from "@/app/actions";
import {
  getKarigarActiveWork,
  getKarigarSalary,
  getParty,
  listParties,
  LIST_LIMIT,
  type GoldRow,
  type KarigarSalaryBalance,
  type UpadRow,
} from "@/lib/data";
import { ORDER_STATUS_LABEL, PARTY_PATH, type Dir, type PartyType } from "@/lib/db";
import { grams, niceDate, niceMonth, rupees, touch } from "@/lib/format";
import { DeleteButton, GoldForm, MoneyForm, SalaryForm, UpadForm } from "./forms";
import {
  Balance,
  DirTag,
  Empty,
  GhatBar,
  LevelTag,
  Line,
  SectionTitle,
  Stat,
  TableCard,
} from "./ui";

/** Words for an entry going out / coming in. `first` is the usual one. */
type Words = { out: string; inn: string; first: Dir };

const WORDS: Record<
  PartyType,
  { plural: string; gold: Words; money?: Words }
> = {
  karigar: {
    plural: "Karigar",
    gold: { out: "Given", inn: "Returned", first: "out" },
  },
  client: {
    plural: "Clients",
    gold: { out: "Given", inn: "Received", first: "out" },
    money: { out: "To receive", inn: "Received", first: "out" },
  },
  // a supplier is the other way round: I take first, then give back or pay
  supplier: {
    plural: "Suppliers",
    gold: { out: "Given", inn: "Taken", first: "in" },
    money: { out: "Paid", inn: "To pay", first: "in" },
  },
};

/** The two entry types in the order they are shown: usual one first. */
function pair(w: Words) {
  const out = { value: "out" as const, label: w.out };
  const inn = { value: "in" as const, label: w.inn };
  return w.first === "out" ? [out, inn] : [inn, out];
}

export async function PartyList({ type }: { type: PartyType }) {
  const rows = await listParties(type);
  if (rows.length === 0) {
    return (
      <Empty>No {type} yet. Add the first one above.</Empty>
    );
  }
  return (
    <TableCard>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th className="num">Gold (fine)</th>
            {WORDS[type].money && <th className="num">Money</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                <Link
                  href={`${PARTY_PATH[type]}/${p.id}`}
                  className="font-medium hover:text-accent"
                >
                  {p.name}
                </Link>
              </td>
              <td className="text-muted">{p.phone || "—"}</td>
              <td className="num">
                <Balance value={p.goldMg} unit="gold" />
              </td>
              {WORDS[type].money && (
                <td className="num">
                  <Balance value={p.moneyPaise} unit="money" />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  );
}

export function GoldTable({
  rows,
  out,
  inn,
  showFine = true,
}: {
  rows: GoldRow[];
  out: string;
  inn: string;
  showFine?: boolean;
}) {
  if (rows.length === 0) return <Empty>No gold entries yet.</Empty>;
  return (
    <>
      <TableCard>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th className="num">Weight</th>
              <th className="num">Touch</th>
              {showFine && <th className="num">Fine</th>}
              <th>Note</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{niceDate(r.date)}</td>
                <td>
                  <DirTag dir={r.dir} out={out} inn={inn} />
                </td>
                <td className="num font-medium">{grams(r.weightMg)}</td>
                <td className="num text-muted">{touch(r.touchBp)}</td>
                {showFine && (
                  <td className="num font-medium">{grams(r.fineMg)}</td>
                )}
                <td className="text-muted">{r.note}</td>
                <td className="num">
                  <DeleteButton id={r.id} action={deleteGold} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
      {rows.length >= LIST_LIMIT && (
        <p className="mt-2 text-xs text-muted">
          Showing the latest {LIST_LIMIT} entries. Totals include all entries.
        </p>
      )}
    </>
  );
}

export function KarigarSalaryCard({
  karigarId,
  name,
  month,
  today,
  salary,
  upadRows,
}: {
  karigarId: string;
  name?: string;
  month: string;
  today: string;
  salary: KarigarSalaryBalance;
  upadRows: UpadRow[];
}) {
  return (
    <section className="card p-4">
      {name && <h2 className="text-base font-semibold">{name}</h2>}
      <div className={name ? "mt-2" : ""}>
        <Line label={`Salary for ${niceMonth(month)}`}>
          {rupees(salary.basePaise)}
        </Line>
        {salary.prevBalancePaise < 0 && (
          <Line label="Previous advance (upad)">
            − {rupees(salary.prevBalancePaise)}
          </Line>
        )}
        {salary.prevBalancePaise > 0 && (
          <Line label="Previous unpaid salary">
            + {rupees(salary.prevBalancePaise)}
          </Line>
        )}
        <Line label={`Upad in ${niceMonth(month)}`}>
          − {rupees(salary.upadPaise)}
        </Line>
        {salary.payablePaise > 0 ? (
          <Line label="To pay at month end" strong>
            {rupees(salary.payablePaise)}
          </Line>
        ) : salary.payablePaise === 0 ? (
          <Line label="Salary due" strong>
            <span className="text-pos">₹0 (Settled)</span>
          </Line>
        ) : (
          <Line label="Advance (upad) with karigar" strong>
            <span className="text-neg">{rupees(salary.payablePaise)}</span>
          </Line>
        )}
        {salary.payablePaise < 0 && (
          <p className="mt-1 text-xs text-neg">
            {rupees(salary.payablePaise)} paid in advance (upad)
            {name ? ` to ${name}` : ""} — no salary due.
          </p>
        )}
        {(salary.totalEarnedPaise > 0 || salary.totalUpadPaise > 0) && (
          <p className="mt-1.5 text-xs text-muted tabular-nums">
            Total salary till {niceMonth(month)}: {rupees(salary.totalEarnedPaise)} · Total
            upad / paid: {rupees(salary.totalUpadPaise)}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <UpadForm karigarId={karigarId} today={today} />
      </div>
      {upadRows.length > 0 && (
        <table className="table mt-3">
          <tbody>
            {upadRows.map((u) => (
              <tr key={u.id}>
                <td className="whitespace-nowrap">{niceDate(u.date)}</td>
                <td className="num font-medium">{rupees(u.amountPaise)}</td>
                <td className="text-muted">{u.note}</td>
                <td className="num w-0">
                  <DeleteButton id={u.id} action={deleteUpad} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-4 border-t border-border pt-4">
        <SalaryForm
          key={`${salary.basePaise}-${month}`}
          karigarId={karigarId}
          month={month}
          amount={salary.basePaise ? String(salary.basePaise / 100) : ""}
        />
        <p className="mt-2 text-xs text-muted">
          The salary stays the same every month from the chosen month, until a
          new one is saved. Previous months&apos; advance upad carries forward
          automatically.
        </p>
      </div>
    </section>
  );
}

export async function PartyDetail({
  type,
  params,
}: {
  type: PartyType;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [party, activeWork, salaryData] = await Promise.all([
    getParty(id, type),
    type === "karigar" ? getKarigarActiveWork(id) : null,
    type === "karigar" ? getKarigarSalary(id) : null,
  ]);
  if (!party) notFound();

  const { plural, gold: words, money: moneyWords } = WORDS[type];
  const [gold1, gold2] = pair(words);
  const goldTotal = { out: party.goldOut, in: party.goldIn };
  const weightTotal = { out: party.goldWeightOut, in: party.goldWeightIn };
  const moneyTotal = { out: party.moneyOut, in: party.moneyIn };
  const goldBalance = party.goldOut - party.goldIn;
  const weightBalance = party.goldWeightOut - party.goldWeightIn;
  const moneyBalance = party.moneyOut - party.moneyIn;
  const isKarigar = type === "karigar";

  return (
    <>
      <div className="mb-5">
        <Link
          href={PARTY_PATH[type]}
          className="text-sm text-muted hover:text-text"
        >
          ← {plural}
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              {party.name}
            </h1>
            {party.phone && (
              <p className="mt-1 text-sm text-muted">{party.phone}</p>
            )}
          </div>
          <DeleteButton
            id={party.id}
            action={deleteParty}
            label="Delete name"
            confirmText={`Delete ${party.name}?`}
          />
        </div>
      </div>

      {isKarigar ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label={`Gold ${gold1.label.toLowerCase()}`}>
            {grams(weightTotal[gold1.value])}
          </Stat>
          <Stat label={`Gold ${gold2.label.toLowerCase()}`}>
            {grams(weightTotal[gold2.value])}
          </Stat>
          <Stat
            label="Overall ghat / balance"
            className="col-span-2 sm:col-span-1"
            sub={
              weightBalance === 0
                ? undefined
                : weightBalance > 0
                  ? party.goldWeightIn > 0
                    ? "Overall ghat (given − returned)"
                    : "Pending with karigar"
                  : "Extra returned"
            }
          >
            {weightBalance === 0 ? (
              <span className="text-muted">Settled</span>
            ) : (
              <span className={weightBalance > 0 ? "text-accent" : "text-neg"}>
                {grams(weightBalance)}
              </span>
            )}
          </Stat>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label={`Gold ${gold1.label.toLowerCase()} (fine)`}>
            {grams(goldTotal[gold1.value])}
          </Stat>
          <Stat label={`Gold ${gold2.label.toLowerCase()} (fine)`}>
            {grams(goldTotal[gold2.value])}
          </Stat>
          <Stat label="Gold balance" className="col-span-2 sm:col-span-1">
            {goldBalance === 0 ? (
              <span className="text-muted">Settled</span>
            ) : (
              <Balance value={goldBalance} unit="gold" />
            )}
          </Stat>
        </div>
      )}

      {activeWork && (
        <>
          <SectionTitle>
            Running work &amp; ghat ({activeWork.settings.ghatLimitMg} mg per 100 g)
          </SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat
              label="Running work"
              sub={`${activeWork.stats.activeOrders} active order${activeWork.stats.activeOrders === 1 ? "" : "s"}`}
            >
              {grams(activeWork.stats.activeWeightMg)}
            </Stat>
            <Stat
              label="Allowed ghat"
              sub={`On active work only`}
            >
              {activeWork.stats.allowedGhatMg} mg
            </Stat>
            <Stat
              label="Active ghat used"
              className="col-span-2 sm:col-span-1"
              sub={
                activeWork.stats.excessMg > 0
                  ? `${activeWork.stats.excessMg} mg over limit`
                  : `${activeWork.stats.allowedGhatMg - activeWork.stats.usedGhatMg} mg remaining`
              }
            >
              <span
                className={
                  activeWork.stats.level === "red"
                    ? "text-neg"
                    : activeWork.stats.level === "amber"
                      ? "text-warn"
                      : ""
                }
              >
                {activeWork.stats.usedGhatMg} mg
              </span>
            </Stat>
          </div>
          <div className="mt-3">
            <GhatBar
              ghatMg={activeWork.stats.usedGhatMg}
              limitMg={activeWork.stats.allowedGhatMg}
              level={activeWork.stats.level}
            />
          </div>
          <p className="mt-2 text-xs text-muted">
            Calculated only on open / in-progress orders (
            {grams(activeWork.stats.activeWeightMg)} ×{" "}
            {activeWork.settings.ghatLimitMg} mg ÷ 100 g).
            {activeWork.stats.deliveredCount > 0 &&
              ` ${activeWork.stats.deliveredCount} delivered/closed order${activeWork.stats.deliveredCount === 1 ? "" : "s"} excluded.`}
          </p>
          {activeWork.orders.length > 0 && (
            <div className="mt-3">
              <TableCard label="Karigar running orders">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Status</th>
                      <th className="num">Weight</th>
                      <th className="num">Allowed ghat</th>
                      <th className="num">Used ghat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeWork.orders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <Link
                            href={`/orders/${o.id}`}
                            className="font-medium hover:text-accent"
                          >
                            #{o.no} {o.item}
                          </Link>
                          <div className="text-xs text-muted">{o.clientName}</div>
                        </td>
                        <td className="text-muted whitespace-nowrap">
                          {ORDER_STATUS_LABEL[o.status]}
                        </td>
                        <td className="num">{grams(o.weightMg)}</td>
                        <td className="num text-muted">{o.math.limitMg} mg</td>
                        <td className="num">
                          <span
                            className={
                              o.math.level === "red"
                                ? "font-medium text-neg"
                                : o.math.level === "amber"
                                  ? "font-medium text-warn"
                                  : ""
                            }
                          >
                            {o.math.ghatMg} mg
                          </span>{" "}
                          <LevelTag level={o.math.level} />
                          {o.math.processGhatMg > 0 && (
                            <div className="text-xs text-muted">
                              + {o.math.processGhatMg} mg work
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableCard>
            </div>
          )}
        </>
      )}

      <SectionTitle>Gold</SectionTitle>
      <GoldForm
        kind={type}
        partyId={party.id}
        today={party.today}
        first={gold1}
        second={gold2}
      />
      <div className="mt-3">
        <GoldTable
          rows={party.gold}
          out={words.out}
          inn={words.inn}
          showFine={!isKarigar}
        />
      </div>

      {salaryData && (
        <>
          <div className="mt-8 mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-muted">
              Salary and upad ({niceMonth(salaryData.month)})
            </h2>
            <Link
              href="/salary"
              className="text-xs text-accent hover:underline"
            >
              All karigar salary →
            </Link>
          </div>
          <KarigarSalaryCard
            karigarId={party.id}
            month={salaryData.month}
            today={salaryData.today}
            salary={salaryData}
            upadRows={salaryData.upad}
          />
        </>
      )}

      {moneyWords && (
        <>
          <SectionTitle>Money</SectionTitle>
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pair(moneyWords).map((w) => (
              <Stat key={w.value} label={`Money ${w.label.toLowerCase()} (total)`}>
                {rupees(moneyTotal[w.value])}
              </Stat>
            ))}
            <Stat label="Money balance" className="col-span-2 sm:col-span-1">
              {moneyBalance === 0 ? (
                <span className="text-muted">Settled</span>
              ) : (
                <Balance value={moneyBalance} unit="money" />
              )}
            </Stat>
          </div>
          <MoneyForm
            partyId={party.id}
            today={party.today}
            first={pair(moneyWords)[0]}
            second={pair(moneyWords)[1]}
          />
          <div className="mt-3">
            {party.money.length === 0 ? (
              <Empty>No money entries yet.</Empty>
            ) : (
              <TableCard>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th className="num">Amount</th>
                      <th>Note</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {party.money.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap">
                          {niceDate(r.date)}
                        </td>
                        <td>
                          <DirTag
                            dir={r.dir}
                            out={moneyWords.out}
                            inn={moneyWords.inn}
                          />
                        </td>
                        <td className="num font-medium">
                          {rupees(r.amountPaise)}
                        </td>
                        <td className="text-muted">{r.note}</td>
                        <td className="num">
                          <DeleteButton id={r.id} action={deleteMoney} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableCard>
            )}
          </div>
        </>
      )}
    </>
  );
}
