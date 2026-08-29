"use client";

/**
 * The wallet, from the browser's side.
 *
 * Two jobs, and they are deliberately separate:
 *
 *   Signing in — connect, ask the house for a nonce, sign the statement it
 *   returns, and let the server open a session from the verified signature.
 *
 *   Signing a ticket — every action afterwards asks the wallet again, for a
 *   statement naming that one action. A session says who you are; it never
 *   says what you agreed to.
 *
 * Two families sit behind one interface. Solana wallets are found through
 * Wallet Standard and sign ed25519; EVM wallets are found through EIP-6963 and
 * sign secp256k1 through `personal_sign`. Everything above this file works in
 * terms of an address, a family and "sign this text" — nothing else in the app
 * knows which chain a visitor arrived on.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import bs58 from "bs58";
import {
  connectAndSign,
  discoverWallets,
  findWallet,
  knownWallets,
  releaseWallet,
  signAs,
  watchAccounts,
} from "@/lib/wallet-standard";
import {
  connectAndSignEvm,
  currentChainId,
  discoverEvmWallets,
  findEvmWallet,
  knownEvmWallets,
  signAsEvm,
  watchEvmAccounts,
} from "@/lib/evm-standard";
import { evmChainLabel, type Family } from "@/config/chains";
import type { DeskView } from "@/lib/desk-view";
import type { TicketRequest } from "@/lib/tickets";
import { shortAddress } from "@/lib/format";

const WALLET_HINT_KEY = "degenhaus.wallet";

export interface CuratedWallet {
  id: string;
  name: string;
  icon: string;
  site: string;
  family: Family;
}

/**
 * Wallets the picker offers when nothing is installed.
 *
 * Installed wallets are found by asking, not by this list — it only decides
 * what somebody with an empty browser is shown, and where to send them.
 */
export const CURATED_WALLETS: CuratedWallet[] = [
  {
    id: "phantom",
    name: "Phantom",
    icon: "/images/wallets/phantom.webp",
    site: "https://phantom.com/",
    family: "solana",
  },
  {
    id: "solflare",
    name: "Solflare",
    icon: "/images/wallets/solflare.webp",
    site: "https://www.solflare.com/",
    family: "solana",
  },
  {
    id: "backpack",
    name: "Backpack",
    icon: "/images/wallets/backpack.webp",
    site: "https://backpack.app/",
    family: "solana",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    icon: "/images/wallets/jupiter.webp",
    site: "https://jup.ag/wallet",
    family: "solana",
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    icon: "/images/wallets/coinbase.webp",
    site: "https://www.coinbase.com/wallet",
    family: "evm",
  },
  {
    id: "trust",
    name: "Trust",
    icon: "/images/wallets/trust.webp",
    site: "https://trustwallet.com/download",
    family: "evm",
  },
  {
    id: "exodus",
    name: "Exodus",
    icon: "/images/wallets/exodus.webp",
    site: "https://www.exodus.com/",
    family: "evm",
  },
  {
    id: "nightly",
    name: "Nightly",
    icon: "/images/wallets/nightly.webp",
    site: "https://nightly.app/",
    family: "evm",
  },
];

export interface WalletOption extends CuratedWallet {
  /** Set when the wallet is installed and able to sign. */
  installed: boolean;
  /** Wallet Standard name, or EIP-6963 rdns — whichever family it is. */
  handle?: string;
}

interface ConnectedWallet {
  id: string;
  name: string;
  icon: string;
  family: Family;
  handle: string;
}

export interface TicketResult {
  ok: boolean;
  /** What happened, in a sentence, either way. */
  message: string;
}

interface WalletState {
  connected: boolean;
  address: string | null;
  short: string;
  family: Family | null;
  chainId: number | null;
  /** What to call the chain this session is on. */
  chainLabel: string;
  wallet: ConnectedWallet | null;
  /** False until the session has been checked, so nothing flashes signed-out. */
  ready: boolean;
  options: WalletOption[];
  modalOpen: boolean;
  signing: boolean;
  notice: string | null;
  desk: DeskView | null;
  deskLoading: boolean;
  openModal: () => void;
  closeModal: () => void;
  connect: (option: WalletOption) => Promise<void>;
  disconnect: () => Promise<void>;
  /** Prepare a ticket, have the wallet sign it, submit it. */
  submit: (ticket: TicketRequest) => Promise<TicketResult>;
  refreshDesk: () => Promise<void>;
}

const Ctx = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [wallet, setWallet] = useState<ConnectedWallet | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [signing, setSigning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [desk, setDesk] = useState<DeskView | null>(null);
  const [deskLoading, setDeskLoading] = useState(false);
  const [detected, setDetected] = useState(0);

  const unwatch = useRef<() => void>(() => {});
  // Lets the account watcher reach the current sign-out without depending on
  // it, which would rebuild the watcher on every address change.
  const disconnectRef = useRef<() => Promise<void>>(async () => {});

  const bump = useCallback(() => setDetected((n) => n + 1), []);
  useEffect(() => discoverWallets(bump), [bump]);
  useEffect(() => discoverEvmWallets(bump), [bump]);

  const refreshDesk = useCallback(async () => {
    setDeskLoading(true);
    try {
      const res = await fetch("/api/desk");
      setDesk(res.ok ? ((await res.json()) as DeskView) : null);
    } catch {
      setDesk(null);
    } finally {
      setDeskLoading(false);
    }
  }, []);

  // Pick an existing session back up from the httpOnly cookie.
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then(
        (s: {
          address: string | null;
          family?: Family;
          chainId?: number | null;
        }) => {
          if (!alive) return;
          if (s.address) {
            setAddress(s.address);
            setFamily(s.family ?? "solana");
            setChainId(s.chainId ?? null);
            setWallet(readHint());
            void refreshDesk();
          }
        },
      )
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [refreshDesk]);

  /** Installed wallets first, then the rest of the list. */
  const options = useMemo<WalletOption[]>(() => {
    void detected;
    const usedSolana = new Set<string>();
    const usedEvm = new Set<string>();

    const curated: WalletOption[] = CURATED_WALLETS.map((w) => {
      if (w.family === "solana") {
        const match = findWallet(w.name);
        if (match) usedSolana.add(match.name);
        return { ...w, installed: Boolean(match), handle: match?.name };
      }
      const match = knownEvmWallets().find(
        (e) => e.name.toLowerCase() === w.name.toLowerCase(),
      );
      if (match) usedEvm.add(match.rdns);
      return { ...w, installed: Boolean(match), handle: match?.rdns };
    });

    // Anything installed that is not on the list still gets a row, wearing the
    // icon the wallet itself supplied.
    const extraSolana: WalletOption[] = knownWallets()
      .filter((w) => !usedSolana.has(w.name))
      .map((w) => ({
        id: `solana:${w.name}`,
        name: w.name,
        icon: w.icon,
        site: "",
        family: "solana" as const,
        installed: true,
        handle: w.name,
      }));

    const extraEvm: WalletOption[] = knownEvmWallets()
      .filter((w) => !usedEvm.has(w.rdns))
      .map((w) => ({
        id: `evm:${w.rdns}`,
        name: w.name,
        icon: w.icon,
        site: "",
        family: "evm" as const,
        installed: true,
        handle: w.rdns,
      }));

    return [...curated, ...extraSolana, ...extraEvm].sort(
      (a, b) => Number(b.installed) - Number(a.installed),
    );
  }, [detected]);

  const connect = useCallback(
    async (option: WalletOption) => {
      if (!option.installed || !option.handle) {
        setNotice(`${option.name} is not installed in this browser.`);
        return;
      }
      setNotice(null);
      setSigning(true);
      try {
        const result =
          option.family === "solana"
            ? await connectSolana(option.handle)
            : await connectEvm(option.handle);

        const verifyRes = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            address: result.address,
            signature: result.signature,
          }),
        });
        const verified = (await verifyRes.json()) as {
          address?: string;
          family?: Family;
          chainId?: number | null;
          error?: string;
        };
        if (!verifyRes.ok || !verified.address) {
          throw new Error(verified.error ?? "That signature was not accepted.");
        }

        const connected: ConnectedWallet = {
          id: option.id,
          name: option.name,
          icon: option.icon,
          family: option.family,
          handle: option.handle,
        };
        setAddress(verified.address);
        setFamily(verified.family ?? option.family);
        setChainId(verified.chainId ?? null);
        setWallet(connected);
        writeHint(connected);
        setModalOpen(false);
        await refreshDesk();

        // Switching accounts in the extension ends the session, which was
        // opened for one address only.
        unwatch.current();
        unwatch.current = watchFor(option, verified.address, () =>
          disconnectRef.current(),
        );
      } catch (e) {
        setNotice(
          e instanceof Error && e.message
            ? e.message
            : "The signature was cancelled.",
        );
      } finally {
        setSigning(false);
      }
    },
    [refreshDesk],
  );

  const disconnect = useCallback(async () => {
    const current = wallet;
    unwatch.current();
    unwatch.current = () => {};
    setAddress(null);
    setFamily(null);
    setChainId(null);
    setWallet(null);
    setDesk(null);
    setNotice(null);
    clearHint();
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    // Only Solana wallets offer a way to be told we are done; EVM providers
    // have no disconnect in EIP-1193, so the page simply forgets them.
    if (current?.family === "solana") await releaseWallet(current.handle);
  }, [wallet]);

  useEffect(() => {
    disconnectRef.current = disconnect;
  }, [disconnect]);

  useEffect(() => () => unwatch.current(), []);

  /**
   * Prepare, sign, submit.
   *
   * Every leg can fail for a different reason, and each is reported as the
   * sentence the person needs rather than a status code.
   */
  const submit = useCallback(
    async (ticket: TicketRequest): Promise<TicketResult> => {
      if (!address || !wallet) {
        return { ok: false, message: "Connect a wallet first." };
      }

      setSigning(true);
      try {
        const prep = await fetch("/api/ticket/prepare", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(ticket),
        });
        const prepared = (await prep.json()) as {
          message?: string;
          error?: string;
        };
        if (!prep.ok || !prepared.message) {
          return {
            ok: false,
            message: prepared.error ?? "The house would not write that ticket.",
          };
        }

        const signature = await signWith(wallet, address, prepared.message);

        const res = await fetch("/api/ticket/submit", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ signature }),
        });
        const done = (await res.json()) as {
          receipt?: string;
          desk?: DeskView;
          error?: string;
        };
        if (!res.ok || !done.desk) {
          return {
            ok: false,
            message: done.error ?? "The house declined that ticket.",
          };
        }

        setDesk(done.desk);
        return { ok: true, message: done.receipt ?? "Done." };
      } catch (e) {
        return {
          ok: false,
          message:
            e instanceof Error && e.message
              ? e.message
              : "The signature was cancelled.",
        };
      } finally {
        setSigning(false);
      }
    },
    [address, wallet],
  );

  const value = useMemo<WalletState>(
    () => ({
      connected: address !== null,
      address,
      short: address ? shortAddress(address) : "",
      family,
      chainId,
      chainLabel:
        family === "solana"
          ? "Solana"
          : family === "evm"
            ? evmChainLabel(chainId)
            : "",
      wallet,
      ready,
      options,
      modalOpen,
      signing,
      notice,
      desk,
      deskLoading,
      openModal: () => {
        setNotice(null);
        setModalOpen(true);
      },
      closeModal: () => setModalOpen(false),
      connect,
      disconnect,
      submit,
      refreshDesk,
    }),
    [
      address,
      family,
      chainId,
      wallet,
      ready,
      options,
      modalOpen,
      signing,
      notice,
      desk,
      deskLoading,
      connect,
      disconnect,
      submit,
      refreshDesk,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}

/* ------------------------------------------------------------------ *
 * Per-family plumbing
 *
 * The nonce is requested only once a wallet has named an account — and, on
 * the EVM side, a chain — so what the wallet shows is what the house issued.
 * ------------------------------------------------------------------ */

async function nonceFor(body: {
  address: string;
  family: Family;
  chainId: number | null;
}): Promise<string> {
  const res = await fetch("/api/auth/nonce", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("The house could not start a session.");
  const { message } = (await res.json()) as { message: string };
  return message;
}

async function connectSolana(
  handle: string,
): Promise<{ address: string; signature: string }> {
  const found = findWallet(handle);
  if (!found) throw new Error("That wallet stopped answering.");

  const { address, signature } = await connectAndSign(found, async (a) => {
    const message = await nonceFor({
      address: a,
      family: "solana",
      chainId: null,
    });
    return new TextEncoder().encode(message);
  });
  return { address, signature: bs58.encode(signature) };
}

async function connectEvm(
  handle: string,
): Promise<{ address: string; signature: string }> {
  const found = findEvmWallet(handle);
  if (!found) throw new Error("That wallet stopped answering.");

  const { address, signature } = await connectAndSignEvm(
    found,
    async (a, id) => nonceFor({ address: a, family: "evm", chainId: id }),
  );
  return { address, signature };
}

async function signWith(
  wallet: ConnectedWallet,
  address: string,
  message: string,
): Promise<string> {
  if (wallet.family === "solana") {
    const found = findWallet(wallet.handle);
    if (!found) {
      throw new Error("That wallet is no longer available in this browser.");
    }
    return bs58.encode(
      await signAs(found, address, new TextEncoder().encode(message)),
    );
  }

  const found = findEvmWallet(wallet.handle);
  if (!found) {
    throw new Error("That wallet is no longer available in this browser.");
  }
  return signAsEvm(found, address, message);
}

function watchFor(
  option: WalletOption,
  address: string,
  onLeave: () => void,
): () => void {
  if (!option.handle) return () => {};

  if (option.family === "solana") {
    const found = findWallet(option.handle);
    if (!found) return () => {};
    return watchAccounts(found, (next) => {
      if (next !== address) onLeave();
    });
  }

  const found = findEvmWallet(option.handle);
  if (!found) return () => {};
  return watchEvmAccounts(found, (next) => {
    if (!next || next.toLowerCase() !== address.toLowerCase()) onLeave();
  });
}

/** Re-read the chain an EVM wallet is on, for the header chip. */
export async function readChainId(wallet: ConnectedWallet): Promise<number | null> {
  if (wallet.family !== "evm") return null;
  const found = findEvmWallet(wallet.handle);
  return found ? currentChainId(found) : null;
}

/* ---- which wallet signed in, for the header label only ---- */

function readHint(): ConnectedWallet | null {
  try {
    const raw = localStorage.getItem(WALLET_HINT_KEY);
    return raw ? (JSON.parse(raw) as ConnectedWallet) : null;
  } catch {
    return null;
  }
}

function writeHint(w: ConnectedWallet) {
  try {
    localStorage.setItem(WALLET_HINT_KEY, JSON.stringify(w));
  } catch {
    // Private mode. The label falls back to a generic one.
  }
}

function clearHint() {
  try {
    localStorage.removeItem(WALLET_HINT_KEY);
  } catch {
    // Nothing stored to clear.
  }
}
