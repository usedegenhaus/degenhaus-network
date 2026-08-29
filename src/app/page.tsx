"use client";

/**
 * The floor.
 *
 * Three columns, because the house has exactly three questions worth asking on
 * arrival: which books are running, who is up, and what actually printed. They
 * scroll independently so all three stay in view on a desktop and stack in
 * that order on a phone.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookRow } from "@/components/BookRow";
import { Empty } from "@/components/Empty";
import { Info } from "@/components/Info";
import { Plate } from "@/components/Plate";
import {
  bestReturns,
  bestTrades,
  earners,
  selectBooks,
  worstTrades,
  type Focus,
  type Sort,
} from "@/data/floor";
import { duration, percentSigned, shortAddress, solSigned } from "@/lib/format";

const FOCUS_TABS: { id: Focus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "memes", label: "Memes" },
  { id: "utilities", label: "Utilities" },
  { id: "everything", label: "Everything" },
];

export default function FloorPage() {
  return (
    <div className="mx-auto max-w-[92rem] px-4 py-5 sm:px-6">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <BooksPanel />
        <EarnersPanel />
        <TradesPanel />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PanelHead({
  title,
  count,
  note,
  children,
}: {
  title: string;
  count?: number;
  note?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
      <h2 className="display text-[0.9375rem]">{title}</h2>
      {count !== undefined && (
        <span className="tabular text-[0.6875rem] text-[var(--color-ash)]">
          {count}
        </span>
      )}
      {note && <Info>{note}</Info>}
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}

function BooksPanel() {
  const [focus, setFocus] = useState<Focus | "all">("all");
  const [sort, setSort] = useState<Sort>("seat");
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () => selectBooks({ focus, query, sort }),
    [focus, query, sort],
  );

  return (
    <section className="panel settle flex flex-col xl:max-h-[calc(100dvh-8rem)]">
      <PanelHead title="Books" count={rows.length}>
        <div className="seg">
          <button
            aria-pressed={sort === "seat"}
            onClick={() => setSort("seat")}
          >
            Seat
          </button>
          <button
            aria-pressed={sort === "newest"}
            onClick={() => setSort("newest")}
          >
            Newest
          </button>
        </div>
      </PanelHead>

      <div className="flex flex-col gap-2 border-b border-[var(--line-soft)] px-3 py-2.5">
        <input
          className="field"
          placeholder="Find a book or a manager"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Find a book or a manager"
        />
        <div className="seg self-start">
          {FOCUS_TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={focus === t.id}
              onClick={() => setFocus(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="thin-scroll flex-1 xl:overflow-y-auto">
        {rows.length === 0 ? (
          <Empty title="No book matches that.">
            Try a shorter search, or clear the focus filter.
          </Empty>
        ) : (
          rows.map((b) => <BookRow key={b.vault.id} book={b} />)
        )}
      </div>

      <div className="border-t border-[var(--line-soft)] px-3 py-2">
        <Link
          href="/explore"
          className="text-[0.75rem] text-brass hover:opacity-80"
        >
          Open the full floor →
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const ROLE_TABS = [
  { id: "all", label: "All" },
  { id: "manager", label: "Managers" },
  { id: "backer", label: "Backers" },
] as const;

function EarnersPanel() {
  const [role, setRole] = useState<(typeof ROLE_TABS)[number]["id"]>("all");

  const rows = useMemo(() => {
    if (role === "all") return earners;
    return earners.filter((e) => e.role === role || e.role === "both");
  }, [role]);

  return (
    <section className="panel settle flex flex-col xl:max-h-[calc(100dvh-8rem)]">
      <PanelHead
        title="Who is up"
        count={rows.length}
        note="Everything a wallet has made in the house: profit on money it put into other people's books, plus fees it collected running its own. One wallet doing both is counted once, added together."
      >
        <div className="seg">
          {ROLE_TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={role === t.id}
              onClick={() => setRole(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </PanelHead>

      <div className="thin-scroll flex-1 xl:overflow-y-auto">
        {rows.length === 0 ? (
          <Empty title="Nobody in that column yet." />
        ) : (
          rows.map((e, i) => (
            <div key={e.wallet} className="row flex items-center gap-3 px-3 py-2.5">
              <Plate seat={i + 1} />
              <span className="min-w-0 flex-1">
                <span className="tabular block truncate text-[0.8125rem] text-chalk">
                  {e.label.startsWith("@") ? e.label : shortAddress(e.wallet, 5, 4)}
                </span>
                <span className="block truncate text-[0.6875rem] text-[var(--color-ash)]">
                  {e.runs ? (
                    <>
                      runs{" "}
                      <Link
                        href={`/vault/${e.runs.id}`}
                        className="text-brass hover:underline"
                      >
                        {e.runs.name}
                      </Link>
                    </>
                  ) : e.backs.length === 1 ? (
                    <>
                      backs{" "}
                      <Link
                        href={`/vault/${e.backs[0].id}`}
                        className="text-brass hover:underline"
                      >
                        {e.backs[0].name}
                      </Link>
                    </>
                  ) : (
                    `backs ${e.backs.length} books`
                  )}
                </span>
              </span>
              <span className="text-right">
                <span
                  className={`tabular block text-[0.8125rem] ${
                    e.totalSol > 0 ? "up" : e.totalSol < 0 ? "down" : "flat"
                  }`}
                >
                  {solSigned(e.totalSol)}
                </span>
                <span className="block text-[0.625rem] text-[var(--color-ash)]">
                  {e.role === "both"
                    ? "runs · backs"
                    : e.role === "manager"
                      ? "manager"
                      : "backer"}
                </span>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const TRADE_TABS = [
  { id: "pnl", label: "Biggest" },
  { id: "roi", label: "Best return" },
  { id: "worst", label: "Worst" },
] as const;

function TradesPanel() {
  const [tab, setTab] = useState<(typeof TRADE_TABS)[number]["id"]>("pnl");

  const rows =
    tab === "pnl" ? bestTrades : tab === "roi" ? bestReturns : worstTrades;

  return (
    <section className="panel settle flex flex-col xl:max-h-[calc(100dvh-8rem)]">
      <PanelHead
        title="Closed trades"
        count={rows.length}
        note="One entry is one position that was opened and fully closed. Partial sells of the same token count once. Ranked in SOL."
      >
        <div className="seg">
          {TRADE_TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </PanelHead>

      <div className="thin-scroll flex-1 xl:overflow-y-auto">
        {rows.length === 0 ? (
          <Empty title="No closed trades yet." />
        ) : (
          rows.map((t, i) => (
            <Link
              key={t.position.id}
              href={`/vault/${t.vaultId}`}
              className="row flex items-center gap-3 px-3 py-2.5"
            >
              <Plate seat={i + 1} />
              <span
                aria-hidden
                className="grid h-8 w-8 shrink-0 place-items-center rounded"
                style={{
                  background: `${t.position.tint}22`,
                  border: `1px solid ${t.position.tint}55`,
                }}
              >
                <span
                  className="tabular text-[0.5625rem] font-bold"
                  style={{ color: t.position.tint }}
                >
                  {t.position.symbol.slice(0, 3)}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] text-chalk">
                  {t.position.token}
                </span>
                <span className="block truncate text-[0.6875rem] text-[var(--color-ash)]">
                  {t.vaultName}
                </span>
              </span>
              <span className="text-right">
                <span
                  className={`tabular block text-[0.8125rem] ${t.pnlSol >= 0 ? "up" : "down"}`}
                >
                  {solSigned(t.pnlSol)}
                </span>
                <span
                  className={`tabular block text-[0.625rem] ${t.roi >= 0 ? "up" : "down"}`}
                >
                  {percentSigned(t.roi * 100)}
                </span>
              </span>
            </Link>
          ))
        )}
      </div>

      <div className="tabular border-t border-[var(--line-soft)] px-3 py-2 text-[0.6875rem] text-[var(--color-ash)]">
        Average hold in this column:{" "}
        <span className="text-chalk">
          {rows.length
            ? duration(
                rows.reduce((s, r) => s + r.position.heldHours, 0) / rows.length,
              )
            : "—"}
        </span>
      </div>
    </section>
  );
}
