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
        <TableCard>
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
                  <td className="min-w-36">
                    <div className="mb-1 text-xs whitespace-nowrap tabular-nums">
                      {o.math.ghatMg} / {o.math.limitMg} mg{" "}
                      <LevelTag level={o.math.level} />
                    </div>
                    <GhatBar
                      ghatMg={o.math.ghatMg}
                      limitMg={o.math.limitMg}
                      level={o.math.level}
                    />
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
      )}
    </>
  );
}
