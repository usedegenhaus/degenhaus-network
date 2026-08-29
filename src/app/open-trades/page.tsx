"use client";

/**
 * Everything currently open, in one place.
 *
 * A manager's positions and a backer's stakes are two different kinds of
 * exposure, but they answer the same question at 3am — what is still live? So
 * they sit on one page, kept clearly apart.
 */

import Link from "next/link";
import { Empty } from "@/components/Empty";
import { Plate } from "@/components/Plate";
import { SignButton } from "@/components/SignedAction";
import { useWallet } from "@/lib/wallet";
import {
  duration,
  percentSigned,
  shortAddress,
  sol,
  solSigned,
} from "@/lib/format";

export default function OpenTradesPage() {
  const { connected, ready, deskLoading, desk, openModal } = useWallet();
  const now = Date.now();

  return (
    <div className="mx-auto max-w-[64rem] px-4 py-8 sm:px-6">
      <p className="eyebrow">Still live</p>
      <h1 className="display mt-1 mb-5 text-3xl">Open trades</h1>

      {!ready || deskLoading ? (
        <div className="panel p-10 text-center text-[var(--color-ash)]">
          Reading your desk…
        </div>
      ) : !connected || !desk ? (
        <section className="panel settle p-8 text-center">
          <h1 className="display text-2xl">Nothing is open</h1>
          <p className="mx-auto mt-2 max-w-md text-[var(--color-ash)]">
            Connect a wallet to see your book&apos;s positions and the stakes you
            have in other people&apos;s books.
          </p>
          <button className="btn btn-brass mt-5" onClick={openModal}>
            Connect wallet
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          <section className="panel">
            <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
              <h2 className="display text-[0.9375rem]">In your book</h2>
              <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
                {desk.book?.positions.length ?? 0}
              </span>
              {desk.book && (
                <Link
                  href="/trader"
                  className="ml-auto text-[0.75rem] text-brass hover:opacity-80"
                >
                  Open the desk →
                </Link>
              )}
            </div>

            {!desk.book ? (
              <Empty
                title="You don't run a book."
                action={{ href: "/trader", label: "Open one" }}
              >
                A book is what lets you trade here and take a fee on the gains.
              </Empty>
            ) : desk.book.positions.length === 0 ? (
              <Empty
                title="No positions open."
                action={{ href: "/trader", label: "Go and buy something" }}
              >
                {desk.book.freeSol > 0
                  ? `${sol(desk.book.freeSol)} SOL is sitting free in ${desk.book.name}.`
                  : `${desk.book.name} has nothing to trade with yet.`}
              </Empty>
            ) : (
              desk.book.positions.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 border-b border-[var(--line-soft)] px-3 py-3 last:border-0"
                >
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded"
                    style={{
                      background: `${p.tint}22`,
                      border: `1px solid ${p.tint}55`,
                    }}
                  >
                    <span
                      className="tabular text-[0.5625rem] font-bold"
                      style={{ color: p.tint }}
                    >
                      {p.symbol.slice(0, 3)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8125rem] text-chalk">
                      {p.token}
                    </span>
                    <span className="tabular block truncate text-[0.6875rem] text-[var(--color-ash)]">
                      {shortAddress(p.mint, 5, 5)} · held{" "}
                      {duration((now - p.openedAt) / 3_600_000)}
                    </span>
                  </span>
                  <span className="tabular w-20 text-right text-[0.6875rem] text-[var(--color-ash)]">
                    <span className="block text-chalk">{sol(p.costSol)}</span>
                    cost
                  </span>
                  <span className="w-24 text-right">
                    <span
                      className={`tabular block text-[0.8125rem] ${p.pnlSol >= 0 ? "up" : "down"}`}
                    >
                      {sol(p.valueSol)} SOL
                    </span>
                    <span
                      className={`tabular block text-[0.625rem] ${p.roi >= 0 ? "up" : "down"}`}
                    >
                      {percentSigned(p.roi * 100)}
                    </span>
                  </span>
                  <SignButton
                    small
                    variant="brass"
                    ticket={{ kind: "sell", positionId: p.id, sharePct: 100 }}
                  >
                    Close
                  </SignButton>
                </div>
              ))
            )}
          </section>

          <section className="panel">
            <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
              <h2 className="display text-[0.9375rem]">In other books</h2>
              <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
                {desk.stakes.length}
              </span>
              <Link
                href="/dashboard"
                className="ml-auto text-[0.75rem] text-brass hover:opacity-80"
              >
                Manage →
              </Link>
            </div>

            {desk.stakes.length === 0 ? (
              <Empty
                title="No stakes open."
                action={{ href: "/explore", label: "Open the floor" }}
              />
            ) : (
              desk.stakes.map((s) => (
                <Link
                  key={s.vaultId}
                  href={`/vault/${s.vaultId}`}
                  className="row flex items-center gap-3 px-3 py-3"
                >
                  <Plate seat={s.seat} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8125rem] text-chalk">
                      {s.vaultName}
                    </span>
                    <span className="tabular block text-[0.6875rem] text-[var(--color-ash)]">
                      {sol(s.principalSol)} SOL principal · {s.profitFee}% fee
                    </span>
                  </span>
                  <span className="w-24 text-right">
                    <span
                      className={`tabular block text-[0.8125rem] ${
                        s.pnlSol > 0 ? "up" : s.pnlSol < 0 ? "down" : ""
                      }`}
                    >
                      {sol(s.valueSol)} SOL
                    </span>
                    <span
                      className={`tabular block text-[0.625rem] ${
                        s.pnlSol > 0 ? "up" : s.pnlSol < 0 ? "down" : "flat"
                      }`}
                    >
                      {solSigned(s.pnlSol)}
                    </span>
                  </span>
                </Link>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
