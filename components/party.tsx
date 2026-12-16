import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGold, deleteMoney, deleteParty } from "@/app/actions";
import { getParty, listParties, LIST_LIMIT, type GoldRow } from "@/lib/data";
import type { PartyType } from "@/lib/db";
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

const BASE: Record<PartyType, string> = {
  karigar: "/karigar",
  client: "/clients",
};

/** Words used for gold going out / coming in, per kind of person. */
const GOLD_WORDS: Record<PartyType, { out: string; inn: string }> = {
  karigar: { out: "Given", inn: "Returned" },
  client: { out: "Given", inn: "Received" },
};

export async function PartyList({ type }: { type: PartyType }) {
  const rows = await listParties(type);
  if (rows.length === 0) {
    return (
      <Empty>
        No {type === "karigar" ? "karigar" : "client"} yet. Add the first one
        above.
      </Empty>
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
            {type === "client" && <th className="num">Money</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                <Link
                  href={`${BASE[type]}/${p.id}`}
                  className="font-medium hover:text-accent"
                >
                  {p.name}
                </Link>
              </td>
              <td className="text-muted">{p.phone || "—"}</td>
              <td className="num">
                <Balance value={p.goldMg} unit="gold" />
              </td>
              {type === "client" && (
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

  const words = GOLD_WORDS[type];
  const goldBalance = party.goldOut - party.goldIn;
  const moneyBalance = party.moneyOut - party.moneyIn;

  return (
    <>
      <div className="mb-5">
        <Link
          href={BASE[type]}
          className="text-sm text-muted hover:text-text"
        >
          ← {type === "karigar" ? "Karigar" : "Clients"}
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
        <Stat label={`Gold ${words.out.toLowerCase()} (fine)`}>
          {grams(party.goldOut)}
        </Stat>
        <Stat label={`Gold ${words.inn.toLowerCase()} (fine)`}>
          {grams(party.goldIn)}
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
        first={{ value: "out", label: words.out }}
        second={{ value: "in", label: words.inn }}
      />
      <div className="mt-3">
        <GoldTable rows={party.gold} out={words.out} inn={words.inn} />
      </div>

      {type === "client" && (
        <>
          <SectionTitle>Money</SectionTitle>
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Money to receive (total)">
              {rupees(party.moneyOut)}
            </Stat>
            <Stat label="Money received (total)">{rupees(party.moneyIn)}</Stat>
            <Stat label="Money balance" className="col-span-2 sm:col-span-1">
              {moneyBalance === 0 ? (
                <span className="text-muted">Settled</span>
              ) : (
                <Balance value={moneyBalance} unit="money" />
              )}
            </Stat>
          </div>
          <MoneyForm partyId={party.id} today={party.today} />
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
                            out="To receive"
                            inn="Received"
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
