"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { lock } from "@/app/unlock/actions";

type NavIconId =
  | "dashboard"
  | "orders"
  | "polish"
  | "karigar"
  | "clients"
  | "suppliers"
  | "stock"
  | "expenses"
  | "salary"
  | "reports"
  | "calculator"
  | "settings";

const LINKS: { href: string; label: string; icon: NavIconId }[] = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/orders", label: "Orders", icon: "orders" },
  { href: "/polish", label: "Polish", icon: "polish" },
  { href: "/karigar", label: "Karigar", icon: "karigar" },
  { href: "/clients", label: "Clients", icon: "clients" },
  { href: "/suppliers", label: "Suppliers", icon: "suppliers" },
  { href: "/stock", label: "My Gold", icon: "stock" },
  { href: "/expenses", label: "Expenses", icon: "expenses" },
  { href: "/salary", label: "Salary", icon: "salary" },
  { href: "/reports", label: "Reports", icon: "reports" },
  { href: "/calculator", label: "Calculator", icon: "calculator" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function NavIcon({ id }: { id: NavIconId }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    className: "shrink-0",
  };
  switch (id) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "orders":
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 8h6M9 12h6M9 16h4" />
        </svg>
      );
    case "polish":
      return (
        <svg {...common}>
          <path d="M12 3l2.2 5.3L19.5 10l-5.3 2.2L12 17.5l-2.2-5.3L4.5 10l5.3-1.7z" />
          <path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
        </svg>
      );
    case "karigar":
      return (
        <svg {...common}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z" />
        </svg>
      );
    case "clients":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M17.5 14a4.5 4.5 0 0 1 4 4.5" />
        </svg>
      );
    case "suppliers":
      return (
        <svg {...common}>
          <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
          <path d="M3 7l9 4 9-4M12 11v10" />
        </svg>
      );
    case "stock":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="7" rx="7" ry="3" />
          <path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7" />
          <path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
        </svg>
      );
    case "expenses":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M3 10h18M16 14h2" />
        </svg>
      );
    case "salary":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M4 19h16M7 16v-5M12 16V7M17 16v-8" />
        </svg>
      );
    case "calculator":
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
          <circle cx="9" cy="7" r="2" fill="var(--surface)" />
          <circle cx="15" cy="12" r="2" fill="var(--surface)" />
          <circle cx="10" cy="17" r="2" fill="var(--surface)" />
        </svg>
      );
  }
}

function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function SidebarNavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-0.5 p-2.5">
      {LINKS.map((l) => {
        const active = isActivePath(pathname, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              prefetch={true}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[40px] items-center gap-2.5 rounded-lg border-l-[3px] px-3 text-sm transition-colors ${
                active
                  ? "border-accent bg-accent-soft font-medium text-accent"
                  : "border-transparent text-muted hover:bg-subtle hover:text-text"
              }`}
            >
              <NavIcon id={l.icon} />
              <span>{l.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SidebarNavFallback() {
  return (
    <ul className="space-y-0.5 p-2.5">
      {LINKS.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="flex min-h-[40px] items-center gap-2.5 rounded-lg border-l-[3px] border-transparent px-3 text-sm text-muted"
          >
            <NavIcon id={l.icon} />
            <span>{l.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SidebarIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      {open ? <path d="M16 10l-2 2 2 2" /> : <path d="M14 10l2 2-2 2" />}
    </svg>
  );
}

function MenuIcon() {
  return (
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
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function DesktopSidebarToggle({
  label = "Toggle sidebar",
  className = "hidden lg:inline-flex",
}: {
  label?: string;
  className?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () =>
      setCollapsed(root.getAttribute("data-sidebar") === "collapsed");
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ["data-sidebar"] });
    return () => obs.disconnect();
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next =
      root.getAttribute("data-sidebar") === "collapsed" ? "open" : "collapsed";
    root.setAttribute("data-sidebar", next);
    try {
      localStorage.setItem("sidebar", next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`btn-quiet h-9 w-9 p-0 ${className}`}
      aria-label={label}
      aria-expanded={!collapsed}
      aria-controls="desktop-sidebar-nav"
      title={collapsed ? "Open sidebar" : "Collapse sidebar"}
    >
      <SidebarIcon open={!collapsed} />
    </button>
  );
}

export function DesktopSidebar({ children }: { children: React.ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const syncInert = () => {
      if (!innerRef.current) return;
      innerRef.current.inert =
        root.getAttribute("data-sidebar") === "collapsed";
    };
    syncInert();
    const obs = new MutationObserver(syncInert);
    obs.observe(root, { attributes: true, attributeFilter: ["data-sidebar"] });
    return () => obs.disconnect();
  }, []);

  return (
    <aside
      id="desktop-sidebar-nav"
      className="desktop-sidebar hidden border-r border-border bg-surface lg:block print:hidden"
      aria-label="Sidebar"
    >
      <div
        ref={innerRef}
        className="desktop-sidebar-inner flex h-full flex-col"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <Link href="/" className="text-[15px] font-semibold tracking-tight">
            Maruti <span className="text-accent">Jewellers</span>
          </Link>
          <DesktopSidebarToggle label="Collapse sidebar" />
        </div>
        <nav className="flex-1 overflow-y-auto" aria-label="Primary">
          {children}
        </nav>
      </div>
    </aside>
  );
}

export function SidebarLinks() {
  return <SidebarNavList />;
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
      <MenuIcon />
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

    const mq = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (mq.matches && drawer.open) {
        drawer.close();
        setExpanded(false);
      }
    };
    mq.addEventListener("change", onResize);

    return () => {
      observer.disconnect();
      mq.removeEventListener("change", onResize);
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
        <MenuIcon />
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
              <SidebarNavList onNavigate={closeDrawer} />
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
