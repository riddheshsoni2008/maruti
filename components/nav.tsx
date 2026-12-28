"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { lock } from "@/app/unlock/actions";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/orders", label: "Orders" },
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

export function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {LINKS.map((l) => {
        const active =
          l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-1.5 text-sm whitespace-nowrap ${
              active
                ? "bg-accent-soft text-accent font-medium"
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
          className="rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-muted"
        >
          {l.label}
        </Link>
      ))}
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
