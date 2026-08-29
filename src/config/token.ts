/**
 * The house token.
 *
 * `mint` is the one value to change when the token goes live — the market
 * links below are all built from it, so nothing else needs touching.
 */
export const token = {
  name: "DegenHaus",
  symbol: "DEGENS",
  ticker: "$DEGENS",
  decimals: 6,
  supply: 1_000_000_000,
  /**
   * PLACEHOLDER — swap this for the real mint address once the token is
   * launched. Every market link on the site is derived from it.
   */
  mint: "DegenHausPLACEHoLDERMintAddre55Repl4ceMe111",
  /** Marked so the UI can say "not live yet" instead of linking into nothing. */
  live: false,
} as const;

export const marketLinks = {
  dexscreener: `https://dexscreener.com/solana/${token.mint}`,
  pumpfun: `https://pump.fun/coin/${token.mint}`,
  solscan: `https://solscan.io/token/${token.mint}`,
  jupiter: `https://jup.ag/swap/SOL-${token.mint}`,
} as const;

/**
 * What the house charges and caps.
 *
 * Read by the vault form, the docs page and the fee copy, so the three can
 * never drift apart.
 */
export const houseRules = {
  /** Highest profit fee a manager may set on their own book. */
  maxProfitFee: 25,
  /** What a new book is pre-filled with. */
  defaultProfitFee: 15,
  /** Cut of trading volume routed back to whoever referred the trader. */
  referralShare: 0.25,
  /** There is no management fee and no minimum ticket. */
  managementFee: 0,
} as const;
