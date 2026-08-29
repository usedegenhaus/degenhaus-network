"use client";

/**
 * Your account.
 *
 * The address you signed in with, your balance, what you have done lately, and
 * the way out. Nothing here is a setting, because the house does not hold
 * anything of yours to configure.
 */

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Empty } from "@/components/Empty";
import { Stat } from "@/components/Stat";
import { PaperNote } from "@/components/SignedAction";
import { brand } from "@/config/brand";
import { token } from "@/config/token";
import { SOL_USD } from "@/data/floor";
import { explorerUrl } from "@/config/chains";
import { useWallet } from "@/lib/wallet";
import { money, since, sol, solSigned } from "@/lib/format";
import type { DeskEntry } from "@/lib/desk";

const ENTRY_LABEL: Record<DeskEntry["kind"], string> = {
  "open-book": "Opened",
  back: "Backed",
  withdraw: "Withdrew from",
  bank: "Banked from",
  compound: "Compounded in",
  buy: "Bought",
  sell: "Sold",
  "fund-book": "Funded",
  "pull-book": "Pulled from",
};

export default function ProfilePage() {
  const {
    connected,
    ready,
    deskLoading,
    desk,
    address,
    wallet,
    family,
    chainId,
    chainLabel,
    disconnect,
    openModal,
  } = useWallet();
  const [copied, setCopied] = useState(false);
  const now = Date.now();

  const copy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked. The address is on screen in full either way.
    }
  };

  return (
    <div className="mx-auto max-w-[52rem] px-4 py-8 sm:px-6">
      <p className="eyebrow">Account</p>
      <h1 className="display mt-1 mb-5 text-3xl">Profile</h1>

      {!ready || deskLoading ? (
        <div className="panel p-10 text-center text-[var(--color-ash)]">
          Reading your desk…
        </div>
      ) : !connected || !desk || !address ? (
        <section className="panel settle p-8 text-center">
          <h1 className="display text-2xl">Not signed in</h1>
          <p className="mx-auto mt-2 max-w-md text-[var(--color-ash)]">
            Signing in is one message signature. It proves the address is yours
            and opens a session — it moves nothing and costs nothing.
          </p>
          <button className="btn btn-neon mt-5" onClick={openModal}>
            Connect wallet
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          <section className="panel settle p-4">
            <p className="eyebrow">Signed in as</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code className="tabular text-[0.8125rem] break-all text-chalk">
                {address}
              </code>
              <button className="btn btn-sm" onClick={() => void copy()}>
                {copied ? "Copied" : "Copy"}
              </button>
              {(() => {
                // Not every chain the house accepts has an explorer it knows
                // of, and a dead link is worse than none.
                const url = explorerUrl(family ?? "solana", address, chainId);
                return url ? (
                  <a
                    className="btn btn-sm"
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    Explorer ↗
                  </a>
                ) : null;
              })()}
            </div>
            <p className="mt-2 text-[0.6875rem] text-[var(--color-ash)]">
              Connected on {chainLabel} with {wallet?.name ?? "a wallet"}. The
              house holds no key to it and cannot move anything from it.
            </p>
            <button
              className="btn btn-sm mt-3"
              onClick={() => void disconnect()}
            >
              Sign out
            </button>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat
              label="Balance"
              value={`${sol(desk.balanceSol)} SOL`}
              sub={money(desk.balanceSol * SOL_USD)}
              note="Paper SOL, outside any book. Backing a book and funding your own both draw from here."
            />
            <Stat
              label="Books backed"
              value={desk.stakes.length}
              sub={desk.book ? "and one of your own" : "none of your own"}
            />
            <Stat
              label="Lifetime"
              value={solSigned(desk.totals.lifetimeSol)}
              tone={
                desk.totals.lifetimeSol > 0
                  ? "up"
                  : desk.totals.lifetimeSol < 0
                    ? "down"
                    : "plain"
              }
              sub="profit and loss"
            />
          </section>

          <section className="panel">
            <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
              <h2 className="display text-[0.9375rem]">Recent</h2>
              <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
                last {desk.history.length}
              </span>
            </div>
            {desk.history.length === 0 ? (
              <Empty
                title="Nothing signed yet."
                action={{ href: "/explore", label: "Open the floor" }}
              >
                Every action you take is signed by your wallet and lands here.
              </Empty>
            ) : (
              desk.history.map((h, i) => (
                <div
                  key={`${h.at}-${i}`}
                  className="row flex items-center gap-3 px-3 py-2.5"
                >
                  <span className="flex-1 truncate text-[0.8125rem]">
                    <span className="text-[var(--color-ash)]">
                      {ENTRY_LABEL[h.kind]}
                    </span>{" "}
                    <span className="text-chalk">{h.label}</span>
                  </span>
                  <span className="tabular text-[0.75rem] text-chalk">
                    {h.sol > 0 ? `${sol(h.sol)} SOL` : "—"}
                  </span>
                  <span className="tabular w-20 text-right text-[0.6875rem] text-[var(--color-ash)]">
                    {since(h.at, now)}
                  </span>
                </div>
              ))
            )}
          </section>

          <section className="panel p-4">
            <h2 className="display flex items-center gap-2 text-[0.9375rem]">
              <Image
                src="/images/tokens/degens.webp"
                alt=""
                width={22}
                height={22}
                className="rounded-full"
              />
              The house token
            </h2>
            <p className="mt-1.5 text-[0.75rem] leading-relaxed text-[var(--color-ash)]">
              {token.ticker} is the token of the house. It is{" "}
              {token.live ? "trading now" : "not trading yet"} — the mint below
              is a placeholder until it launches, and the house will not pretend
              otherwise by linking to a market that does not exist.
            </p>
            <code className="tabular mt-2 block text-[0.75rem] break-all text-[var(--color-ash)]">
              {token.mint}
            </code>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                className="btn btn-sm"
                href={brand.links.streamflow}
                target="_blank"
                rel="noreferrer noopener"
              >
                Lockups on Streamflow ↗
              </a>
              <a
                className="btn btn-sm"
                href={brand.links.x}
                target="_blank"
                rel="noreferrer noopener"
              >
                Follow on X ↗
              </a>
              <Link className="btn btn-sm" href="/docs">
                How the house works
              </Link>
            </div>
          </section>

          <PaperNote className="panel-flat p-3" />
        </div>
      )}
    </div>
  );
}
