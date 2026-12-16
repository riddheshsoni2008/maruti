import { Suspense } from "react";
import { PartyForm } from "@/components/forms";
import { PartyList } from "@/components/party";
import { Loading, PageTitle } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageTitle title="Clients" hint="Gold and money to receive from or pay to each client." />
      <PartyForm type="client" />
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <PartyList type="client" />
        </Suspense>
      </div>
    </>
  );
}
