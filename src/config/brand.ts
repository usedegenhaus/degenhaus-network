/**
 * Everything that carries the name of the house.
 *
 * One place, so a rename never leaves a stale label in a corner of the UI.
 */
export const brand = {
  name: "Degenhaus",
  wordmark: "DEGENHAUS.FUND",
  tagline: "Back a book, or run one.",
  domain: "degenhaus.fund",
  url: "https://degenhaus.fund",
  /** Shown under the wordmark in the footer. */
  motto: "The floor never closes.",
  links: {
    x: "https://x.com/usedegenhaus",
    github: "https://github.com/",
    streamflow: "https://app.streamflow.finance/contract/solana/mainnet/",
  },
} as const;
