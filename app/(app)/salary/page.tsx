import { Suspense } from "react";
import Link from "next/link";
import { deleteUpad } from "@/app/actions";
import { DeleteButton, SalaryForm, UpadForm } from "@/components/forms";
import { Empty, Line, Loading, MonthNav, PageTitle } from "@/components/ui";
import { getSalary } from "@/lib/data";
import { niceDate, niceMonth, rupees, rupeesSigned } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/salary">) {
  return (
    <>
      <PageTitle
        title="Salary and upad"
        hint="Monthly salary, advances (upad) and what is left to pay at month end."
      />
      <Suspense fallback={<Loading />}>
        <Salary searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Salary({
  searchParams,
}: {
  searchParams: PageProps<"/salary">["searchParams"];
}) {
  const { m } = await searchParams;
  const data = await getSalary(typeof m === "string" ? m : undefined);
  const { month, thisMonth, settings } = data;
  // a new advance goes on today when this month is open, else on the 1st
  const day = month === thisMonth ? data.today : `${month}-01`;

  if (data.karigars.length === 0) {
    return (
      <Empty>
        No karigar yet. Add one on the{" "}
        <Link href="/karigar" className="text-accent">
          Karigar
        </Link>{" "}
        page.
      </Empty>
    );
  }

  return (
    <>
      <div className="mb-3">
        <MonthNav path="/salary" month={month} thisMonth={thisMonth} />
      </div>
      <div className="space-y-4">
        {data.karigars.map((k) => {
          const upad = data.upad.filter((u) => u.karigarId === k.id);
          return (
            <section key={k.id} className="card p-4">
              <h2 className="text-base font-semibold">{k.name}</h2>
              <div className="mt-2">
                <Line label={`Salary for ${niceMonth(month)}`}>
                  {rupees(k.basePaise)}
                </Line>
                <Line label="Upad this month">− {rupees(k.upadPaise)}</Line>
                {settings.ghatPenalty && (
                  <Line label="Ghat penalty (ghat above limit × gold rate)">
                    − {rupees(k.penaltyPaise)}
                  </Line>
                )}
                <Line label="To pay at month end" strong>
                  <span className={k.payablePaise < 0 ? "text-neg" : ""}>
                    {rupeesSigned(k.payablePaise)}
                  </span>
                </Line>
                {k.payablePaise < 0 && (
                  <p className="mt-1 text-xs text-neg">
                    Upad is more than the salary. {rupees(k.payablePaise)} is to
                    be taken back from {k.name}.
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-4">
                <UpadForm karigarId={k.id} today={day} />
              </div>
              {upad.length > 0 && (
                <table className="table mt-3">
                  <tbody>
                    {upad.map((u) => (
                      <tr key={u.id}>
                        <td className="whitespace-nowrap">{niceDate(u.date)}</td>
                        <td className="num font-medium">{rupees(u.amountPaise)}</td>
                        <td className="text-muted">{u.note}</td>
                        <td className="num w-0">
                          <DeleteButton id={u.id} action={deleteUpad} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="mt-4 border-t border-border pt-4">
                <SalaryForm
                  key={`${k.basePaise}-${month}`}
                  karigarId={k.id}
                  month={month}
                  amount={k.basePaise ? String(k.basePaise / 100) : ""}
                />
                <p className="mt-2 text-xs text-muted">
                  The salary stays the same every month from the chosen month,
                  until a new one is saved.
                </p>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
