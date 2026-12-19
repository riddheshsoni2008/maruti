import { Suspense } from "react";
import { PartyForm } from "@/components/forms";
import { PartyList } from "@/components/party";
import { Loading, PageTitle } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageTitle
        title="Suppliers"
        hint="People I take stock from to show my clients. Gold and money I have to give them."
      />
      <PartyForm type="supplier" />
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <PartyList type="supplier" />
        </Suspense>
      </div>
    </>
  );
}
