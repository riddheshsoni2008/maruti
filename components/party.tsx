import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGold, deleteMoney, deleteParty } from "@/app/actions";
import { getParty, listParties, LIST_LIMIT, type GoldRow } from "@/lib/data";
import { PARTY_PATH, type Dir, type PartyType } from "@/lib/db";
import { grams, niceDate, rupees, touch } from "@/lib/format";
import { DeleteButton, GoldForm, MoneyForm } from "./forms";
import {
  Balance,
  DirTag,
  Empty,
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
}: {
  rows: GoldRow[];
  out: string;
  inn: string;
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
              <th className="num">Fine</th>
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
                <td className="num">{grams(r.weightMg)}</td>
                <td className="num text-muted">{touch(r.touchBp)}</td>
                <td className="num font-medium">{grams(r.fineMg)}</td>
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

export async function PartyDetail({
  type,
  params,
}: {
  type: PartyType;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const party = await getParty(id, type);
  if (!party) notFound();

  const { plural, gold: words, money: moneyWords } = WORDS[type];
  const [gold1, gold2] = pair(words);
  const goldTotal = { out: party.goldOut, in: party.goldIn };
  const moneyTotal = { out: party.moneyOut, in: party.moneyIn };
  const goldBalance = party.goldOut - party.goldIn;
  const moneyBalance = party.moneyOut - party.moneyIn;

  return (
    <>
      <div className="mb-5">
        <Link
          href={PARTY_PATH[type]}
          className="text-sm text-muted hover:text-text"
        >
          ← {plural}
        </Link>
        <div className="mt-2 flex items-center justify-between gap-3">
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

      <SectionTitle>Gold</SectionTitle>
      <GoldForm
        kind={type}
        partyId={party.id}
        today={party.today}
        first={gold1}
        second={gold2}
      />
      <div className="mt-3">
        <GoldTable rows={party.gold} out={words.out} inn={words.inn} />
      </div>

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
