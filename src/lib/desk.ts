/**
 * A signed-in wallet's own corner of the house.
 *
 * The floor itself is fixed seed data, but what *you* do on it is not: the
 * book you open, the seats you back, what you buy and sell. That state lives
 * in an HMAC-signed httpOnly cookie rather than a database, which keeps the
 * house deployable anywhere and keeps one visitor's desk out of another's.
 *
 * Two things are worth being plain about, because the interface says them too:
 *
 *   - The balance is paper. No SOL is transferred, held or custodied. The
 *     house has no key to anybody's wallet and never asks for one.
 *   - Every change below is applied only after the wallet has signed a
 *     statement naming the exact action. See ./tickets.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { book, type Book } from "@/data/floor";
import { houseRules } from "@/config/token";

export const DESK_COOKIE = "degenhaus_desk";
export const DESK_TTL_S = 30 * 24 * 60 * 60;

/** What a new desk is opened with, in paper SOL. */
export const OPENING_BALANCE = 25;

export interface DeskPosition {
  id: string;
  token: string;
  symbol: string;
  mint: string;
  tint: string;
  logo: string | null;
  costSol: number;
  entryMc: number;
  openedAt: number;
}

export interface DeskBook {
  name: string;
  focus: "memes" | "utilities" | "everything";
  /** Fixed when the book is opened; the form will not reopen it. */
  profitFee: number;
  openedAt: number;
  /** SOL in the book but not in a position. */
  freeSol: number;
  positions: DeskPosition[];
}

export interface DeskStake {
  vaultId: string;
  /** Principal currently in the book. */
  principalSol: number;
  /**
   * What the stake was worth the last time it was touched, and when.
   *
   * Drift is measured from this checkpoint rather than from the day the stake
   * was opened, so banking profit actually removes it instead of leaving it
   * available to bank again on the next click.
   */
  checkpointSol: number;
  checkpointAt: number;
  /**
   * The high-water mark. Profit is what the stake is worth above this line,
   * which is what makes the manager's fee a fee on gains and not on principal.
   */
  highWaterSol: number;
  /** Profit already taken out of this stake, net of fee. */
  bankedSol: number;
  backedAt: number;
}

export interface DeskEntry {
  /** Short kind, kept short because this rides in a cookie. */
  kind:
    | "open-book"
    | "back"
    | "withdraw"
    | "bank"
    | "compound"
    | "buy"
    | "sell"
    | "fund-book"
    | "pull-book";
  label: string;
  sol: number;
  at: number;
}

export interface Desk {
  balanceSol: number;
  book: DeskBook | null;
  stakes: DeskStake[];
  history: DeskEntry[];
  /** Everything ever taken out of a book, principal and profit. */
  withdrawnSol: number;
}

export function emptyDesk(): Desk {
  return {
    balanceSol: OPENING_BALANCE,
    book: null,
    stakes: [],
    history: [],
    withdrawnSol: 0,
  };
}

/* ------------------------------------------------------------------ *
 * Marking a stake
 * ------------------------------------------------------------------ */

/**
 * What a book has returned on the money put into it, as a ratio.
 *
 * Taken from the book's own closed trades rather than invented per visitor, so
 * two people backing the same seat are marked the same way.
 */
export function bookReturn(b: Book): number {
  const base = Math.max(b.vault.depositedSol, 1);
  return b.realisedSol / base;
}

export interface MarkedStake extends DeskStake {
  vault: Book;
  /** What the stake is worth right now. */
  valueSol: number;
  /** Value less principal. Negative is a book that is down. */
  pnlSol: number;
  /** Profit that can be taken out today, before the fee. */
  bankableSol: number;
  /** The manager's cut of that, at this book's fee. */
  feeSol: number;
  /**
   * What can leave the stake without going through the fee.
   *
   * Capped at the high-water mark as well as at the stake's value: money above
   * the mark is profit, and profit leaves through `bank`, where the manager is
   * paid. Capping at the value too is what lets somebody exit a book that is
   * down — they get what the stake is worth, not what they wish it were.
   */
  withdrawableSol: number;
}

/**
 * Mark one stake.
 *
 * The stake drifts from its last checkpoint, tilted by how the book has
 * actually done — so a seat with a losing history is a slow way to lose paper
 * SOL rather than a free option.
 */
export function markStake(stake: DeskStake, now: number): MarkedStake | null {
  const vault = book(stake.vaultId);
  if (!vault) return null;

  const valueSol = round(
    stake.checkpointSol *
      drift(
        `stake:${stake.vaultId}:${stake.backedAt}`,
        stake.checkpointAt,
        now,
        bookReturn(vault),
      ),
  );
  const bankableSol = round(Math.max(0, valueSol - stake.highWaterSol));

  return {
    ...stake,
    vault,
    valueSol,
    pnlSol: round(valueSol - stake.principalSol),
    bankableSol,
    feeSol: round(bankableSol * (vault.vault.profitFee / 100)),
    withdrawableSol: round(Math.min(valueSol, stake.highWaterSol)),
  };
}

export function markDesk(desk: Desk, now: number): MarkedStake[] {
  return desk.stakes
    .map((s) => markStake(s, now))
    .filter((s): s is MarkedStake => s !== null);
}

export function round(value: number, places = 4): number {
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

/* ------------------------------------------------------------------ *
 * Cookie: base64url(payload).hmac
 *
 * Same shape as the session cookie, and signed with the same key: a desk that
 * has been edited in the browser will not verify, so it cannot be used to
 * conjure a balance.
 * ------------------------------------------------------------------ */

function secret(): string {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 32) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET is missing or shorter than 32 characters. Desk state " +
        "cannot be signed safely without it.",
    );
  }
  return "degenhaus-development-only-not-a-secret";
}

function mac(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** Keep the cookie inside a browser's 4KB budget, newest kept. */
const HISTORY_LIMIT = 10;
const POSITION_LIMIT = 12;

export function encodeDesk(desk: Desk, address: string): string {
  const trimmed: Desk = {
    ...desk,
    history: desk.history.slice(0, HISTORY_LIMIT),
    book: desk.book
      ? { ...desk.book, positions: desk.book.positions.slice(0, POSITION_LIMIT) }
      : null,
  };
  const payload = Buffer.from(
    JSON.stringify({ a: address, d: trimmed }),
  ).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

/**
 * Read the desk back, for one address only.
 *
 * The signed-in address is baked into the payload: a desk cookie kept after a
 * wallet switch belongs to the old address and is discarded rather than
 * handed to whoever signed in next.
 */
export function decodeDesk(
  cookie: string | undefined,
  address: string,
): Desk | null {
  if (!cookie) return null;
  const [payload, given] = cookie.split(".");
  if (!payload || !given) return null;

  const expected = Buffer.from(mac(payload));
  const supplied = Buffer.from(given);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied))
    return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    ) as { a?: string; d?: Desk };
    if (!parsed.d || parsed.a !== address) return null;
    return parsed.d;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * House rules, applied
 * ------------------------------------------------------------------ */

export function log(desk: Desk, entry: DeskEntry): void {
  desk.history = [entry, ...desk.history].slice(0, HISTORY_LIMIT);
}

export function maxProfitFee(): number {
  return houseRules.maxProfitFee;
}

/* ------------------------------------------------------------------ *
 * Paper marks
 *
 * The floor's own trades are fixed, so a desk position that never moved
 * would make the sell button meaningless. Instead a paper position is
 * marked by a deterministic function of its id and how long it has been
 * open — the same inputs always give the same mark, so the number does
 * not jump around between two requests a second apart, but it does move
 * over the course of a sitting.
 *
 * It is a stand-in for a price feed, and the interface says so.
 * ------------------------------------------------------------------ */

/** Deterministic 0–1 from any two inputs. */
function hash01(seed: string, step: number): number {
  let h = 2166136261 ^ step;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * How far a paper mark has drifted since `from`.
 *
 * `bias` tilts the drift the way the book has historically gone, so backing a
 * seat that has lost money for everyone else does not quietly print.
 */
export function drift(
  seed: string,
  from: number,
  now: number,
  bias = 0,
): number {
  const hours = Math.max(0, (now - from) / 3_600_000);
  const step = Math.floor(hours * 12); // a fresh mark every five minutes
  const amplitude = Math.min(0.85, 0.05 * Math.sqrt(hours + 1));
  const wobble = (hash01(seed, step) * 2 - 1) * amplitude;
  const trend = bias * Math.min(1, hours / 168);
  return clamp(1 + wobble + trend, 0.02, 25);
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** What one of your own open positions is worth right now. */
export function markPosition(p: DeskPosition, now: number): number {
  return round(p.costSol * drift(`position:${p.id}`, p.openedAt, now));
}
