/** Shapes shared by the seed data and everything that reads it. */

export type Focus = "memes" | "utilities" | "everything";

export interface Manager {
  id: string;
  /** Display handle, shown with an @ in front. */
  handle: string;
  /** Solana address the book is run from. */
  wallet: string;
  /** The house has confirmed who runs this book. */
  verified: boolean;
}

export interface Position {
  id: string;
  token: string;
  symbol: string;
  /** Mint address of the traded token. */
  mint: string;
  /** Colour used for the fallback token tile. */
  tint: string;
  /**
   * The token's own mark, when the floor has one drawn for it.
   *
   * Null for anything bought by pasting an address the house has never seen —
   * which is most of what a real book would hold, so the fallback tile is the
   * normal case rather than an error state.
   */
  logo: string | null;
  /** SOL put into the position. */
  costSol: number;
  /** SOL taken out. Zero while the position is open. */
  exitSol: number;
  /** Hours from first buy to final sell. */
  heldHours: number;
  /** Entry market cap in USD. */
  entryMc: number;
  /** Market cap in USD now, or at the final sell for a closed position. */
  markMc: number;
  open: boolean;
}

export interface Investor {
  /** Backer's Solana address. */
  wallet: string;
  /** Principal still in the book, in SOL. */
  stakeSol: number;
  /** Realised profit and loss on that stake, in SOL. */
  pnlSol: number;
}

export interface Vault {
  id: string;
  name: string;
  managerId: string;
  focus: Focus;
  /** Manager's cut of realised profit, in percent. */
  profitFee: number;
  /** The house has reviewed this book. */
  verified: boolean;
  /** Free SOL sitting in the book, not yet in a position. */
  freeSol: number;
  /** Everything backers have put in, net of what they have taken out. */
  depositedSol: number;
  /** Profit fees the manager has collected so far, in SOL. */
  earningsSol: number;
  /** Every buy and every sell, added up, in SOL. */
  volumeSol: number;
  /** House points — what the floor is ranked by. */
  points: number;
  /** Change in the book's value over the last day, in percent. */
  dayChangePct: number;
  /** Unix milliseconds. Used by the "newest" sort. */
  openedAt: number;
  investors: Investor[];
  positions: Position[];
}
