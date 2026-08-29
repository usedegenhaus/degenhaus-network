"use client";

/**
 * Your own book.
 *
 * One page with two states, because they are two moments in one job: before
 * you have a book it is a short form, and after you have one it is the desk
 * you trade from. Nothing about the second state is worth showing to someone
 * who has not opened a book yet.
 */

import { useState } from "react";
import { Empty } from "@/components/Empty";
import { Info } from "@/components/Info";
import { Stat } from "@/components/Stat";
import {
  AmountAction,
  PaperNote,
  SignButton,
} from "@/components/SignedAction";
import { houseRules } from "@/config/token";
import { tradedTokens } from "@/data/floor";
import { useWallet } from "@/lib/wallet";
import type { BookView, PositionView } from "@/lib/desk-view";
import {
  duration,
  money,
  percentSigned,
  shortAddress,
  sol,
  solSigned,
} from "@/lib/format";
import { SOL_USD } from "@/data/floor";

export default function TraderPage() {
  const { connected, ready, deskLoading, desk, openModal } = useWallet();

  return (
    <div className="mx-auto max-w-[64rem] px-4 py-8 sm:px-6">
      {!ready || deskLoading ? (
        <div className="panel p-10 text-center text-[var(--color-ash)]">
          Reading your desk…
        </div>
      ) : !connected ? (
        <section className="panel settle p-8 text-center">
          <p className="eyebrow">One book each</p>
          <h1 className="display mt-2 text-3xl">Open a book</h1>
          <p className="mx-auto mt-3 max-w-md text-[var(--color-ash)]">
            You trade it, other people back it, and you keep a cut of the gains
            you make for them. Connect a wallet to start — it costs one
            signature and no fee.
          </p>
          <button className="btn btn-brass mt-5" onClick={openModal}>
            Connect wallet
          </button>
        </section>
      ) : desk?.book ? (
        <Desk book={desk.book} balance={desk.balanceSol} />
      ) : (
        <OpenBookForm />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const FOCUS_OPTIONS = [
  {
    id: "memes" as const,
    label: "Memes",
    blurb: "Short holds, launchpad tokens, high turnover.",
  },
  {
    id: "utilities" as const,
    label: "Utilities",
    blurb: "Tokens with a product behind them. Slower, steadier.",
  },
  {
    id: "everything" as const,
    label: "Everything",
    blurb: "No stated lane. Whatever the setup is.",
  },
];

function OpenBookForm() {
  const [name, setName] = useState("");
  const [focus, setFocus] = useState<(typeof FOCUS_OPTIONS)[number]["id"]>(
    "everything",
  );
  const [fee, setFee] = useState(String(houseRules.defaultProfitFee));

  const feeValue = Number(fee);
  const feeOk =
    Number.isFinite(feeValue) &&
    feeValue >= 0 &&
    feeValue <= houseRules.maxProfitFee;
  const nameOk = name.trim().length >= 1 && name.trim().length <= 32;

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow">One book each</p>
      <h1 className="display mt-1 text-3xl">Open a book</h1>
      <p className="mt-2 text-[var(--color-ash)]">
        You manage it; anyone can back it. You earn your fee on the gains you
        make for them, and nothing on their principal.
      </p>

      <section className="panel settle mt-6 flex flex-col gap-5 p-5">
        <div>
          <label className="eyebrow mb-1.5 block" htmlFor="book-name">
            Name
          </label>
          <input
            id="book-name"
            className="field"
            placeholder="What backers will look for"
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="mt-1 text-[0.6875rem] text-[var(--color-ash)]">
            Up to 32 characters. You can change it later.
          </p>
        </div>

        <div>
          <p className="eyebrow mb-1.5 flex items-center gap-1.5">
            Lane
            <Info>
              What you mean to trade, shown to backers on the floor. It is a
              label, not a limit — it does not restrict what you can buy.
            </Info>
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {FOCUS_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setFocus(o.id)}
                aria-pressed={focus === o.id}
                className={`rounded border p-2.5 text-left transition-colors ${
                  focus === o.id
                    ? "border-brass bg-[rgba(224,163,60,0.08)]"
                    : "border-[var(--line-soft)] hover:border-[var(--line)]"
                }`}
              >
                <span className="block text-[0.8125rem] text-chalk">
                  {o.label}
                </span>
                <span className="mt-0.5 block text-[0.6875rem] leading-snug text-[var(--color-ash)]">
                  {o.blurb}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="eyebrow mb-1.5 flex items-center gap-1.5" htmlFor="book-fee">
            Profit fee
            <Info>
              Your cut, taken only from profit a backer withdraws or compounds.
              At 20%, a backer taking 1 SOL of profit sends you 0.2. Their
              principal is never touched.
            </Info>
          </label>
          <div className="relative max-w-[8rem]">
            <input
              id="book-fee"
              className="field pr-7"
              inputMode="decimal"
              value={fee}
              onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, ""))}
            />
            <span className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--color-ash)]">
              %
            </span>
          </div>
          <p className="mt-1 text-[0.6875rem] text-[var(--color-ash)]">
            The house caps it at {houseRules.maxProfitFee}%.{" "}
            <span className="text-chalk">
              This one is fixed the moment the book opens
            </span>{" "}
            — the name and the lane are not.
            {!feeOk && fee && (
              <span className="down ml-1">
                Pick a number between 0 and {houseRules.maxProfitFee}.
              </span>
            )}
          </p>
        </div>

        <hr className="rule" />

        <SignButton
          variant="brass"
          disabled={!nameOk || !feeOk}
          ticket={() => ({
            kind: "open-book",
            name: name.trim(),
            focus,
            fee: feeValue,
          })}
          confirm="Your wallet will show the name and the fee before you sign."
        >
          Open the book
        </SignButton>

        <PaperNote />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Desk({ book, balance }: { book: BookView; balance: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your book</p>
          <h1 className="display mt-0.5 text-3xl">{book.name}</h1>
          <p className="mt-1 text-[0.75rem] text-[var(--color-ash)]">
            {book.profitFee}% profit fee · {book.focus} · opened{" "}
            {new Date(book.openedAt).toISOString().slice(0, 10)}
          </p>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Book value"
          value={`${sol(book.valueSol)} SOL`}
          sub={money(book.valueSol * SOL_USD)}
          note="Free SOL plus every open position at its current mark."
        />
        <Stat
          label="Free to trade"
          value={`${sol(book.freeSol)} SOL`}
          sub="not in a position"
        />
        <Stat label="Open positions" value={book.positions.length} />
        <Stat
          label="Your balance"
          value={`${sol(balance)} SOL`}
          sub="outside the book"
        />
      </section>

      <section className="panel settle grid gap-5 p-4 md:grid-cols-2">
        <AmountAction
          label="Move balance into the book"
          cta="Fund"
          max={balance}
          maxLabel="Your balance"
          build={(amount) => ({ kind: "fund-book", amount })}
          note="A book cannot trade until it holds something."
        />
        <AmountAction
          label="Take free SOL back out"
          cta="Withdraw"
          variant="plain"
          max={book.freeSol}
          maxLabel="Free in the book"
          build={(amount) => ({ kind: "pull-book", amount })}
          note="Only SOL that is not in a position can leave."
        />
      </section>

      <BuyBox free={book.freeSol} />
      <Positions positions={book.positions} />
      <PaperNote className="panel-flat p-3" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function BuyBox({ free }: { free: number }) {
  const [mint, setMint] = useState("");
  const known = tradedTokens.slice(0, 8);
  const mintOk = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint.trim());

  return (
    <section className="panel p-4">
      <h2 className="display text-[0.9375rem]">Buy</h2>
      <p className="mt-1 text-[0.75rem] text-[var(--color-ash)]">
        Paste a token address, or pick one the floor already trades.
      </p>

      <input
        className="field mt-3"
        placeholder="Token address"
        value={mint}
        onChange={(e) => setMint(e.target.value.trim())}
        aria-label="Token address"
      />
      {mint && !mintOk && (
        <p className="down mt-1 text-[0.6875rem]">
          That is not a Solana address — they are 32 to 44 base58 characters.
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {known.map((t) => (
          <button
            key={t.mint}
            type="button"
            onClick={() => setMint(t.mint)}
            className="rounded border border-[var(--line-soft)] px-2 py-1 text-[0.6875rem] transition-colors hover:border-brass"
            title={t.mint}
          >
            <span style={{ color: t.tint }}>${t.symbol}</span>{" "}
            <span className="text-[var(--color-ash)]">{t.name}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <AmountAction
          label="Spend from the book"
          cta="Buy"
          max={free}
          maxLabel="Free in the book"
          build={(amount) => ({ kind: "buy", amount, mint: mint.trim() })}
          note={
            mintOk
              ? "Your wallet will show the token address and the amount before you sign."
              : "Paste a token address first."
          }
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const SELL_STEPS = [25, 50, 100];

function Positions({ positions }: { positions: PositionView[] }) {
  return (
    <section className="panel">
      <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
        <h2 className="display text-[0.9375rem]">Open positions</h2>
        <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
          {positions.length}
        </span>
        <Info>
          Marked from a stand-in price that drifts with time and with how the
          floor has been trading. It is not a live feed, and the house says so
          rather than implying otherwise.
        </Info>
      </div>

      {positions.length === 0 ? (
        <Empty title="Nothing open.">
          Fund the book, paste a token address, and it will show up here.
        </Empty>
      ) : (
        positions.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center gap-3 border-b border-[var(--line-soft)] px-3 py-3 last:border-0"
          >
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

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] text-chalk">
                {p.token}
              </span>
              <span className="tabular block truncate text-[0.6875rem] text-[var(--color-ash)]">
                {shortAddress(p.mint, 5, 5)} · held{" "}
                {duration((Date.now() - p.openedAt) / 3_600_000)}
              </span>
            </span>

            <span className="tabular w-24 text-right text-[0.6875rem] text-[var(--color-ash)]">
              <span className="block text-chalk">{sol(p.costSol)} SOL</span>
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
                {solSigned(p.pnlSol)} · {percentSigned(p.roi * 100)}
              </span>
            </span>

            <span className="flex w-full gap-1.5 sm:w-auto">
              {SELL_STEPS.map((pct) => (
                <SignButton
                  key={pct}
                  small
                  variant={pct === 100 ? "brass" : "plain"}
                  ticket={{ kind: "sell", positionId: p.id, sharePct: pct }}
                >
                  Sell {pct}%
                </SignButton>
              ))}
            </span>
          </div>
        ))
      )}
    </section>
  );
}
