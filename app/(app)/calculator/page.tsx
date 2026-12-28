import { Suspense } from "react";
import { Calculator } from "@/components/calculator";
import { Loading, PageTitle } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { plain } from "@/lib/format";

export default function Page() {
  return (
    <>
      <PageTitle
        title="Profit calculator"
        hint="Change the numbers to see what is left with you. Nothing here is saved."
      />
      <Suspense fallback={<Loading />}>
        <Defaults />
      </Suspense>
    </>
  );
}

async function Defaults() {
  const s = await getSettings();
  return (
    <Calculator
      wastage={plain(s.wastageBp)}
      ghatLimitMg={s.ghatLimitMg}
      goldRate={s.goldRate10Paise ? String(s.goldRate10Paise / 100) : ""}
    />
  );
}
