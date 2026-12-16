import { Suspense } from "react";
import { PartyForm } from "@/components/forms";
import { PartyList } from "@/components/party";
import { Loading, PageTitle } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageTitle title="Karigar" hint="Gold given to each karigar and gold returned." />
      <PartyForm type="karigar" />
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <PartyList type="karigar" />
        </Suspense>
      </div>
    </>
  );
}
