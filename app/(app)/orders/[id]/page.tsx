import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGhat, deleteOrder } from "@/app/actions";
import {
  DeleteButton,
  GhatForm,
  OrderStatusForm,
  ProcessGhatForm,
} from "@/components/forms";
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
  const { order: o, settings, ghat, processGhat, polish } = data;
  const m = o.math;

  return (
    <>
      <div className="mb-5">
        <Link href="/orders" className="text-sm text-muted hover:text-text">
          ← Orders
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Fine to take from client"
          className="col-span-2 border-accent/40 sm:col-span-1"
          sub={`${plain(o.touchBp)} to ${plain(o.touchBp + o.wastageBp)}`}
        >
          <span className="text-accent">{grams(m.totalMg)}</span>
        </Stat>
        <Stat label="Karigar ghat" sub={`Limit ${m.limitMg} mg`}>
          <span className={m.level === "red" ? "text-neg" : m.level === "amber" ? "text-warn" : ""}>
            {m.ghatMg} mg
          </span>
        </Stat>
        <Stat label="Work / process ghat" sub="Melting, filing, etc.">
          {m.processGhatMg} mg
        </Stat>
        <Stat
          label="My gold profit"
          className="col-span-2 sm:col-span-1"
          sub={
            settings.goldRate10Paise > 0
              ? rupeesSigned(goldValuePaise(m.netMg, settings.goldRate10Paise))
              : m.processGhatMg > 0
                ? `After ${m.ghatMg} + ${m.processGhatMg} mg ghat`
                : `After ${m.ghatMg} mg ghat`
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
        <Line label="Karigar ghat">− {grams(m.ghatMg)}</Line>
        <Line label="Work / process ghat (separate)">− {grams(m.processGhatMg)}</Line>
        <Line label="My gold profit (wastage − all ghat)" strong>
          {gramsSigned(m.netMg)}
        </Line>
        {settings.goldRate10Paise > 0 && (
          <Line label={`In rupees (${rupees(settings.goldRate10Paise)} per 10 g)`}>
            {rupeesSigned(goldValuePaise(m.netMg, settings.goldRate10Paise))}
          </Line>
        )}
      </div>

      <SectionTitle>Karigar ghat entries</SectionTitle>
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
          <Empty>No karigar ghat entries yet.</Empty>
        ) : (
          <TableCard label="Karigar ghat entries">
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

      <SectionTitle>Work / process ghat (separate)</SectionTitle>
      <p className="-mt-2 mb-3 text-xs text-muted">
        Small losses during making — e.g. sona galane par 10 mg, filing, soldering, cutting.
        These are tracked separately and do not count against the karigar&apos;s {settings.ghatLimitMg} mg / 100 g limit.
      </p>
      <ProcessGhatForm orderId={o.id} today={data.today} />
      <div className="mt-3">
        {processGhat.length === 0 ? (
          <Empty>No work / process ghat entries yet.</Empty>
        ) : (
          <TableCard label="Work and process ghat entries">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Process</th>
                  <th className="num">Ghat</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {processGhat.map((g) => (
                  <tr key={g.id}>
                    <td className="whitespace-nowrap">{niceDate(g.date)}</td>
                    <td>
                      <span className="inline-block rounded-md bg-subtle px-2 py-0.5 text-xs">
                        {g.stage || "Process"}
                      </span>
                    </td>
                    <td className="num font-medium">{g.mg} mg</td>
                    <td className="text-muted">{g.note}</td>
                    <td className="num">
                      <DeleteButton id={g.id} action={deleteGhat} />
                    </td>
                  </tr>
                ))}
                <tr className="bg-subtle font-medium">
                  <td colSpan={2}>Total work ghat</td>
                  <td className="num">{m.processGhatMg} mg</td>
                  <td colSpan={2} />
                </tr>
              </tbody>
            </table>
          </TableCard>
        )}
      </div>

      {polish.length > 0 && (
        <>
          <SectionTitle>Linked polish entries</SectionTitle>
          <TableCard label="Linked polish entries">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Sent → Target</th>
                  <th className="num">Polish ghat</th>
                  <th className="num">Return</th>
                  <th className="num">
                    {settings.goldRate10Paise > 0 ? "Net value" : "Return fine"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {polish.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/polish?m=${p.date.slice(0, 7)}`} className="hover:text-accent">
                        {niceDate(p.date)}
                      </Link>
                    </td>
                    <td className="num whitespace-nowrap">
                      {grams(p.sentWeightMg)} → {grams(p.targetWeightMg)}
                    </td>
                    <td className="num text-neg">− {p.math.ghatMg} mg</td>
                    <td className="num text-pos">{grams(p.math.effectiveReturnMg)}</td>
                    <td className="num font-medium">
                      {settings.goldRate10Paise > 0
                        ? rupeesSigned(p.math.netPaise)
                        : grams(p.math.effectiveReturnFineMg)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </>
      )}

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
