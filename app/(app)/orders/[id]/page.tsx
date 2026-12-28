import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGhat, deleteOrder } from "@/app/actions";
import { DeleteButton, GhatForm, OrderStatusForm } from "@/components/forms";
import {
  Empty,
  GhatBar,
  Line,
  Loading,
  Notice,
  SectionTitle,
  Stat,
  TableCard,
} from "@/components/ui";
import { goldValuePaise } from "@/lib/calc";
import { getOrder } from "@/lib/data";
import { ORDER_STATUS_LABEL } from "@/lib/db";
import {
  grams,
  gramsSigned,
  niceDate,
  plain,
  rupees,
  rupeesSigned,
} from "@/lib/format";

export default function Page({ params }: PageProps<"/orders/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getOrder(id);
  if (!data) notFound();
  const { order: o, settings, ghat } = data;
  const m = o.math;

  return (
    <>
      <div className="mb-5">
        <Link href="/orders" className="text-sm text-muted hover:text-text">
          ← Orders
        </Link>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              #{o.no} {o.item}
            </h1>
            <p className="mt-1 text-sm text-muted">
              <Link href={`/clients/${o.clientId}`} className="hover:text-accent">
                {o.clientName}
              </Link>{" "}
              ·{" "}
              <Link href={`/karigar/${o.karigarId}`} className="hover:text-accent">
                {o.karigarName}
              </Link>{" "}
              · {niceDate(o.date)} · {ORDER_STATUS_LABEL[o.status]}
              {o.deliveredAt && ` on ${niceDate(o.deliveredAt)}`}
            </p>
            {o.note && <p className="mt-1 text-sm text-muted">{o.note}</p>}
          </div>
          <DeleteButton
            id={o.id}
            action={deleteOrder}
            label="Delete order"
            confirmText={`Delete order #${o.no} and its ghat entries?`}
          />
        </div>
      </div>

      {m.level !== "ok" && (
        <div className="mb-3">
          <Notice level={m.level}>
            {m.level === "red"
              ? `Ghat is over the limit by ${m.excessMg} mg.`
              : "Ghat is above 80% of the limit."}
          </Notice>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat
          label="Fine to take from client"
          className="col-span-2 border-accent/40 sm:col-span-1"
          sub={`${plain(o.touchBp)} to ${plain(o.touchBp + o.wastageBp)}`}
        >
          <span className="text-accent">{grams(m.totalMg)}</span>
        </Stat>
        <Stat label="Ghat" sub={`Limit ${m.limitMg} mg`}>
          <span className={m.level === "red" ? "text-neg" : m.level === "amber" ? "text-warn" : ""}>
            {m.ghatMg} mg
          </span>
        </Stat>
        <Stat
          label="My gold profit"
          sub={
            settings.goldRate10Paise > 0
              ? rupeesSigned(goldValuePaise(m.netMg, settings.goldRate10Paise))
              : "Set the gold rate in Settings"
          }
        >
          <span className={m.netMg < 0 ? "text-neg" : "text-pos"}>
            {gramsSigned(m.netMg)}
          </span>
        </Stat>
      </div>

      <div className="card mt-3 px-4 py-2">
        <Line label="Weight">{grams(o.weightMg)}</Line>
        <Line label={`Fine of the piece (weight × ${plain(o.touchBp)} ÷ 100)`}>
          {grams(m.fineMg)}
        </Line>
        <Line label={`Wastage fine (weight × ${plain(o.wastageBp)} ÷ 100)`}>
          {grams(m.wastageMg)}
        </Line>
        <Line label="Total fine from client" strong>
          {grams(m.totalMg)}
        </Line>
        <Line label={`Ghat limit (${settings.ghatLimitMg} mg per 100 g)`}>
          {grams(m.limitMg)}
        </Line>
        <Line label="Ghat so far">− {grams(m.ghatMg)}</Line>
        <Line label="My gold profit (wastage − ghat)" strong>
          {gramsSigned(m.netMg)}
        </Line>
        {settings.goldRate10Paise > 0 && (
          <Line label={`In rupees (${rupees(settings.goldRate10Paise)} per 10 g)`}>
            {rupeesSigned(goldValuePaise(m.netMg, settings.goldRate10Paise))}
          </Line>
        )}
      </div>

      <SectionTitle>Ghat entries</SectionTitle>
      <div className="mb-3">
        <GhatBar ghatMg={m.ghatMg} limitMg={m.limitMg} level={m.level} />
      </div>
      <GhatForm
        orderId={o.id}
        today={data.today}
        weightMg={o.weightMg}
        ghatLimitMg={settings.ghatLimitMg}
        ghatSoFarMg={m.ghatMg}
      />
      <div className="mt-3">
        {ghat.length === 0 ? (
          <Empty>No ghat entries yet.</Empty>
        ) : (
          <TableCard>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Ghat</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ghat.map((g) => (
                  <tr key={g.id}>
                    <td className="whitespace-nowrap">{niceDate(g.date)}</td>
                    <td className="num font-medium">{g.mg} mg</td>
                    <td className="text-muted">{g.note}</td>
                    <td className="num">
                      <DeleteButton id={g.id} action={deleteGhat} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
      </div>

      <SectionTitle>Status</SectionTitle>
      <OrderStatusForm
        key={`${o.status}-${o.deliveredAt}-${o.inLedger}`}
        orderId={o.id}
        status={o.status}
        deliveredAt={o.deliveredAt}
        today={data.today}
        inLedger={o.inLedger}
        ledgerText={grams(m.totalMg)}
      />
      <p className="mt-2 text-xs text-muted">
        {o.inLedger
          ? "This delivery is already in the client's gold account."
          : "Gold given to and returned by the karigar is entered on the karigar's page, as before."}
      </p>
    </>
  );
}
