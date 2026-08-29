"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { WalletButton } from "@/components/WalletButton";

/**
 * Five places to be, in the order you would use them.
 *
 * Your own things first, the floor second, reference last — so the nav reads
 * as a path through the house rather than a list of features.
 */
const NAV = [
  { href: "/trader", label: "My book" },
  { href: "/dashboard", label: "Backing" },
  { href: "/open-trades", label: "Open trades" },
  { href: "/explore", label: "Floor" },
  { href: "/profile", label: "Profile" },
] as const;

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // A menu that survives navigation would hide the page you just asked for.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-soft)] bg-[rgba(11,9,7,0.82)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[92rem] items-center gap-5 px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded px-2.5 py-1.5 text-[0.8125rem] transition-colors ${
                  active
                    ? "bg-[rgba(224,163,60,0.12)] text-brass"
                    : "text-[var(--color-ash)] hover:text-chalk"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <WalletButton />
          <button
            className="btn btn-sm px-2 md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden>{open ? "×" : "≡"}</span>
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-[var(--line-soft)] px-4 pb-3 md:hidden"
          aria-label="Main"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block border-b border-[var(--line-soft)] py-2.5 text-sm last:border-0"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/docs" className="block py-2.5 text-sm text-[var(--color-ash)]">
            How the house works
          </Link>
        </nav>
      )}
    </header>
  );
}
