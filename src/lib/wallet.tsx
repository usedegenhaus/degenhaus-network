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
 * Wallets are found through Wallet Standard, so whatever the visitor has
 * installed turns up. The curated list below only decides what the picker
 * offers when nothing is installed, and where to send someone to get one.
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
  type StandardWallet,
} from "@/lib/wallet-standard";
import type { DeskView } from "@/lib/desk-view";
import type { TicketRequest } from "@/lib/tickets";
import { shortAddress } from "@/lib/format";

const WALLET_HINT_KEY = "degenhaus.wallet";

export interface CuratedWallet {
  id: string;
  name: string;
  icon: string;
  site: string;
}

/** Solana wallets, each with its own mark. Installed ones sign; the rest link out. */
export const CURATED_WALLETS: CuratedWallet[] = [
  {
    id: "phantom",
    name: "Phantom",
    icon: "/images/wallets/phantom.webp",
    site: "https://phantom.com/",
  },
  {
    id: "solflare",
    name: "Solflare",
    icon: "/images/wallets/solflare.webp",
    site: "https://www.solflare.com/",
  },
  {
    id: "backpack",
    name: "Backpack",
    icon: "/images/wallets/backpack.webp",
    site: "https://backpack.app/",
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    icon: "/images/wallets/coinbase.webp",
    site: "https://www.coinbase.com/wallet",
  },
  {
    id: "trust",
    name: "Trust",
    icon: "/images/wallets/trust.webp",
    site: "https://trustwallet.com/download",
  },
  {
    id: "exodus",
    name: "Exodus",
    icon: "/images/wallets/exodus.webp",
    site: "https://www.exodus.com/",
  },
  {
    id: "nightly",
    name: "Nightly",
    icon: "/images/wallets/nightly.webp",
    site: "https://nightly.app/",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    icon: "/images/wallets/jupiter.webp",
    site: "https://jup.ag/wallet",
  },
];

export interface WalletOption extends CuratedWallet {
  /** Present when the wallet is installed and able to sign. */
  standard?: StandardWallet;
}

interface ConnectedWallet {
  id: string;
  name: string;
  icon: string;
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
  wallet: ConnectedWallet | null;
  /** False until the session has been checked, so nothing flashes signed-out. */
  ready: boolean;
  options: WalletOption[];
  modalOpen: boolean;
  signing: boolean;
  notice: string | null;
  /** The signed-in wallet's desk, or null when signed out. */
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

  useEffect(() => discoverWallets(() => setDetected((n) => n + 1)), []);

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
      .then((s: { address: string | null }) => {
        if (!alive) return;
        if (s.address) {
          setAddress(s.address);
          setWallet(readHint());
          void refreshDesk();
        }
      })
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [refreshDesk]);

  /** Installed wallets first, then the rest of the list. */
  const options = useMemo<WalletOption[]>(() => {
    void detected;
    const used = new Set<string>();
    const curated = CURATED_WALLETS.map((w) => {
      const match = findWallet(w.name);
      if (match) used.add(match.name);
      return { ...w, standard: match };
    });

    // Anything installed that is not on the list still gets a row, wearing the
    // icon the wallet itself supplied.
    const extra: WalletOption[] = knownWallets()
      .filter((w) => !used.has(w.name))
      .map((w) => ({
        id: `standard:${w.name}`,
        name: w.name,
        icon: w.icon,
        site: "",
        standard: w,
      }));

    return [...curated, ...extra].sort(
      (a, b) => Number(Boolean(b.standard)) - Number(Boolean(a.standard)),
    );
  }, [detected]);

  const connect = useCallback(
    async (option: WalletOption) => {
      if (!option.standard) {
        setNotice(`${option.name} is not installed in this browser.`);
        return;
      }
      setNotice(null);
      setSigning(true);
      try {
        const { address: addr, signature } = await connectAndSign(
          option.standard,
          async (a) => {
            // The nonce is only asked for once the wallet has named an
            // account, so what the wallet shows is what the house issued.
            const res = await fetch("/api/auth/nonce", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ address: a }),
            });
            if (!res.ok) throw new Error("The house could not start a session.");
            const { message } = (await res.json()) as { message: string };
            return new TextEncoder().encode(message);
          },
        );

        const verifyRes = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ address: addr, signature: bs58.encode(signature) }),
        });
        const verified = (await verifyRes.json()) as {
          address?: string;
          error?: string;
        };
        if (!verifyRes.ok || !verified.address) {
          throw new Error(verified.error ?? "That signature was not accepted.");
        }

        const connected = {
          id: option.id,
          name: option.name,
          icon: option.icon,
        };
        setAddress(verified.address);
        setWallet(connected);
        writeHint(connected);
        setModalOpen(false);
        await refreshDesk();

        // Switching accounts in the extension ends the session, which was
        // opened for one address only.
        unwatch.current();
        unwatch.current = watchAccounts(option.standard, (next) => {
          if (next !== verified.address) void disconnectRef.current();
        });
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
    const name = wallet?.name;
    unwatch.current();
    unwatch.current = () => {};
    setAddress(null);
    setWallet(null);
    setDesk(null);
    setNotice(null);
    clearHint();
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    if (name) await releaseWallet(name);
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
      if (!address) {
        return { ok: false, message: "Connect a wallet first." };
      }
      const standard = wallet ? findWallet(wallet.name) : undefined;
      if (!standard) {
        return {
          ok: false,
          message: "That wallet is no longer available in this browser.",
        };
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

        const signature = await signAs(
          standard,
          address,
          new TextEncoder().encode(prepared.message),
        );

        const res = await fetch("/api/ticket/submit", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ signature: bs58.encode(signature) }),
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
