import { Suspense } from "react";
import { PartyDetail } from "@/components/party";
import { Loading } from "@/components/ui";

export default function Page({ params }: PageProps<"/clients/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PartyDetail type="client" params={params} />
    </Suspense>
  );
}
