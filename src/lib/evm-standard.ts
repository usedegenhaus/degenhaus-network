/**
 * Finding EVM wallets, without an adapter per wallet.
 *
 * The mirror image of ./wallet-standard: where Solana wallets announce
 * themselves through Wallet Standard, EVM wallets announce themselves through
 * EIP-6963 — the page asks, each installed wallet answers with its own name,
 * icon and an EIP-1193 provider.
 *
 * That matters more here than on the Solana side. Before EIP-6963 every wallet
 * fought over the single `window.ethereum` slot, so whoever loaded last won and
 * the visitor had no say. Asking properly means somebody with three wallets
 * installed gets three rows and picks one.
 *
 * Only three provider calls are ever made: which accounts, which chain, and
 * sign this text. No transaction is ever built, so nothing here can move funds.
 *
 * Specs: https://eips.ethereum.org/EIPS/eip-6963 and EIP-1193.
 */

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;
}

export interface EvmWallet {
  /** Reverse-DNS id from the wallet, unique per wallet. */
  rdns: string;
  name: string;
  /** Data URI supplied by the wallet itself. */
  icon: string;
  provider: Eip1193Provider;
}

interface AnnounceDetail {
  info: { uuid: string; name: string; icon: string; rdns: string };
  provider: Eip1193Provider;
}

const registry = new Map<string, EvmWallet>();

/**
 * Start listening, and ask anything already loaded to announce itself.
 * Returns a teardown function.
 */
export function discoverEvmWallets(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = (event: Event) => {
    const detail = (event as CustomEvent<AnnounceDetail>).detail;
    if (!detail?.info?.rdns || !detail.provider) return;
    if (registry.has(detail.info.rdns)) return;
    registry.set(detail.info.rdns, {
      rdns: detail.info.rdns,
      name: detail.info.name,
      icon: detail.info.icon,
      provider: detail.provider,
    });
    onChange();
  };

  window.addEventListener("eip6963:announceProvider", handler);
  window.dispatchEvent(new Event("eip6963:requestProvider"));

  return () =>
    window.removeEventListener("eip6963:announceProvider", handler);
}

export function knownEvmWallets(): EvmWallet[] {
  return [...registry.values()];
}

export function findEvmWallet(rdns: string): EvmWallet | undefined {
  return registry.get(rdns);
}

/** Whatever chain the wallet is currently pointed at, or null if it will not say. */
export async function currentChainId(
  wallet: EvmWallet,
): Promise<number | null> {
  try {
    const hex = (await wallet.provider.request({
      method: "eth_chainId",
    })) as string;
    const id = Number.parseInt(hex, 16);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * Connect, then sign whatever the callback returns for the account offered.
 *
 * Same shape as the Solana path on purpose: the house issues its challenge
 * only once the wallet has named an account and a chain, so the statement
 * shown in the wallet is the one that will be checked.
 */
export async function connectAndSignEvm(
  wallet: EvmWallet,
  message: (address: string, chainId: number | null) => Promise<string>,
): Promise<{ address: string; chainId: number | null; signature: string }> {
  const accounts = (await wallet.provider.request({
    method: "eth_requestAccounts",
  })) as string[];
  const address = accounts?.[0];
  if (!address) throw new Error("The wallet returned no account.");

  const chainId = await currentChainId(wallet);
  const text = await message(address, chainId);

  return { address, chainId, signature: await personalSign(wallet, address, text) };
}

/**
 * Sign with a wallet that is already connected.
 *
 * Used for every action after sign-in, so nothing is authorised on the
 * strength of an older signature.
 */
export async function signAsEvm(
  wallet: EvmWallet,
  address: string,
  text: string,
): Promise<string> {
  const accounts = (await wallet.provider.request({
    method: "eth_accounts",
  })) as string[];

  const matched = accounts?.find(
    (a) => a.toLowerCase() === address.toLowerCase(),
  );
  if (!matched) {
    // The extension switched accounts, or locked. Ask again rather than
    // signing as somebody else.
    const asked = (await wallet.provider.request({
      method: "eth_requestAccounts",
    })) as string[];
    if (!asked?.some((a) => a.toLowerCase() === address.toLowerCase())) {
      throw new Error("That wallet is no longer offering the signed-in account.");
    }
  }
  return personalSign(wallet, address, text);
}

/**
 * `personal_sign`, with the message as hex.
 *
 * Passing UTF-8 straight through is accepted by most wallets and mangled by a
 * few, and a mangled message is a signature over something the person did not
 * read. Hex removes the ambiguity.
 */
async function personalSign(
  wallet: EvmWallet,
  address: string,
  text: string,
): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const hex =
    "0x" +
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

  const signature = (await wallet.provider.request({
    method: "personal_sign",
    params: [hex, address],
  })) as string;

  if (!signature) throw new Error("The wallet returned no signature.");
  return signature;
}

/**
 * Follow the wallet's own account switch, so changing accounts in the
 * extension is reflected here instead of leaving a stale address on screen.
 */
export function watchEvmAccounts(
  wallet: EvmWallet,
  onAccounts: (address: string | null) => void,
): () => void {
  const provider = wallet.provider;
  if (!provider.on || !provider.removeListener) return () => {};

  const listener = (...args: unknown[]) => {
    const accounts = args[0] as string[] | undefined;
    onAccounts(accounts?.[0] ?? null);
  };

  try {
    provider.on("accountsChanged", listener);
    return () => provider.removeListener?.("accountsChanged", listener);
  } catch {
    return () => {};
  }
}
