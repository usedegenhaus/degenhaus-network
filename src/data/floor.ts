/**
 * Reading the floor.
 *
 * Everything a page needs about a book is worked out here from the seed rather
 * than stored alongside it, so a figure can never contradict the trades it is
 * supposed to summarise. Change a trade and the win rate, the hold time and
 * the leaderboards all move with it.
 */

import { SOL_USD, manager, tailWallet, vaults } from "./seed";
import type { Focus, Investor, Manager, Position, Vault } from "./types";

export { SOL_USD, vaults };
export type { Focus, Investor, Manager, Position, Vault };

/** A book with its seat on the floor and its figures worked out. */
export interface Book {
  vault: Vault;
  /** 1 is the best seat in the house. */
  seat: number;
  manager: Manager | null;
  /** Address the book is run from, handle or not. */
  ownerWallet: string;
  open: Position[];
  closed: Position[];
  /** Free SOL plus what the open positions are marked at. */
  valueSol: number;
  /** Realised profit and loss across every closed position, in SOL. */
  realisedSol: number;
  /** Share of closed positions that came back green, 0–1. */
  winRate: number;
  /** Mean hold, first buy to last sell, in hours. */
  avgHoldHours: number;
  /** Closed positions. Partial sells of one token still count once. */
  tradeCount: number;
}

function markSol(p: Position): number {
  // Open positions are marked at the lower of cost and live value: a book
  // should never look richer than it is on a paper gain.
  const live = p.entryMc > 0 ? p.costSol * (p.markMc / p.entryMc) : p.costSol;
  return Math.min(p.costSol, live);
}

function pnlSol(p: Position): number {
  return p.exitSol - p.costSol;
}

function build(vault: Vault, seat: number): Book {
  const open = vault.positions.filter((p) => p.open);
  const closed = vault.positions.filter((p) => !p.open);
  const wins = closed.filter((p) => pnlSol(p) > 0).length;
  const held = closed.reduce((sum, p) => sum + p.heldHours, 0);

  return {
    vault,
    seat,
    manager: vault.managerId ? manager(vault.managerId) : null,
    ownerWallet: vault.managerId
      ? manager(vault.managerId).wallet
      : (tailWallet(vault.id) ?? ""),
    open,
    closed,
    valueSol: vault.freeSol + open.reduce((sum, p) => sum + markSol(p), 0),
    realisedSol: closed.reduce((sum, p) => sum + pnlSol(p), 0),
    winRate: closed.length ? wins / closed.length : 0,
    avgHoldHours: closed.length ? held / closed.length : 0,
    tradeCount: closed.length,
  };
}

/**
 * The floor, best seat first.
 *
 * Seats are handed out by house points and never change underneath a reader
 * mid-session — the ordering is fixed by the seed.
 */
export const floor: Book[] = [...vaults]
  .sort((a, b) => b.points - a.points || b.volumeSol - a.volumeSol)
  .map((vault, i) => build(vault, i + 1));

const bySeatId = new Map(floor.map((b) => [b.vault.id, b]));

export function book(id: string): Book | undefined {
  return bySeatId.get(id);
}

export function usd(sol: number): number {
  return sol * SOL_USD;
}

/* ------------------------------------------------------------------ *
 * Leaderboards
 * ------------------------------------------------------------------ */

export type EarnerRole = "manager" | "backer" | "both";

export interface Earner {
  /** Handle when there is one, otherwise the address. */
  label: string;
  wallet: string;
  role: EarnerRole;
  /** Everything this wallet has made, in SOL. */
  totalSol: number;
  /** Fees collected for running a book. */
  managedSol: number;
  /** Profit and loss on money put into other people's books. */
  backedSol: number;
  /** Book this wallet runs, if any. */
  runs: { id: string; name: string } | null;
  /** Books this wallet has money in. */
  backs: { id: string; name: string }[];
}

/**
 * Who is up, across both sides of the house.
 *
 * A wallet can appear as a manager, as a backer, or as one wallet doing both —
 * the two sides are added together rather than listed twice.
 */
export const earners: Earner[] = (() => {
  const rows = new Map<string, Earner>();

  const touch = (wallet: string, label: string): Earner => {
    const existing = rows.get(wallet);
    if (existing) return existing;
    const fresh: Earner = {
      label,
      wallet,
      role: "backer",
      totalSol: 0,
      managedSol: 0,
      backedSol: 0,
      runs: null,
      backs: [],
    };
    rows.set(wallet, fresh);
    return fresh;
  };

  for (const b of floor) {
    if (b.vault.earningsSol > 0 || b.manager) {
      const label = b.manager ? `@${b.manager.handle}` : b.ownerWallet;
      const row = touch(b.ownerWallet, label);
      row.managedSol += b.vault.earningsSol;
      row.runs = { id: b.vault.id, name: b.vault.name };
    }
    for (const investor of b.vault.investors) {
      const row = touch(investor.wallet, investor.wallet);
      row.backedSol += investor.pnlSol;
      row.backs.push({ id: b.vault.id, name: b.vault.name });
    }
  }

  for (const row of rows.values()) {
    row.totalSol = row.managedSol + row.backedSol;
    row.role =
      row.runs && row.backs.length
        ? "both"
        : row.runs
          ? "manager"
          : "backer";
  }

  return [...rows.values()]
    .sort((a, b) => b.totalSol - a.totalSol)
    .slice(0, 50);
})();

export interface TradeRow {
  position: Position;
  vaultId: string;
  vaultName: string;
  pnlSol: number;
  /** Return on the SOL that went in, as a multiple. -0.4 is a 40% loss. */
  roi: number;
}

const closedRows: TradeRow[] = floor.flatMap((b) =>
  b.closed.map((position) => ({
    position,
    vaultId: b.vault.id,
    vaultName: b.vault.name,
    pnlSol: position.exitSol - position.costSol,
    roi:
      position.costSol > 0
        ? (position.exitSol - position.costSol) / position.costSol
        : 0,
  })),
);

/** Closed positions ranked by the SOL they returned. */
export const bestTrades: TradeRow[] = [...closedRows]
  .sort((a, b) => b.pnlSol - a.pnlSol)
  .slice(0, 30);

/** Closed positions ranked by return rather than size. */
export const bestReturns: TradeRow[] = [...closedRows]
  .sort((a, b) => b.roi - a.roi)
  .slice(0, 30);

/** The other end of the same list. Somebody has to hold it. */
export const worstTrades: TradeRow[] = [...closedRows]
  .sort((a, b) => a.pnlSol - b.pnlSol)
  .slice(0, 30);

/* ------------------------------------------------------------------ *
 * House totals
 * ------------------------------------------------------------------ */

export const houseTotals = {
  books: floor.length,
  activeBooks: floor.filter((b) => b.tradeCount > 0 || b.open.length > 0).length,
  backers: new Set(floor.flatMap((b) => b.vault.investors.map((i) => i.wallet)))
    .size,
  volumeSol: floor.reduce((sum, b) => sum + b.vault.volumeSol, 0),
  depositedSol: floor.reduce((sum, b) => sum + b.vault.depositedSol, 0),
  paidToManagersSol: floor.reduce((sum, b) => sum + b.vault.earningsSol, 0),
};

/* ------------------------------------------------------------------ *
 * Filtering, for the explore page and the home panel
 * ------------------------------------------------------------------ */

export type Sort = "seat" | "newest";

export function selectBooks(input: {
  focus?: Focus | "all";
  query?: string;
  sort?: Sort;
}): Book[] {
  const focus = input.focus ?? "all";
  const query = (input.query ?? "").trim().toLowerCase();

  let rows = floor;
  if (focus !== "all") rows = rows.filter((b) => b.vault.focus === focus);
  if (query) {
    rows = rows.filter(
      (b) =>
        b.vault.name.toLowerCase().includes(query) ||
        b.manager?.handle.toLowerCase().includes(query) ||
        b.ownerWallet.toLowerCase().startsWith(query),
    );
  }
  if (input.sort === "newest") {
    rows = [...rows].sort((a, b) => b.vault.openedAt - a.vault.openedAt);
  }
  return rows;
}

/* ------------------------------------------------------------------ *
 * Tokens
 * ------------------------------------------------------------------ */

export interface TokenRef {
  name: string;
  symbol: string;
  mint: string;
  tint: string;
  /** The token's own logo, or null if the chain had none to give. */
  logo: string | null;
  /** Last market cap the floor saw, in USD. */
  markMc: number;
}

const tokenIndex = new Map<string, TokenRef>();
for (const b of floor) {
  for (const p of b.vault.positions) {
    if (!tokenIndex.has(p.mint)) {
      tokenIndex.set(p.mint, {
        name: p.token,
        symbol: p.symbol,
        mint: p.mint,
        tint: p.tint,
        logo: p.logo,
        markMc: p.markMc,
      });
    }
  }
}

/** Every token the floor has touched, for the buy box's suggestions. */
export const tradedTokens: TokenRef[] = [...tokenIndex.values()].sort((a, b) =>
  a.name.localeCompare(b.name),
);

/**
 * Look a mint up.
 *
 * An unknown mint is not an error — pasting a fresh contract address is the
 * whole point of the buy box — so one is described rather than rejected.
 */
export function tokenByMint(mint: string): TokenRef {
  const known = tokenIndex.get(mint);
  if (known) return known;
  return {
    name: "Unlisted token",
    symbol: mint.slice(0, 4).toUpperCase(),
    mint,
    tint: "#7d8781",
    logo: null,
    markMc: 0,
  };
}
