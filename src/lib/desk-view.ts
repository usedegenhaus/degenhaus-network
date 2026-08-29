/**
 * The desk, shaped for the browser.
 *
 * The cookie holds only what cannot be recomputed. Everything the interface
 * actually shows — marks, profit and loss, what a book is worth — is worked
 * out here at request time, so the client never has to repeat the house's
 * arithmetic and the two can never disagree.
 */

import { book, usd } from "@/data/floor";
import {
  markDesk,
  markPosition,
  round,
  type Desk,
  type DeskEntry,
} from "@/lib/desk";

export interface PositionView {
  id: string;
  token: string;
  symbol: string;
  mint: string;
  tint: string;
  logo: string | null;
  costSol: number;
  valueSol: number;
  pnlSol: number;
  roi: number;
  openedAt: number;
}

export interface BookView {
  name: string;
  focus: string;
  profitFee: number;
  openedAt: number;
  freeSol: number;
  positions: PositionView[];
  /** Free SOL plus what the open positions are marked at. */
  valueSol: number;
}

export interface StakeView {
  vaultId: string;
  vaultName: string;
  seat: number;
  profitFee: number;
  principalSol: number;
  valueSol: number;
  pnlSol: number;
  bankableSol: number;
  feeSol: number;
  withdrawableSol: number;
  bankedSol: number;
  backedAt: number;
}

export interface DeskView {
  address: string;
  balanceSol: number;
  balanceUsd: number;
  withdrawnSol: number;
  book: BookView | null;
  stakes: StakeView[];
  history: DeskEntry[];
  totals: {
    /** Principal across every stake. */
    principalSol: number;
    /** What those stakes are worth now. */
    valueSol: number;
    /** Value less principal, plus everything already banked. */
    lifetimeSol: number;
  };
}

export function viewDesk(desk: Desk, address: string, now: number): DeskView {
  const stakes = markDesk(desk, now);

  const positions: PositionView[] = (desk.book?.positions ?? []).map((p) => {
    const valueSol = markPosition(p, now);
    return {
      id: p.id,
      token: p.token,
      symbol: p.symbol,
      mint: p.mint,
      tint: p.tint,
      logo: p.logo,
      costSol: p.costSol,
      valueSol,
      pnlSol: round(valueSol - p.costSol),
      roi: p.costSol > 0 ? (valueSol - p.costSol) / p.costSol : 0,
      openedAt: p.openedAt,
    };
  });

  const principalSol = round(
    stakes.reduce((sum, s) => sum + s.principalSol, 0),
  );
  const valueSol = round(stakes.reduce((sum, s) => sum + s.valueSol, 0));
  const bankedSol = round(stakes.reduce((sum, s) => sum + s.bankedSol, 0));

  return {
    address,
    balanceSol: round(desk.balanceSol),
    balanceUsd: usd(desk.balanceSol),
    withdrawnSol: round(desk.withdrawnSol),
    book: desk.book
      ? {
          name: desk.book.name,
          focus: desk.book.focus,
          profitFee: desk.book.profitFee,
          openedAt: desk.book.openedAt,
          freeSol: round(desk.book.freeSol),
          positions,
          valueSol: round(
            desk.book.freeSol + positions.reduce((s, p) => s + p.valueSol, 0),
          ),
        }
      : null,
    stakes: stakes.map((s) => ({
      vaultId: s.vaultId,
      vaultName: s.vault.vault.name,
      seat: s.vault.seat,
      profitFee: s.vault.vault.profitFee,
      principalSol: round(s.principalSol),
      valueSol: s.valueSol,
      pnlSol: s.pnlSol,
      bankableSol: s.bankableSol,
      feeSol: s.feeSol,
      withdrawableSol: s.withdrawableSol,
      bankedSol: round(s.bankedSol),
      backedAt: s.backedAt,
    })),
    history: desk.history,
    totals: {
      principalSol,
      valueSol,
      lifetimeSol: round(valueSol - principalSol + bankedSol),
    },
  };
}

/** Name of a book on the floor, for receipts and signed statements. */
export function bookName(vaultId: string | undefined): string | undefined {
  if (!vaultId) return undefined;
  return book(vaultId)?.vault.name;
}
