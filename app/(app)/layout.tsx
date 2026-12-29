import { Suspense } from "react";
import Link from "next/link";
import {
  DesktopSidebar,
  DesktopSidebarToggle,
  LockButton,
  MobileDrawer,
  MobileDrawerButton,
  SidebarLinks,
  SidebarNavFallback,
  ThemeToggle,
} from "@/components/nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh">
      <DesktopSidebar>
        <Suspense fallback={<SidebarNavFallback />}>
          <SidebarLinks />
        </Suspense>
      </DesktopSidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-border bg-bg print:hidden">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
            <Suspense fallback={<MobileDrawerButton />}>
              <MobileDrawer />
            </Suspense>
            <Link
              href="/"
              className="mr-2 shrink-0 text-[15px] font-semibold lg:hidden"
            >
              Maruti <span className="text-accent">Jewellers</span>
            </Link>

            <DesktopSidebarToggle className="header-brand-desktop -ml-1" />
            <Link
              href="/"
              className="header-brand-desktop mr-2 shrink-0 text-[15px] font-semibold"
            >
              Maruti <span className="text-accent">Jewellers</span>
            </Link>

            <div className="ml-auto flex shrink-0 items-center gap-1">
              <ThemeToggle />
              <LockButton />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
