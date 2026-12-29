"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { lock } from "@/app/unlock/actions";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/orders", label: "Orders" },
  { href: "/polish", label: "Polish" },
  { href: "/karigar", label: "Karigar" },
  { href: "/clients", label: "Clients" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/stock", label: "My Gold" },
  { href: "/expenses", label: "Expenses" },
  { href: "/salary", label: "Salary" },
  { href: "/reports", label: "Reports" },
  { href: "/calculator", label: "Calculator" },
  { href: "/settings", label: "Settings" },
];

function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {LINKS.map((l) => {
        const active = isActivePath(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors ${
              active
                ? "bg-accent-soft text-accent font-medium ring-1 ring-accent/25"
                : "text-muted hover:text-text hover:bg-subtle"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

/** Same links without the active highlight, shown while the path is unknown. */
export function NavLinksFallback() {
  return (
    <>
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="rounded-lg px-2.5 py-1.5 text-sm whitespace-nowrap text-muted"
        >
          {l.label}
        </Link>
      ))}
    </>
  );
}

function DrawerNavList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1 p-3">
      {LINKS.map((l) => {
        const active = isActivePath(pathname, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[44px] items-center rounded-lg border-l-[3px] px-3 text-[15px] transition-colors ${
                active
                  ? "border-accent bg-accent-soft font-medium text-accent"
                  : "border-transparent text-text hover:bg-subtle"
              }`}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileDrawerButton() {
  return (
    <button
      type="button"
      className="btn-quiet -ml-2 h-10 w-10 p-0 lg:hidden"
      aria-label="Open menu"
      aria-expanded="false"
      disabled
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </svg>
    </button>
  );
}

export function MobileDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);

  const openDrawer = useCallback(async () => {
    const drawer = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller || drawer.open) return;

    drawer.showModal();
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, []);

  const closeDrawer = useCallback(() => {
    const drawer = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller || !drawer.open) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }, []);

  useEffect(() => {
    const drawer = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 1);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setExpanded(false);
        }
        if (entry.intersectionRatio >= 0.99) {
          setExpanded(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] },
    );
    observer.observe(sheet);

    const onScrollFallback = () => {
      const width = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
      drawer.style.setProperty("--drawer-backdrop", String(ratio));
    };

    const needsScrollFallback = !CSS.supports("animation-timeline: scroll()");
    if (needsScrollFallback) {
      scroller.addEventListener("scroll", onScrollFallback, { passive: true });
    }

    return () => {
      observer.disconnect();
      if (needsScrollFallback) {
        scroller.removeEventListener("scroll", onScrollFallback);
      }
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={openDrawer}
        className="btn-quiet -ml-2 h-10 w-10 p-0 lg:hidden"
        aria-label="Open menu"
        aria-expanded={expanded}
        aria-controls="mobile-nav-drawer"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        className="drawer lg:hidden"
        aria-label="Navigation menu"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
        onCancel={(e) => {
          if (e.cancelable) {
            e.preventDefault();
            closeDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="drawer-scroller">
          <nav
            ref={sheetRef}
            className="drawer-sheet"
            aria-label="Mobile navigation"
          >
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <Link
                href="/"
                onClick={closeDrawer}
                className="text-[15px] font-semibold"
              >
                Maruti <span className="text-accent">Jewellers</span>
              </Link>
              <button
                type="button"
                onClick={closeDrawer}
                autoFocus
                className="btn-quiet h-10 w-10 p-0"
                aria-label="Close menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12" />
                  <path d="M18 6l-12 12" />
                </svg>
              </button>
            </div>

            <div className="overflow-y-auto">
              <DrawerNavList onNavigate={closeDrawer} />
            </div>

            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <ThemeToggle />
              <LockButton />
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-quiet"
      aria-label="Switch light / dark mode"
      title="Light / dark mode"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18" />
        <path d="M12 7a5 5 0 0 1 0 10z" fill="currentColor" />
      </svg>
    </button>
  );
}

export function LockButton() {
  return (
    <form action={lock}>
      <button type="submit" className="btn-quiet" title="Lock the app">
        Lock
      </button>
    </form>
  );
}
