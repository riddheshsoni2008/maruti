import { Suspense } from "react";
import Link from "next/link";
import {
  LockButton,
  MobileDrawer,
  MobileDrawerButton,
  NavLinks,
  NavLinksFallback,
  ThemeToggle,
} from "@/components/nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-border bg-bg print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <Suspense fallback={<MobileDrawerButton />}>
            <MobileDrawer />
          </Suspense>
          <Link href="/" className="mr-2 shrink-0 text-[15px] font-semibold">
            Maruti <span className="text-accent">Jewellers</span>
          </Link>
          <nav
            aria-label="Primary"
            className="hidden min-w-0 items-center gap-0.5 overflow-x-auto no-scrollbar lg:flex"
          >
            <Suspense fallback={<NavLinksFallback />}>
              <NavLinks />
            </Suspense>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <LockButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8">{children}</main>
    </>
  );
}
