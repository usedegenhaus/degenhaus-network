"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { WalletButton } from "@/components/WalletButton";
import { CopyAddress, SocialLinks } from "@/components/CopyAddress";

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
    <header className="sticky top-0 z-40 border-b border-[var(--line-soft)] bg-[rgba(0,0,0,0.82)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[92rem] items-center gap-4 px-4 sm:px-6">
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
                    ? "bg-[rgba(0,229,122,0.12)] text-neon"
                    : "text-[var(--color-ash)] hover:text-chalk"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/*
          Everything to the right of the nav is about the token and the house
          rather than about where you are. It drops away in two steps as the
          bar narrows — the address first, since it is the widest and the mobile
          menu carries it — and the wallet button is the last thing standing.
        */}
        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden lg:flex">
            <CopyAddress />
          </span>
          <span className="hidden items-center sm:flex">
            <SocialLinks />
          </span>
          <span
            aria-hidden
            className="mx-0.5 hidden h-5 w-px bg-[var(--line-soft)] sm:block"
          />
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
        <div className="border-t border-[var(--line-soft)] px-4 pb-3 md:hidden">
          <nav aria-label="Main">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block border-b border-[var(--line-soft)] py-2.5 text-sm"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/docs"
              className="block border-b border-[var(--line-soft)] py-2.5 text-sm text-[var(--color-ash)]"
            >
              How the house works
            </Link>
          </nav>
          <div className="flex items-center gap-2 pt-3">
            <CopyAddress />
            <span className="ml-auto flex items-center">
              <SocialLinks />
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
