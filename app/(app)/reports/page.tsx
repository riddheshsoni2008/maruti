import { Suspense } from "react";
import { PrintButton } from "@/components/forms";
import {
  Balance,
  Line,
  Loading,
  MonthNav,
  PageTitle,
  SectionTitle,
  TableCard,
} from "@/components/ui";
import { getReports } from "@/lib/data";
import {
  grams,
  gramsSigned,
  niceMonth,
  rupees,
  rupeesSigned,
} from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/reports">) {
  return (
    <>
      <PageTitle
        title="Reports"
        hint="Month profit, client balances and karigar ghat."
        right={<PrintButton />}
      />
      <Suspense fallback={<Loading />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reports({
  searchParams,
}: {
  searchParams: PageProps<"/reports">["searchParams"];
}) {
  const { m } = await searchParams;
  const { summary: s, clients, settings, month, thisMonth } = await getReports(
    typeof m === "string" ? m : undefined,
  );

  return (
    <>
      <MonthNav path="/reports" month={month} thisMonth={thisMonth} />
      <h2 className="mt-2 hidden text-base font-semibold print:block">
        Maruti Jewellers · {niceMonth(month)}
      </h2>

      <SectionTitle>Profit in {niceMonth(month)}</SectionTitle>
      <TableCard>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Client</th>
              <th>Karigar</th>
              <th className="num">Weight</th>
              <th className="num">Wastage fine</th>
              <th className="num">Ghat</th>
              <th className="num">Net</th>
            </tr>
          </thead>
          <tbody>
            {s.orders.length === 0 && (
              <tr>
                <td colSpan={7} className="text-muted">
                  No orders in {niceMonth(month)}.
                </td>
              </tr>
            )}
            {[...s.orders].reverse().map((o) => (
              <tr key={o.id}>
                <td className="whitespace-nowrap">
                  #{o.no} {o.item}
                </td>
                <td>{o.clientName}</td>
                <td>{o.karigarName}</td>
                <td className="num">{grams(o.weightMg)}</td>
                <td className="num">{grams(o.math.wastageMg)}</td>
                <td className="num">{grams(o.math.ghatMg)}</td>
                <td className="num font-medium">{gramsSigned(o.math.netMg)}</td>
              </tr>
            ))}
            <tr className="bg-subtle font-medium">
              <td colSpan={4}>Total</td>
              <td className="num">{grams(s.gold.grossMg)}</td>
              <td className="num">{grams(s.gold.ghatMg)}</td>
              <td className="num">{gramsSigned(s.gold.netMg)}</td>
            </tr>
          </tbody>
        </table>
      </TableCard>

      <div className="card mt-3 px-4 py-2">
        {settings.goldRate10Paise > 0 && (
          <Line label={`Gold profit × ${rupees(settings.goldRate10Paise)} per 10 g`}>
            {rupeesSigned(s.goldPaise)}
          </Line>
        )}
        <Line label="Expenses">− {rupees(s.expensePaise)}</Line>
        <Line label="Karigar salary">− {rupees(s.salaryPaise)}</Line>
        {settings.goldRate10Paise > 0 ? (
          <Line label="Net profit" strong>
            <span className={s.netPaise < 0 ? "text-neg" : "text-pos"}>
              {rupeesSigned(s.netPaise)}
            </span>
          </Line>
        ) : (
          <Line label="Total cost (expenses + salary)" strong>
            {rupees(s.costPaise)}
          </Line>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        An order counts in the month it was delivered. Until it is delivered it
        counts in the month of its order date.
      </p>

      <SectionTitle>Client balances (as of today)</SectionTitle>
      <TableCard>
        <table className="table">
          <thead>
            <tr>
              <th>Client</th>
              <th className="num">Gold (fine)</th>
              <th className="num">Money</th>
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 && (
              <tr>
                <td colSpan={3} className="text-muted">
                  No clients yet.
                </td>
              </tr>
            )}
            {clients.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td className="num">
                  <Balance value={c.goldMg} unit="gold" />
                </td>
                <td className="num">
                  <Balance value={c.moneyPaise} unit="money" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>

      <SectionTitle>Karigar ghat in {niceMonth(month)}</SectionTitle>
      <TableCard>
        <table className="table">
          <thead>
            <tr>
              <th>Karigar</th>
              <th className="num">Orders</th>
              <th className="num">Weight</th>
              <th className="num">Ghat</th>
              <th className="num">Limit</th>
              <th className="num">Over limit</th>
            </tr>
          </thead>
          <tbody>
            {s.karigars.length === 0 && (
              <tr>
                <td colSpan={6} className="text-muted">
                  No karigar yet.
                </td>
              </tr>
            )}
            {s.karigars.map((k) => (
              <tr key={k.id}>
                <td>{k.name}</td>
                <td className="num">{k.orders}</td>
                <td className="num">{grams(k.weightMg)}</td>
                <td className="num">{grams(k.ghatMg)}</td>
                <td className="num">{grams(k.limitMg)}</td>
                <td className={`num ${k.excessMg > 0 ? "font-medium text-neg" : ""}`}>
                  {grams(k.excessMg)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </>
  );
}
