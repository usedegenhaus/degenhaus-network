"use client";

/**
 * One book's page.
 *
 * The order answers the questions in the order a backer asks them: who runs
 * it, how it has done, who else is in, and only then — how do I put money in.
 * The trade tables come last because they are evidence, not a pitch.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Empty } from "@/components/Empty";
import { Info } from "@/components/Info";
import { Plate } from "@/components/Plate";
import { Sol } from "@/components/Money";
import { Stat } from "@/components/Stat";
import { VaultMark } from "@/components/VaultMark";
import { AmountAction, PaperNote, SignButton } from "@/components/SignedAction";
import { book, type Position } from "@/data/floor";
import { useWallet } from "@/lib/wallet";
import {
  count,
  duration,
  money,
  percent,
  percentSigned,
  shortAddress,
  sol,
  solSigned,
} from "@/lib/format";
import { SOL_USD } from "@/data/floor";

const FOCUS_LABEL: Record<string, string> = {
  memes: "Memes",
  utilities: "Utilities",
  everything: "Everything",
};

const CLOSED_PER_PAGE = 8;

export function VaultView({ id }: { id: string }) {
  const b = book(id);
  const { desk, connected } = useWallet();
  const [showBackers, setShowBackers] = useState(false);

  if (!b) return null;
  const { vault } = b;
  const stake = desk?.stakes.find((s) => s.vaultId === id) ?? null;

  return (
    <div className="mx-auto max-w-[76rem] px-4 py-6 sm:px-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          {/* ---- who runs it ---- */}
          <section className="panel settle p-4">
            <div className="flex flex-wrap items-start gap-4">
              <VaultMark id={vault.id} name={vault.name} size={60} />
              <div className="min-w-0 flex-1">
                <p className="eyebrow">Book</p>
                <h1 className="display mt-0.5 flex items-center gap-2 text-2xl">
                  {vault.name}
                  {vault.verified && (
                    <span
                      className="h-2 w-2 rounded-full bg-brass"
                      title="The house has checked who runs this book"
                      aria-label="Checked by the house"
                    />
                  )}
                </h1>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-[var(--color-ash)]">
                  <span className="rounded border border-[var(--line)] px-1.5 py-0.5">
                    {FOCUS_LABEL[vault.focus]}
                  </span>
                  <span className="tabular">
                    {b.manager ? `@${b.manager.handle}` : "no handle"}
                  </span>
                  <span className="opacity-50">·</span>
                  <span className="tabular" title={b.ownerWallet}>
                    {shortAddress(b.ownerWallet, 6, 6)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="eyebrow">Seat</p>
                  <p
                    className={`tabular text-lg ${
                      vault.points > 0 ? "up" : vault.points < 0 ? "down" : "flat"
                    }`}
                  >
                    {vault.points > 0 ? "+" : ""}
                    {vault.points} pts
                  </p>
                </div>
                <Plate seat={b.seat} size="lg" />
              </div>
            </div>
          </section>

          {/* ---- how it has done ---- */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              label="Held now"
              value={<Sol amount={b.valueSol} usd={false} />}
              sub={money(b.valueSol * SOL_USD)}
              note="Free SOL plus the book's open positions, each marked at the lower of what it cost and what it is worth. A paper gain is not counted until it is sold."
            />
            <Stat
              label="Backed with"
              value={<Sol amount={vault.depositedSol} usd={false} />}
              sub={money(vault.depositedSol * SOL_USD)}
              note="Everything backers have put into this book, net of what they have taken back out."
            />
            <Stat
              label="Profit fee"
              value={`${vault.profitFee}%`}
              sub="on gains only"
              note="The manager's cut, taken only from profit you actually take out. Never from your principal. It is fixed when the book opens."
            />
            <Stat
              label="Fees earned"
              value={<Sol amount={vault.earningsSol} usd={false} />}
              sub={money(vault.earningsSol * SOL_USD)}
              note="What this book's manager has collected so far, paid whenever a backer banks or compounds profit."
            />
            <Stat
              label="Closed trades"
              value={count(b.tradeCount)}
              note="One closed position counts once, however many partial sells it took."
            />
            <Stat
              label="Won"
              value={b.tradeCount ? percent(b.winRate) : "—"}
              tone={b.winRate >= 0.5 ? "up" : "plain"}
              sub={b.tradeCount ? `${Math.round(b.winRate * b.tradeCount)} of ${b.tradeCount}` : undefined}
            />
            <Stat
              label="Average hold"
              value={b.avgHoldHours ? duration(b.avgHoldHours) : "—"}
              note="First buy to final sell, averaged across every closed position."
            />
            <Stat
              label="Traded"
              value={<Sol amount={vault.volumeSol} usd={false} />}
              sub="every buy and sell"
            />
          </section>

          {/* ---- who else is in ---- */}
          <section className="panel">
            <button
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
              aria-expanded={showBackers}
              onClick={() => setShowBackers((v) => !v)}
            >
              <h2 className="display text-[0.9375rem]">Backers</h2>
              <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
                {vault.investors.length}
              </span>
              <span className="ml-auto text-[0.75rem] text-[var(--color-ash)]">
                {showBackers ? "Hide" : "Show"}
              </span>
            </button>
            {showBackers &&
              (vault.investors.length === 0 ? (
                <Empty title="Nobody is backing this book yet.">
                  The first stake sets the pace. Everything a book trades after
                  you back it, you share in.
                </Empty>
              ) : (
                <div className="scroll-y max-h-72 border-t border-[var(--line-soft)]">
                  {vault.investors.map((i) => (
                    <div
                      key={i.wallet}
                      className="row flex items-center gap-3 px-3 py-2"
                    >
                      <span
                        className="tabular flex-1 truncate text-[0.75rem] text-[var(--color-ash)]"
                        title={i.wallet}
                      >
                        {shortAddress(i.wallet, 6, 6)}
                      </span>
                      <span className="tabular text-[0.75rem] text-chalk">
                        {sol(i.stakeSol)} SOL
                      </span>
                      <span
                        className={`tabular w-20 text-right text-[0.75rem] ${
                          i.pnlSol > 0 ? "up" : i.pnlSol < 0 ? "down" : "flat"
                        }`}
                      >
                        {solSigned(i.pnlSol)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
          </section>

          <OpenTrades positions={b.open} />
          <ClosedTrades positions={b.closed} />
        </div>

        {/* ---- put money in ---- */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[4.5rem] lg:self-start">
          <BackPanel
            vaultId={id}
            vaultName={vault.name}
            profitFee={vault.profitFee}
            balance={desk?.balanceSol ?? 0}
            connected={connected}
            stake={stake}
          />
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function BackPanel({
  vaultId,
  vaultName,
  profitFee,
  balance,
  connected,
  stake,
}: {
  vaultId: string;
  vaultName: string;
  profitFee: number;
  balance: number;
  connected: boolean;
  stake: {
    principalSol: number;
    valueSol: number;
    pnlSol: number;
    bankableSol: number;
    feeSol: number;
    withdrawableSol: number;
    bankedSol: number;
  } | null;
}) {
  const { openModal } = useWallet();

  return (
    <section className="panel settle p-4">
      <h2 className="display text-[0.9375rem]">Back this book</h2>
      <p className="mt-1.5 text-[0.75rem] leading-relaxed text-[var(--color-ash)]">
        You share in every trade the manager opens after your stake lands —
        earlier backers are not diluted by later ones. Principal comes back
        without a fee; the {profitFee}% fee applies only to profit you take.
      </p>

      {!connected ? (
        <>
          <button className="btn btn-brass mt-4 w-full" onClick={openModal}>
            Connect wallet
          </button>
          <p className="mt-2 text-[0.6875rem] leading-relaxed text-[var(--color-ash)]">
            Connecting asks for one signature to prove the address is yours. No
            transaction, no fee.
          </p>
        </>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <AmountAction
            label="Amount to back with"
            cta="Back it"
            max={balance}
            maxLabel="Your balance"
            build={(amount) => ({ kind: "back", amount, vaultId })}
            note={`Your wallet will show a statement naming ${vaultName} and the amount before you sign.`}
          />

          {stake && stake.principalSol > 0 && (
            <>
              <hr className="rule" />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="eyebrow">Your principal</p>
                  <p className="tabular mt-0.5 text-sm">
                    {sol(stake.principalSol)} SOL
                  </p>
                </div>
                <div>
                  <p className="eyebrow">Worth now</p>
                  <p
                    className={`tabular mt-0.5 text-sm ${
                      stake.pnlSol > 0 ? "up" : stake.pnlSol < 0 ? "down" : ""
                    }`}
                  >
                    {sol(stake.valueSol)} SOL
                  </p>
                </div>
                <div>
                  <p className="eyebrow flex items-center gap-1.5">
                    Bankable
                    <Info>
                      Profit above your high-water mark — the level your stake
                      has to clear before any of it counts as gain. It is what
                      keeps the fee off your principal.
                    </Info>
                  </p>
                  <p className="tabular mt-0.5 text-sm">
                    {sol(stake.bankableSol)} SOL
                  </p>
                </div>
                <div>
                  <p className="eyebrow">Banked so far</p>
                  <p className="tabular mt-0.5 text-sm">
                    {sol(stake.bankedSol)} SOL
                  </p>
                </div>
              </div>

              <AmountAction
                label="Take money back out"
                cta="Withdraw"
                variant="plain"
                max={stake.withdrawableSol}
                maxLabel="Can leave without a fee"
                build={(amount) => ({ kind: "withdraw", amount, vaultId })}
                note="Nothing here is charged. Profit above your high-water mark leaves through Bank instead, which is where the manager is paid."
              />

              <div className="flex flex-wrap gap-2">
                <SignButton
                  small
                  variant="brass"
                  disabled={stake.bankableSol <= 0}
                  ticket={{ kind: "bank", vaultId, amount: stake.bankableSol }}
                  confirm={
                    stake.bankableSol > 0
                      ? `${sol(stake.feeSol)} SOL of that goes to the manager at ${profitFee}%.`
                      : "Nothing above your high-water mark yet."
                  }
                >
                  Bank {sol(stake.bankableSol)} SOL
                </SignButton>
                <SignButton
                  small
                  disabled={stake.bankableSol <= 0}
                  ticket={{
                    kind: "compound",
                    vaultId,
                    amount: stake.bankableSol,
                  }}
                >
                  Compound it
                </SignButton>
              </div>
            </>
          )}

          <PaperNote className="border-t border-[var(--line-soft)] pt-3" />
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function TokenTile({ p }: { p: Position }) {
  return (
    <span
      aria-hidden
      className="grid h-8 w-8 shrink-0 place-items-center rounded"
      style={{ background: `${p.tint}22`, border: `1px solid ${p.tint}55` }}
    >
      <span
        className="tabular text-[0.5625rem] font-bold"
        style={{ color: p.tint }}
      >
        {p.symbol.slice(0, 3)}
      </span>
    </span>
  );
}

function OpenTrades({ positions }: { positions: Position[] }) {
  return (
    <section className="panel">
      <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
        <h2 className="display text-[0.9375rem]">Open now</h2>
        <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
          {positions.length}
        </span>
      </div>
      {positions.length === 0 ? (
        <Empty title="Nothing open.">
          Everything this book bought has been sold. Cash is a position too.
        </Empty>
      ) : (
        positions.map((p) => (
          <div key={p.id} className="row flex items-center gap-3 px-3 py-2.5">
            <TokenTile p={p} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] text-chalk">
                {p.token}
              </span>
              <span className="tabular block truncate text-[0.6875rem] text-[var(--color-ash)]">
                ${p.symbol} · {shortAddress(p.mint, 4, 4)}
              </span>
            </span>
            <span className="tabular hidden text-right text-[0.6875rem] text-[var(--color-ash)] sm:block">
              <span className="block text-chalk">{money(p.entryMc)}</span>
              cap on entry
            </span>
            <span className="tabular w-24 text-right text-[0.6875rem] text-[var(--color-ash)]">
              <span className="block text-chalk">{sol(p.costSol)} SOL</span>
              put in
            </span>
          </div>
        ))
      )}
    </section>
  );
}

const CLOSED_TABS = [
  { id: "recent", label: "Latest" },
  { id: "best", label: "Best" },
  { id: "worst", label: "Worst" },
] as const;

function ClosedTrades({ positions }: { positions: Position[] }) {
  const [tab, setTab] = useState<(typeof CLOSED_TABS)[number]["id"]>("recent");
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    const pnl = (p: Position) => p.exitSol - p.costSol;
    if (tab === "best") return [...positions].sort((a, b) => pnl(b) - pnl(a));
    if (tab === "worst") return [...positions].sort((a, b) => pnl(a) - pnl(b));
    return positions;
  }, [positions, tab]);

  const pages = Math.max(1, Math.ceil(sorted.length / CLOSED_PER_PAGE));
  const current = Math.min(page, pages);
  const slice = sorted.slice(
    (current - 1) * CLOSED_PER_PAGE,
    current * CLOSED_PER_PAGE,
  );

  return (
    <section className="panel">
      <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
        <h2 className="display text-[0.9375rem]">Closed</h2>
        <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
          {positions.length}
        </span>
        <div className="seg ml-auto">
          {CLOSED_TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {slice.length === 0 ? (
        <Empty title="No closed trades yet.">
          A book earns its seat by closing positions, not by holding them.
        </Empty>
      ) : (
        <>
          {slice.map((p) => {
            const pnl = p.exitSol - p.costSol;
            const roi = p.costSol > 0 ? pnl / p.costSol : 0;
            return (
              <div key={p.id} className="row flex items-center gap-3 px-3 py-2.5">
                <TokenTile p={p} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] text-chalk">
                    {p.token}
                  </span>
                  <span className="tabular block truncate text-[0.6875rem] text-[var(--color-ash)]">
                    ${p.symbol} · held {duration(p.heldHours)}
                  </span>
                </span>
                <span className="tabular hidden w-28 text-right text-[0.6875rem] text-[var(--color-ash)] sm:block">
                  <span className="block text-chalk">
                    {money(p.entryMc)} → {money(p.markMc)}
                  </span>
                  cap
                </span>
                <span className="w-24 text-right">
                  <span
                    className={`tabular block text-[0.8125rem] ${pnl >= 0 ? "up" : "down"}`}
                  >
                    {solSigned(pnl)}
                  </span>
                  <span
                    className={`tabular block text-[0.625rem] ${roi >= 0 ? "up" : "down"}`}
                  >
                    {percentSigned(roi * 100)}
                  </span>
                </span>
              </div>
            );
          })}

          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-3 py-2.5">
              <button
                className="btn btn-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={current <= 1}
              >
                ← Back
              </button>
              <p className="tabular text-[0.6875rem] text-[var(--color-ash)]">
                Page {current} of {pages}
              </p>
              <button
                className="btn btn-sm"
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={current >= pages}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
