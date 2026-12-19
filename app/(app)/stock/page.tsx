import { Suspense } from "react";
import { GoldForm } from "@/components/forms";
import { GoldTable } from "@/components/party";
import { Loading, PageTitle, SectionTitle, Stat } from "@/components/ui";
import { getStock } from "@/lib/data";
import { grams } from "@/lib/format";

export default function Page() {
  return (
    <>
      <PageTitle
        title="My Gold"
        hint="Gold with me right now = all gold that came in minus all gold that went out."
      />
      <Suspense fallback={<Loading />}>
        <Stock />
      </Suspense>
    </>
  );
}

async function Stock() {
  const s = await getStock();
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Gold with me (fine)" className="border-accent/40">
          <span className="text-accent">
            {s.fineMg < 0 ? "-" : ""}
            {grams(s.fineMg)}
          </span>
        </Stat>
        <Stat label="Gross weight">
          {s.weightMg < 0 ? "-" : ""}
          {grams(s.weightMg)}
        </Stat>
      </div>

      <SectionTitle>
        My own gold (opening stock, bought, sold) — not linked to any karigar,
        client or supplier
      </SectionTitle>
      <GoldForm
        kind="stock"
        today={s.today}
        first={{ value: "in", label: "Added" }}
        second={{ value: "out", label: "Removed" }}
      />
      <div className="mt-3">
        <GoldTable rows={s.entries} out="Removed" inn="Added" />
      </div>
    </>
  );
}
