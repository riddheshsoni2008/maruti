import { Suspense } from "react";
import Link from "next/link";
import { getDashboard } from "@/lib/data";
import { PARTY_LABEL, PARTY_PATH } from "@/lib/db";
import {
  grams,
  gramsSigned,
  niceMonth,
  rupees,
  rupeesSigned,
} from "@/lib/format";
import {
  Balance,
  Empty,
  Line,
  Loading,
  Notice,
  PageTitle,
  SectionTitle,
  Stat,
  TableCard,
} from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageTitle title="Dashboard" />
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

/** Shows "x to receive" and, only when there is any, "y to pay". */
function LenaDena({
  lena,
  dena,
  unit,
}: {
  lena: number;
  dena: number;
  unit: "gold" | "money";
}) {
  const show = (v: number) => (unit === "gold" ? grams(v) : rupees(v));
  if (lena === 0 && dena === 0) {
    return <span className="text-muted">Settled</span>;
  }
  return (
    <div className="space-y-0.5">
      {lena > 0 && (
        <div className="text-pos">
          {show(lena)}
          <span className="ml-1.5 text-xs font-normal">to receive</span>
        </div>
      )}
      {dena > 0 && (
        <div className="text-neg">
          {show(dena)}
          <span className="ml-1.5 text-xs font-normal">to pay</span>
        </div>
      )}
    </div>
  );
}

async function Dashboard() {
  const d = await getDashboard();
  const p = d.profit;
  return (
    <>
      {(d.warnings.length > 0 || d.settings.goldRate10Paise === 0) && (
        <div className="mb-4 space-y-2">
          {d.warnings.map((o) => (
            <Notice key={o.id} level={o.math.level === "red" ? "red" : "amber"}>
              <Link href={`/orders/${o.id}`} className="font-medium hover:underline">
                Order #{o.no} {o.item}
              </Link>{" "}
              ({o.karigarName}): ghat {o.math.ghatMg} mg of {o.math.limitMg} mg.{" "}
              {o.math.level === "red"
                ? `Over the limit by ${o.math.excessMg} mg.`
                : "Near the limit."}
            </Notice>
          ))}
          {d.settings.goldRate10Paise === 0 && (
            <Notice level="info">
              Set today&apos;s gold rate in{" "}
              <Link href="/settings" className="font-medium text-accent hover:underline">
                Settings
              </Link>{" "}
              to see the profit in rupees.
            </Notice>
          )}
        </div>
      )}

      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label={`Gold profit ${niceMonth(d.month)}`}
          className="border-accent/40"
        >
          <span className="text-accent">{gramsSigned(p.gold.netMg)}</span>
        </Stat>
        <Stat label="Net profit in rupees">
          <span className={p.netPaise < 0 ? "text-neg" : ""}>
            {rupeesSigned(p.netPaise)}
          </span>
        </Stat>
        <Stat label="Total cost this month" sub="Expenses + salary">
          {rupees(p.costPaise)}
        </Stat>
        <Stat label="Running orders">
          <Link href="/orders" className="hover:text-accent">
            {d.openOrders}
          </Link>
        </Stat>
      </div>
      <div className="card mb-6 px-4 py-2">
        <Line label={`Wastage fine (${p.orders.length} orders)`}>
          {grams(p.gold.grossMg)}
        </Line>
        <Line label="Karigar ghat">− {grams(p.gold.ghatMg)}</Line>
        <Line label="Gold profit" strong>
          {gramsSigned(p.gold.netMg)}
        </Line>
        <Line label={`Gold profit × ${rupees(d.settings.goldRate10Paise)} per 10 g`}>
          {rupeesSigned(p.goldPaise)}
        </Line>
        <Line label="Expenses">− {rupees(p.expensePaise)}</Line>
        <Line label="Karigar salary">− {rupees(p.salaryPaise)}</Line>
        {p.penaltyPaise > 0 && (
          <Line label="Ghat penalty cut from salary">+ {rupees(p.penaltyPaise)}</Line>
        )}
        <Line label="Net profit" strong>
          <span className={p.netPaise < 0 ? "text-neg" : "text-pos"}>
            {rupeesSigned(p.netPaise)}
          </span>
        </Line>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat
          label="Gold with me (fine)"
          className="col-span-2 border-accent/40 sm:col-span-2"
          sub={`Gross weight ${d.stock.weightMg < 0 ? "-" : ""}${grams(d.stock.weightMg)}`}
        >
          <span className="text-2xl text-accent">
            {d.stock.fineMg < 0 ? "-" : ""}
            {grams(d.stock.fineMg)}
          </span>
        </Stat>
        <Stat
          label="Expenses today"
          className="col-span-2 sm:col-span-1"
          sub={`${niceMonth(d.month)}: ${rupees(d.monthExpense)}`}
        >
          {rupees(d.todayExpense)}
        </Stat>
        <Stat label="Gold with karigar">
          <LenaDena
            lena={d.karigarGoldLena}
            dena={d.karigarGoldDena}
            unit="gold"
          />
        </Stat>
        <Stat label="Client gold">
          <LenaDena
            lena={d.clientGoldLena}
            dena={d.clientGoldDena}
            unit="gold"
          />
        </Stat>
        <Stat label="Client money" className="col-span-2 sm:col-span-1">
          <LenaDena lena={d.moneyLena} dena={d.moneyDena} unit="money" />
        </Stat>
        <Stat label="Supplier gold">
          <LenaDena
            lena={d.supplierGoldLena}
            dena={d.supplierGoldDena}
            unit="gold"
          />
        </Stat>
        <Stat label="Supplier money">
          <LenaDena
            lena={d.supplierMoneyLena}
            dena={d.supplierMoneyDena}
            unit="money"
          />
        </Stat>
      </div>

      <SectionTitle>Pending dues</SectionTitle>
      {d.dues.length === 0 ? (
        <Empty>Nothing pending. All accounts are settled.</Empty>
      ) : (
        <TableCard>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th className="num">Gold (fine)</th>
                <th className="num">Money</th>
              </tr>
            </thead>
            <tbody>
              {d.dues.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link
                      href={`${PARTY_PATH[p.type]}/${p.id}`}
                      className="font-medium hover:text-accent"
                    >
                      {p.name}
                    </Link>
                  </td>
                  <td className="text-muted">{PARTY_LABEL[p.type]}</td>
                  <td className="num">
                    <Balance value={p.goldMg} unit="gold" />
                  </td>
                  <td className="num">
                    <Balance value={p.moneyPaise} unit="money" />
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
