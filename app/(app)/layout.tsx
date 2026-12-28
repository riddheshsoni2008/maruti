import { Suspense } from "react";
import Link from "next/link";
import {
  LockButton,
  NavLinks,
  NavLinksFallback,
  ThemeToggle,
} from "@/components/nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-border bg-bg print:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 pt-3 sm:h-14 sm:pt-0">
          <Link href="/" className="mr-2 text-[15px] font-semibold">
            Maruti <span className="text-accent">Jewellers</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            <Suspense fallback={<NavLinksFallback />}>
              <NavLinks />
            </Suspense>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <LockButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl items-center gap-1 no-scrollbar overflow-x-auto px-3 py-2 sm:hidden">
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">{children}</main>
    </>
  );
}
