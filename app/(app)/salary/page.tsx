import { Suspense } from "react";
import Link from "next/link";
import { KarigarSalaryCard } from "@/components/party";
import { Empty, Loading, MonthNav, PageTitle } from "@/components/ui";
import { getSalary } from "@/lib/data";

export default function Page({ searchParams }: PageProps<"/salary">) {
  return (
    <>
      <PageTitle
        title="Salary and upad"
        hint="Monthly salary, advances (upad) carried forward from earlier months, and what is left to pay."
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
  const { month, thisMonth } = data;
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
        {data.karigars.map((k) => (
          <KarigarSalaryCard
            key={k.id}
            karigarId={k.id}
            name={k.name}
            month={month}
            today={day}
            salary={k}
            upadRows={data.upad.filter((u) => u.karigarId === k.id)}
          />
        ))}
      </div>
    </>
  );
}
