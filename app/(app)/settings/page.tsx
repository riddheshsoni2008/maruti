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
        hint="Karigar ghat limit and default order wastage."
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
      />
      <p className="mt-3 text-xs text-muted">
        The ghat limit is for each karigar on every order: 800 means 800 mg
        allowed per 100 g of order weight. Gold rate is optional — leave 0 for
        pure gold-to-gold accounting.
      </p>
    </>
  );
}
