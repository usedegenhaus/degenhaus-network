/**
 * Applying a signed ticket to a desk.
 *
 * By the time anything here runs, the signature has already been checked
 * against the statement the house issued. What is left is the house's own
 * arithmetic: is there enough to spend, does the book exist, does the fee come
 * off before or after. Every path either returns a new desk or a sentence
 * explaining why it did not — never a silent no-op.
 */

import { book, tokenByMint } from "@/data/floor";
import { houseRules } from "@/config/token";
import {
  markPosition,
  markStake,
  round,
  type Desk,
  type DeskStake,
} from "@/lib/desk";
import type { TicketRequest } from "@/lib/tickets";

export interface Applied {
  desk: Desk;
  /** What to tell the person who signed it. */
  receipt: string;
}

export class TicketError extends Error {}

function fail(message: string): never {
  throw new TicketError(message);
}

/** A detached snapshot, so a rejected ticket cannot leave half a change behind. */
function snapshot(desk: Desk): Desk {
  return JSON.parse(JSON.stringify(desk)) as Desk;
}

export function applyTicket(
  input: Desk,
  ticket: TicketRequest,
  now: number,
): Applied {
  const desk = snapshot(input);

  switch (ticket.kind) {
    case "open-book":
      return openBook(desk, ticket, now);
    case "fund-book":
      return fundBook(desk, ticket, now);
    case "pull-book":
      return pullBook(desk, ticket, now);
    case "buy":
      return buy(desk, ticket, now);
    case "sell":
      return sell(desk, ticket, now);
    case "back":
      return back(desk, ticket, now);
    case "withdraw":
      return withdraw(desk, ticket, now);
    case "bank":
      return bank(desk, ticket, now);
    case "compound":
      return compound(desk, ticket, now);
  }
}

/* ---- running a book ---- */

function openBook(desk: Desk, t: TicketRequest, now: number): Applied {
  if (desk.book) fail("You already run a book. The house allows one each.");
  if (!t.name) fail("A book needs a name.");
  if (t.fee === undefined) fail("A book needs a profit fee.");
  if (t.fee > houseRules.maxProfitFee)
    fail(`The house caps the profit fee at ${houseRules.maxProfitFee}%.`);

  desk.book = {
    name: t.name,
    focus: t.focus ?? "everything",
    profitFee: t.fee,
    openedAt: now,
    freeSol: 0,
    positions: [],
  };
  desk.history = [
    { kind: "open-book", label: t.name, sol: 0, at: now },
    ...desk.history,
  ];
  return { desk, receipt: `${t.name} is open. Fund it to unlock the desk.` };
}

function fundBook(desk: Desk, t: TicketRequest, now: number): Applied {
  const b = desk.book ?? fail("Open a book first.");
  const amount = t.amount ?? fail("Say how much.");
  if (amount > desk.balanceSol)
    fail(`Your balance is ${round(desk.balanceSol, 3)} SOL.`);

  desk.balanceSol = round(desk.balanceSol - amount);
  b.freeSol = round(b.freeSol + amount);
  desk.history = [
    { kind: "fund-book", label: b.name, sol: amount, at: now },
    ...desk.history,
  ];
  return { desk, receipt: `${amount} SOL moved into ${b.name}.` };
}

function pullBook(desk: Desk, t: TicketRequest, now: number): Applied {
  const b = desk.book ?? fail("You do not run a book.");
  const amount = t.amount ?? fail("Say how much.");
  if (amount > b.freeSol)
    fail(`Only ${round(b.freeSol, 3)} SOL is free in the book.`);

  b.freeSol = round(b.freeSol - amount);
  desk.balanceSol = round(desk.balanceSol + amount);
  desk.history = [
    { kind: "pull-book", label: b.name, sol: amount, at: now },
    ...desk.history,
  ];
  return { desk, receipt: `${amount} SOL is back on your balance.` };
}

function buy(desk: Desk, t: TicketRequest, now: number): Applied {
  const b = desk.book ?? fail("Open a book before you trade.");
  const amount = t.amount ?? fail("Say how much to spend.");
  const mint = t.mint ?? fail("Paste a token address.");
  if (amount > b.freeSol)
    fail(`The book has ${round(b.freeSol, 3)} SOL free.`);
  if (b.positions.length >= 12)
    fail("Twelve open positions is the limit. Close one first.");

  const token = tokenByMint(mint);
  b.freeSol = round(b.freeSol - amount);
  b.positions = [
    {
      id: `d${now.toString(36)}${b.positions.length}`,
      token: token.name,
      symbol: token.symbol,
      mint,
      tint: token.tint,
      logo: token.logo,
      costSol: amount,
      entryMc: token.markMc,
      openedAt: now,
    },
    ...b.positions,
  ];
  desk.history = [
    { kind: "buy", label: token.symbol, sol: amount, at: now },
    ...desk.history,
  ];
  return { desk, receipt: `Bought ${token.symbol} for ${amount} SOL.` };
}

function sell(desk: Desk, t: TicketRequest, now: number): Applied {
  const b = desk.book ?? fail("You do not run a book.");
  const share = (t.sharePct ?? 100) / 100;
  const position =
    b.positions.find((p) => p.id === t.positionId) ??
    fail("That position is already closed.");

  const value = markPosition(position, now);
  const proceeds = round(value * share);
  const soldCost = round(position.costSol * share);

  b.freeSol = round(b.freeSol + proceeds);
  if (share >= 0.999) {
    b.positions = b.positions.filter((p) => p.id !== position.id);
  } else {
    position.costSol = round(position.costSol - soldCost);
  }

  desk.history = [
    { kind: "sell", label: position.symbol, sol: proceeds, at: now },
    ...desk.history,
  ];
  const move = proceeds - soldCost;
  return {
    desk,
    receipt: `Sold ${t.sharePct ?? 100}% of ${position.symbol} for ${proceeds} SOL — ${
      move >= 0 ? `up ${round(move, 3)}` : `down ${round(-move, 3)}`
    } SOL on the slice.`,
  };
}

/* ---- backing someone else's book ---- */

function back(desk: Desk, t: TicketRequest, now: number): Applied {
  const amount = t.amount ?? fail("Say how much.");
  const vaultId = t.vaultId ?? fail("Pick a book.");
  const target = book(vaultId) ?? fail("That book is not on the floor.");
  if (amount > desk.balanceSol)
    fail(`Your balance is ${round(desk.balanceSol, 3)} SOL.`);

  desk.balanceSol = round(desk.balanceSol - amount);
  const existing = desk.stakes.find((s) => s.vaultId === vaultId);

  if (existing) {
    const marked = markStake(existing, now);
    const value = marked ? marked.valueSol : existing.checkpointSol;
    existing.principalSol = round(existing.principalSol + amount);
    existing.checkpointSol = round(value + amount);
    existing.checkpointAt = now;
    existing.highWaterSol = round(existing.highWaterSol + amount);
  } else {
    const stake: DeskStake = {
      vaultId,
      principalSol: amount,
      checkpointSol: amount,
      checkpointAt: now,
      highWaterSol: amount,
      bankedSol: 0,
      backedAt: now,
    };
    desk.stakes = [...desk.stakes, stake];
  }

  desk.history = [
    { kind: "back", label: target.vault.name, sol: amount, at: now },
    ...desk.history,
  ];
  return { desk, receipt: `You are backing ${target.vault.name}.` };
}

function withdraw(desk: Desk, t: TicketRequest, now: number): Applied {
  const amount = t.amount ?? fail("Say how much.");
  const vaultId = t.vaultId ?? fail("Pick a book.");
  const stake =
    desk.stakes.find((s) => s.vaultId === vaultId) ??
    fail("You have nothing in that book.");
  const marked = markStake(stake, now) ?? fail("That book is not on the floor.");

  if (amount > marked.withdrawableSol) {
    // Two different reasons, two different sentences — "too much" is not a
    // useful thing to tell somebody who is trying to get out of a book.
    fail(
      marked.valueSol < stake.highWaterSol
        ? `That stake is worth ${round(marked.valueSol, 3)} SOL right now, and that is all that can come out.`
        : `${round(marked.withdrawableSol, 3)} SOL can leave without a fee. Bank the profit above it first.`,
    );
  }

  stake.principalSol = round(Math.max(0, stake.principalSol - amount));
  stake.checkpointSol = round(marked.valueSol - amount);
  stake.checkpointAt = now;
  stake.highWaterSol = round(Math.max(0, stake.highWaterSol - amount));

  desk.balanceSol = round(desk.balanceSol + amount);
  desk.withdrawnSol = round(desk.withdrawnSol + amount);
  if (stake.principalSol <= 0.0001 && stake.checkpointSol <= 0.0001) {
    desk.stakes = desk.stakes.filter((s) => s.vaultId !== vaultId);
  }

  const target = book(vaultId);
  desk.history = [
    {
      kind: "withdraw",
      label: target?.vault.name ?? vaultId,
      sol: amount,
      at: now,
    },
    ...desk.history,
  ];
  return {
    desk,
    receipt: `${amount} SOL is back on your balance. Nothing was charged — the fee only ever touches profit.`,
  };
}

function bank(desk: Desk, t: TicketRequest, now: number): Applied {
  const vaultId = t.vaultId ?? fail("Pick a book.");
  const stake =
    desk.stakes.find((s) => s.vaultId === vaultId) ??
    fail("You have nothing in that book.");
  const marked = markStake(stake, now) ?? fail("That book is not on the floor.");
  if (marked.bankableSol <= 0.0001)
    fail("There is no profit above your high-water mark yet.");

  const net = round(marked.bankableSol - marked.feeSol);
  stake.checkpointSol = round(marked.valueSol - marked.bankableSol);
  stake.checkpointAt = now;
  stake.bankedSol = round(stake.bankedSol + net);

  desk.balanceSol = round(desk.balanceSol + net);
  desk.withdrawnSol = round(desk.withdrawnSol + net);
  desk.history = [
    { kind: "bank", label: marked.vault.vault.name, sol: net, at: now },
    ...desk.history,
  ];
  return {
    desk,
    receipt: `${net} SOL banked. ${marked.feeSol} SOL went to the manager at ${marked.vault.vault.profitFee}%.`,
  };
}

function compound(desk: Desk, t: TicketRequest, now: number): Applied {
  const vaultId = t.vaultId ?? fail("Pick a book.");
  const stake =
    desk.stakes.find((s) => s.vaultId === vaultId) ??
    fail("You have nothing in that book.");
  const marked = markStake(stake, now) ?? fail("That book is not on the floor.");
  if (marked.bankableSol <= 0.0001)
    fail("There is no profit above your high-water mark yet.");

  const net = round(marked.bankableSol - marked.feeSol);
  stake.principalSol = round(stake.principalSol + net);
  stake.checkpointSol = round(marked.valueSol - marked.feeSol);
  stake.checkpointAt = now;
  stake.highWaterSol = round(stake.checkpointSol);

  desk.history = [
    { kind: "compound", label: marked.vault.vault.name, sol: net, at: now },
    ...desk.history,
  ];
  return {
    desk,
    receipt: `${net} SOL is now principal in ${marked.vault.vault.name}.`,
  };
}
