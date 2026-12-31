import { Suspense } from "react";
import Link from "next/link";
import { OrderForm } from "@/components/forms";
import {
  Empty,
  GhatBar,
  LevelTag,
  Loading,
  PageTitle,
  SectionTitle,
  TableCard,
} from "@/components/ui";
import { getOrderOptions, listOrders, type OrderShow } from "@/lib/data";
import { ORDER_STATUS_LABEL } from "@/lib/db";
import { grams, gramsSigned, plain } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/orders">) {
  return (
    <>
      <PageTitle
        title="Orders"
        hint="Each order with its wastage, the karigar's ghat and my gold profit."
      />
      <Suspense fallback={<Loading />}>
        <NewOrder />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewOrder() {
  const o = await getOrderOptions();
  if (o.clients.length === 0 || o.karigars.length === 0) {
    return (
      <Empty>
        Add at least one{" "}
        <Link href="/clients" className="text-accent">
          client
        </Link>{" "}
        and one{" "}
        <Link href="/karigar" className="text-accent">
          karigar
        </Link>{" "}
        first, then orders can be added here.
      </Empty>
    );
  }
  return (
    <OrderForm
      clients={o.clients}
      karigars={o.karigars}
      today={o.today}
      wastage={plain(o.settings.wastageBp)}
      ghatLimitMg={o.settings.ghatLimitMg}
    />
  );
}

const TABS: { show: OrderShow; label: string }[] = [
  { show: "open", label: "Running" },
  { show: "done", label: "Delivered / closed" },
  { show: "all", label: "All" },
];

async function Orders({
  searchParams,
}: {
  searchParams: PageProps<"/orders">["searchParams"];
}) {
  const { s } = await searchParams;
  const show: OrderShow = s === "done" || s === "all" ? s : "open";
  const { rows } = await listOrders(show);
  return (
    <>
      <SectionTitle>Orders</SectionTitle>
      <div className="mb-3 flex gap-1">
        {TABS.map((t) => (
          <Link
            key={t.show}
            href={t.show === "open" ? "/orders" : `/orders?s=${t.show}`}
            prefetch={true}
            className={`rounded-lg px-3 py-1.5 text-sm whitespace-nowrap ${
              t.show === show
                ? "bg-accent-soft text-accent font-medium"
                : "text-muted hover:text-text hover:bg-subtle"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty>No orders here.</Empty>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 md:hidden">
            {rows.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="card block p-4 transition-colors hover:border-accent/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold">
                      #{o.no} {o.item}
                    </div>
                    <div className="text-xs text-muted">
                      {o.clientName} · {o.karigarName}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-subtle px-2 py-0.5 text-xs text-muted">
                    {ORDER_STATUS_LABEL[o.status]}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm tabular-nums">
                  <div>
                    <div className="text-xs text-muted">Weight</div>
                    <div className="font-medium">{grams(o.weightMg)}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-muted">From client</div>
                    <div className="font-medium">{grams(o.math.totalMg)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">Profit</div>
                    <div className={`font-medium ${o.math.netMg < 0 ? "text-neg" : "text-pos"}`}>
                      {gramsSigned(o.math.netMg)}
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted">
                      Ghat: {o.math.ghatMg} / {o.math.limitMg} mg
                      {o.math.processGhatMg > 0 && ` (+${o.math.processGhatMg} mg work)`}
                    </span>
                    <LevelTag level={o.math.level} />
                  </div>
                  <GhatBar
                    ghatMg={o.math.ghatMg}
                    limitMg={o.math.limitMg}
                    level={o.math.level}
                  />
                </div>
              </Link>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block">
            <TableCard label="Orders table">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Client / karigar</th>
                    <th className="num">Weight</th>
                    <th className="num">From client (fine)</th>
                    <th>Ghat</th>
                    <th className="num">My profit</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link
                          href={`/orders/${o.id}`}
                          className="font-medium whitespace-nowrap hover:text-accent"
                        >
                          #{o.no} {o.item}
                        </Link>
                      </td>
                      <td className="text-muted">
                        {o.clientName} · {o.karigarName}
                      </td>
                      <td className="num">
                        {grams(o.weightMg)}
                        <div className="text-xs text-muted">
                          {plain(o.touchBp)} + {plain(o.wastageBp)}%
                        </div>
                      </td>
                      <td className="num font-medium">{grams(o.math.totalMg)}</td>
                      <td className="min-w-40">
                        <div className="mb-1 text-xs whitespace-nowrap tabular-nums">
                          {o.math.ghatMg} / {o.math.limitMg} mg{" "}
                          <LevelTag level={o.math.level} />
                        </div>
                        <GhatBar
                          ghatMg={o.math.ghatMg}
                          limitMg={o.math.limitMg}
                          level={o.math.level}
                        />
                        {o.math.processGhatMg > 0 && (
                          <div className="mt-1 text-xs text-muted tabular-nums">
                            + {o.math.processGhatMg} mg work ghat
                          </div>
                        )}
                      </td>
                      <td className={`num font-medium ${o.math.netMg < 0 ? "text-neg" : ""}`}>
                        {gramsSigned(o.math.netMg)}
                      </td>
                      <td className="whitespace-nowrap text-muted">
                        {ORDER_STATUS_LABEL[o.status]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          </div>
        </>
      )}
    </>
  );
}
