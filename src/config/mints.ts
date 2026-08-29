/**
 * The tokens the floor trades.
 *
 * Real Solana mints, listed by address only. Everything shown about them —
 * name, symbol, logo, market cap — is resolved from the chain by
 * `scripts/sync-tokens.mjs` and written to `src/data/tokens.generated.ts`.
 * Nothing here describes a token; the chain does that.
 *
 * `slug` is only the filename its logo lands under, kept stable so an image
 * does not change path when a project renames itself.
 *
 * To add one: put its mint here and re-run the sync. If the chain has no
 * metadata for it, the run says so and leaves it out rather than inventing
 * anything.
 */

export interface MintEntry {
  mint: string;
  slug: string;
}

export const MINTS: MintEntry[] = [
  { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", slug: "bonk" },
  { mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", slug: "wif" },
  { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", slug: "jup" },
  { mint: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", slug: "popcat" },
  { mint: "MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5", slug: "mew" },
  { mint: "ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82", slug: "bome" },
  { mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", slug: "pyth" },
  { mint: "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", slug: "jto" },
  { mint: "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", slug: "fartcoin" },
  { mint: "2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump", slug: "pnut" },
  { mint: "CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump", slug: "goat" },
  { mint: "hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux", slug: "hnt" },
  { mint: "KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS", slug: "kmno" },
  { mint: "DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7", slug: "drift" },
  { mint: "TNSRxcUxoT9xBG3de7PiJyTDYu7kskLqcpddxnEJAS6", slug: "tnsr" },
  { mint: "CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu", slug: "cloud" },
  { mint: "ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY", slug: "moodeng" },
  { mint: "METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m", slug: "mplx" },
  { mint: "AZsHEMXd36Bj1EMNXhowJajpUXzrKcK57wW4ZGXVa7yR", slug: "guac" },
  { mint: "27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4", slug: "jlp" },
];
