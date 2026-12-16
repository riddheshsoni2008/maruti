import { Suspense } from "react";
import { PartyDetail } from "@/components/party";
import { Loading } from "@/components/ui";

export default function Page({ params }: PageProps<"/karigar/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PartyDetail type="karigar" params={params} />
    </Suspense>
  );
}
