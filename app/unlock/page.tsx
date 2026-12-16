import type { Metadata } from "next";
import { UnlockForm } from "./unlock-form";

export const metadata: Metadata = { title: "Unlock · Maruti Jewellers" };

export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-xs">
        <h1 className="text-center text-xl font-semibold tracking-tight">
          Maruti <span className="text-accent">Jewellers</span>
        </h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">
          Enter PIN to open
        </p>
        <UnlockForm />
      </div>
    </main>
  );
}
