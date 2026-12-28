import { Suspense } from "react";
import { SettingsForm } from "@/components/forms";
import { Loading, PageTitle } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { plain } from "@/lib/format";

export default function Page() {
  return (
    <>
      <PageTitle
        title="Settings"
        hint="Today's gold rate and the defaults used for orders."
      />
      <Suspense fallback={<Loading />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const s = await getSettings();
  return (
    <>
      <SettingsForm
        goldRate={s.goldRate10Paise ? String(s.goldRate10Paise / 100) : ""}
        wastage={plain(s.wastageBp)}
        ghatLimit={String(s.ghatLimitMg)}
        ghatPenalty={s.ghatPenalty}
      />
      <p className="mt-3 text-xs text-muted">
        The gold rate is for 10 grams. Rupee profit everywhere uses this rate,
        so change it when the market rate changes. The ghat limit applies to
        every order: 800 means 800 mg allowed on each 100 g of order weight.
      </p>
    </>
  );
}
