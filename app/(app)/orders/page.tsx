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
import { grams, niceDate, plain } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/orders">) {
  return (
    <>
      <PageTitle
        title="Orders"
        hint="Client, karigar, item, weight, touch, dates and karigar ghat."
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
                    <div className="text-xs text-muted">Touch</div>
                    <div className="font-medium">{plain(o.touchBp)}%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">
                      {o.deliveredAt ? "Delivered" : o.dueDate ? "Delivery" : "Order date"}
                    </div>
                    <div className="font-medium">
                      {niceDate(o.deliveredAt || o.dueDate || o.date)}
                    </div>
                  </div>
                </div>
                {(o.deliveredAt || o.dueDate) && (
                  <p className="mt-1.5 text-xs text-muted">
                    Order: {niceDate(o.date)}
                  </p>
                )}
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
                    <th className="num">Touch</th>
                    <th>Dates</th>
                    <th>Ghat</th>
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
                      <td className="num font-medium">{grams(o.weightMg)}</td>
                      <td className="num text-muted">{plain(o.touchBp)}%</td>
                      <td className="text-xs whitespace-nowrap">
                        <div>Order: {niceDate(o.date)}</div>
                        {(o.deliveredAt || o.dueDate) && (
                          <div className="text-muted">
                            {o.deliveredAt ? "Delivered" : "Delivery"}:{" "}
                            {niceDate(o.deliveredAt || o.dueDate!)}
                          </div>
                        )}
                      </td>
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
