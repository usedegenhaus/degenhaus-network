/**
 * The chains the house sits on.
 *
 * Two families, because they sign differently and nothing else about them
 * matters here: Solana signs ed25519 through Wallet Standard, and the EVM
 * chains sign secp256k1 through EIP-1193 wallets found by EIP-6963.
 *
 * The house does no transactions — sign-in and per-action authorisation are
 * both message signatures — so there is no RPC endpoint, no gas, and nothing
 * that needs a chain to be reachable. A chain is a label and a signing family.
 */

export type Family = "solana" | "evm";

export interface Chain {
  id: string;
  family: Family;
  label: string;
  /** Short form for chips, where the full name will not fit. */
  short: string;
  /**
   * EIP-155 chain id, for EVM chains whose id we can state with confidence.
   *
   * `null` means the house does not hard-code one. That is not a gap to fill in
   * with a guess: the id is read from the wallet at sign-in and written into
   * the statement being signed, so a wrong constant here would put a false
   * claim in front of somebody about to sign. Set it only when confirmed.
   */
  evmChainId: number | null;
  /** Ticker of the chain's own coin, for figures. */
  coin: string;
}

export const CHAINS: Chain[] = [
  {
    id: "solana",
    family: "solana",
    label: "Solana",
    short: "SOL",
    evmChainId: null,
    coin: "SOL",
  },
  {
    id: "robinhood",
    family: "evm",
    label: "Robinhood Chain",
    short: "RH",
    // Left unset deliberately — see the note on the field above.
    evmChainId: null,
    coin: "ETH",
  },
  {
    id: "bnb",
    family: "evm",
    label: "BNB Smart Chain",
    short: "BNB",
    evmChainId: 56,
    coin: "BNB",
  },
];

const byId = new Map(CHAINS.map((c) => [c.id, c]));

export function chain(id: string): Chain | undefined {
  return byId.get(id);
}

/** Chain ids we can name from an EIP-155 id alone. */
const EVM_LABELS = new Map<number, string>([
  [1, "Ethereum"],
  [56, "BNB Smart Chain"],
  [137, "Polygon"],
  [8453, "Base"],
  [42161, "Arbitrum One"],
  [10, "OP Mainnet"],
]);

/**
 * Name whatever an EVM wallet says it is connected to.
 *
 * Falls back to the number rather than inventing a name, so a chain the house
 * has not been told about reads as unknown instead of reading as wrong.
 */
export function evmChainLabel(chainId: number | null): string {
  if (chainId === null) return "an EVM chain";
  for (const c of CHAINS) {
    if (c.family === "evm" && c.evmChainId === chainId) return c.label;
  }
  return EVM_LABELS.get(chainId) ?? `EVM chain ${chainId}`;
}

/** Explorer for an address, where the house knows of one. */
export function explorerUrl(
  family: Family,
  address: string,
  chainId: number | null,
): string | null {
  if (family === "solana") return `https://solscan.io/account/${address}`;
  if (chainId === 1) return `https://etherscan.io/address/${address}`;
  if (chainId === 56) return `https://bscscan.com/address/${address}`;
  if (chainId === 8453) return `https://basescan.org/address/${address}`;
  if (chainId === 42161) return `https://arbiscan.io/address/${address}`;
  return null;
}
