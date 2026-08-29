"use client";

/**
 * What you are backing.
 *
 * Four figures across the top, then one row per book. The four are chosen so
 * that between them they answer "am I up?" without needing a fifth: what went
 * in, what came out, what it is worth now, and the difference.
 */

import Link from "next/link";
import { Empty } from "@/components/Empty";
import { Plate } from "@/components/Plate";
import { Stat } from "@/components/Stat";
import { PaperNote, SignButton } from "@/components/SignedAction";
import { SOL_USD } from "@/data/floor";
import { useWallet } from "@/lib/wallet";
import { money, since, sol, solSigned } from "@/lib/format";

export default function BackingPage() {
  const { connected, ready, deskLoading, desk, openModal } = useWallet();
  const now = Date.now();

  if (!ready || deskLoading) {
    return (
      <Shell>
        <div className="panel p-10 text-center text-[var(--color-ash)]">
          Reading your desk…
        </div>
      </Shell>
    );
  }

  if (!connected || !desk) {
    return (
      <Shell>
        <section className="panel settle p-8 text-center">
          <h1 className="display text-2xl">Nothing to show yet</h1>
          <p className="mx-auto mt-2 max-w-md text-[var(--color-ash)]">
            Connect a wallet and this page fills with the books you are backing,
            what each is worth, and what you can take out.
          </p>
          <button className="btn btn-brass mt-5" onClick={openModal}>
            Connect wallet
          </button>
        </section>
      </Shell>
    );
  }

  const { totals, stakes } = desk;

  return (
    <Shell>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Principal in"
          value={`${sol(totals.principalSol)} SOL`}
          sub={money(totals.principalSol * SOL_USD)}
          note="What you have put into books and not taken back out. This is the line the profit fee never touches."
        />
        <Stat
          label="Taken out"
          value={`${sol(desk.withdrawnSol)} SOL`}
          sub={money(desk.withdrawnSol * SOL_USD)}
          note="Everything you have pulled back to your balance over time, principal and banked profit together."
        />
        <Stat
          label="Worth now"
          value={`${sol(totals.valueSol)} SOL`}
          sub={money(totals.valueSol * SOL_USD)}
          note="What your stakes are marked at right now, across every book."
        />
        <Stat
          label="Lifetime"
          value={solSigned(totals.lifetimeSol)}
          tone={
            totals.lifetimeSol > 0
              ? "up"
              : totals.lifetimeSol < 0
                ? "down"
                : "plain"
          }
          sub="profit and loss"
          note="What you hold plus what you have banked, less what you put in. Banking profit does not shrink this figure — it only moves it."
        />
      </section>

      <section className="panel mt-4">
        <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
          <h2 className="display text-[0.9375rem]">Your books</h2>
          <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
            {stakes.length}
          </span>
          <Link
            href="/explore"
            className="ml-auto text-[0.75rem] text-brass hover:opacity-80"
          >
            Find one →
          </Link>
        </div>

        {stakes.length === 0 ? (
          <Empty
            title="You are not backing anything yet."
            action={{ href: "/explore", label: "Open the floor" }}
          >
            Pick a book whose closed trades you believe, put in what you can
            lose, and you share in everything it opens afterwards.
          </Empty>
        ) : (
          stakes.map((s) => (
            <div
              key={s.vaultId}
              className="flex flex-wrap items-center gap-3 border-b border-[var(--line-soft)] px-3 py-3 last:border-0"
            >
              <Plate seat={s.seat} />
              <Link href={`/vault/${s.vaultId}`} className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] text-chalk hover:text-brass">
                  {s.vaultName}
                </span>
                <span className="tabular block text-[0.6875rem] text-[var(--color-ash)]">
                  {s.profitFee}% fee · backed {since(s.backedAt, now)} ago
                </span>
              </Link>

              <span className="tabular w-24 text-right text-[0.6875rem] text-[var(--color-ash)]">
                <span className="block text-chalk">
                  {sol(s.principalSol)} SOL
                </span>
                principal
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

              <span className="flex w-full gap-1.5 sm:w-auto">
                <SignButton
                  small
                  variant="brass"
                  disabled={s.bankableSol <= 0}
                  ticket={{
                    kind: "bank",
                    vaultId: s.vaultId,
                    amount: s.bankableSol,
                  }}
                >
                  Bank {sol(s.bankableSol)}
                </SignButton>
                <SignButton
                  small
                  disabled={s.withdrawableSol <= 0}
                  ticket={{
                    kind: "withdraw",
                    vaultId: s.vaultId,
                    amount: s.withdrawableSol,
                  }}
                >
                  Take {sol(s.withdrawableSol)}
                </SignButton>
              </span>
            </div>
          ))
        )}
      </section>

      <PaperNote className="panel-flat mt-4 p-3" />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[64rem] px-4 py-8 sm:px-6">
      <p className="eyebrow">Your side of the house</p>
      <h1 className="display mt-1 mb-5 text-3xl">Backing</h1>
      {children}
    </div>
  );
}
