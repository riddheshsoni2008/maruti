import { Suspense } from "react";
import Link from "next/link";
import { deleteExpense } from "@/app/actions";
import { DeleteButton, ExpenseForm } from "@/components/forms";
import { Empty, Loading, PageTitle, Stat, TableCard } from "@/components/ui";
import { getExpenses, type ExpenseRow } from "@/lib/data";
import { niceDate, niceMonth, rupees } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/expenses">) {
  return (
    <>
      <PageTitle title="Expenses" hint="Daily expenses, month by month." />
      <Suspense fallback={<Loading />}>
        <Expenses searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

async function Expenses({
  searchParams,
}: {
  searchParams: PageProps<"/expenses">["searchParams"];
}) {
  const { m } = await searchParams;
  const data = await getExpenses(typeof m === "string" ? m : undefined);
  const { month: ym, thisMonth } = data;

  // group rows by day, newest day first
  const days: { date: string; total: number; rows: ExpenseRow[] }[] = [];
  for (const row of data.rows) {
    let day = days[days.length - 1];
    if (!day || day.date !== row.date) {
      day = { date: row.date, total: 0, rows: [] };
      days.push(day);
    }
    day.rows.push(row);
    day.total += row.amountPaise;
  }
  const todayTotal = days.find((d) => d.date === data.today)?.total ?? 0;

  return (
    <>
      <ExpenseForm today={data.today} />

      <div className="mt-6 mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Link
            href={`/expenses?m=${shiftMonth(ym, -1)}`}
            className="btn-quiet"
            aria-label="Previous month"
          >
            ←
          </Link>
          <span className="min-w-24 text-center text-sm font-medium">
            {niceMonth(ym)}
          </span>
          {ym < thisMonth ? (
            <Link
              href={`/expenses?m=${shiftMonth(ym, 1)}`}
              className="btn-quiet"
              aria-label="Next month"
            >
              →
            </Link>
          ) : (
            <span className="w-8" />
          )}
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3">
        {ym === thisMonth && <Stat label="Today">{rupees(todayTotal)}</Stat>}
        <Stat
          label={`Total ${niceMonth(ym)}`}
          className={ym === thisMonth ? "" : "col-span-2"}
        >
          {rupees(data.total)}
        </Stat>
      </div>

      {days.length === 0 ? (
        <Empty>No expenses in {niceMonth(ym)}.</Empty>
      ) : (
        <TableCard>
          <table className="table">
            <tbody>
              {days.map((day) => (
                <DayRows key={day.date} day={day} />
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}

function DayRows({
  day,
}: {
  day: { date: string; total: number; rows: ExpenseRow[] };
}) {
  return (
    <>
      <tr className="bg-subtle">
        <td className="text-xs font-medium text-muted">{niceDate(day.date)}</td>
        <td className="num text-xs font-medium text-muted">
          {rupees(day.total)}
        </td>
        <td />
      </tr>
      {day.rows.map((r) => (
        <tr key={r.id}>
          <td>{r.title}</td>
          <td className="num font-medium">{rupees(r.amountPaise)}</td>
          <td className="num w-0">
            <DeleteButton id={r.id} action={deleteExpense} />
          </td>
        </tr>
      ))}
    </>
  );
}
