"use client";

import Image from "next/image";
import { useEffect } from "react";
import { useWallet, type WalletOption } from "@/lib/wallet";

/**
 * The wallet control in the header, and the picker behind it.
 *
 * Signed out it invites; signed in it shows the address and offers the way
 * out. Nothing else in the header changes state, so this is the only place a
 * visitor has to look.
 */
export function WalletButton() {
  const { connected, short, ready, openModal, disconnect, wallet, chainLabel } =
    useWallet();

  if (!ready) {
    return (
      <span className="btn btn-sm w-[7.5rem] justify-center opacity-40" aria-hidden>
        …
      </span>
    );
  }

  if (!connected) {
    return (
      <button className="btn btn-neon btn-sm" onClick={openModal}>
        Connect wallet
      </button>
    );
  }

  return (
    <button
      className="btn btn-sm tabular"
      onClick={() => void disconnect()}
      title={`Signed in on ${chainLabel} with ${wallet?.name ?? "a wallet"} — click to sign out`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-jade" aria-hidden />
      {short}
      <span className="hidden text-[0.625rem] text-[var(--color-ash)] sm:inline">
        {chainLabel}
      </span>
    </button>
  );
}

/** 24px, and the sources are mixed: files in /public and data URIs from the wallet. */
function WalletIcon({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={24}
      height={24}
      style={{ width: 24, height: 24 }}
      className="shrink-0 rounded"
    />
  );
}

export function WalletModal() {
  const { modalOpen, closeModal, connect, signing, notice, options } =
    useWallet();

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !signing) closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, closeModal, signing]);

  if (!modalOpen) return null;

  const installed = options.filter((o) => o.installed);
  const rest = options.filter((o) => !o.installed);
  const solana = installed.filter((o) => o.family === "solana");
  const evm = installed.filter((o) => o.family === "evm");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Connect a wallet"
      onClick={signing ? undefined : closeModal}
    >
      <div className="absolute inset-0 bg-[rgba(0,0,0,0.88)] backdrop-blur-sm" />
      <div
        className="panel settle relative flex max-h-[84vh] w-full max-w-[26rem] flex-col p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1.5 flex items-start justify-between gap-4">
          <h2 className="display flex items-center gap-2 text-lg">
            <Image
              src="/images/logo-mark.webp"
              alt=""
              width={22}
              height={22}
              priority
            />
            Take a seat
          </h2>
          <button
            onClick={closeModal}
            disabled={signing}
            aria-label="Close"
            className="btn btn-sm px-2 disabled:opacity-40"
          >
            Esc
          </button>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-[var(--color-ash)]">
          Your wallet will ask you to sign a short statement. It proves the
          address is yours. It is not a transaction — nothing moves and no
          network fee is paid.
        </p>

        <div className="scroll-y -mr-1 flex flex-col gap-1.5 pr-1">
          {solana.length > 0 && (
            <>
              <p className="eyebrow mb-0.5">Solana</p>
              {solana.map((o) => (
                <WalletRow key={o.id} option={o} onPick={connect} busy={signing} />
              ))}
            </>
          )}

          {evm.length > 0 && (
            <>
              <p className="eyebrow mt-3 mb-0.5">
                Robinhood Chain · BNB Chain
              </p>
              {evm.map((o) => (
                <WalletRow key={o.id} option={o} onPick={connect} busy={signing} />
              ))}
            </>
          )}

          {installed.length === 0 && (
            <p className="panel-flat px-3 py-2.5 text-[0.6875rem] leading-relaxed text-[var(--color-ash)]">
              No wallet is answering in this browser. Install one below, then
              reload the page.
            </p>
          )}

          {rest.length > 0 && (
            <>
              {installed.length > 0 && (
                <p className="eyebrow mt-4 mb-1">More wallets</p>
              )}
              {rest.map((o) => (
                <a
                  key={o.id}
                  href={o.site}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-3 rounded border border-[var(--line-soft)] px-3 py-2.5 opacity-55 transition-opacity hover:opacity-100"
                >
                  <WalletIcon src={o.icon} />
                  <span className="text-sm">{o.name}</span>
                  <span className="eyebrow ml-auto">
                    {o.family === "solana" ? "Solana" : "EVM"} · Install ↗
                  </span>
                </a>
              ))}
            </>
          )}
        </div>

        {notice && (
          <p className="mt-4 rounded border border-[rgba(246,70,93,0.4)] px-3 py-2 text-[0.6875rem] leading-relaxed text-clay">
            {notice}
          </p>
        )}
        {signing && (
          <p className="tabular mt-4 text-[0.6875rem] text-[var(--color-ash)]">
            Waiting for the signature…
          </p>
        )}
      </div>
    </div>
  );
}

function WalletRow({
  option,
  onPick,
  busy,
}: {
  option: WalletOption;
  onPick: (o: WalletOption) => Promise<void>;
  busy: boolean;
}) {
  return (
    <button
      onClick={() => void onPick(option)}
      disabled={busy}
      className="flex items-center gap-3 rounded border border-[var(--line)] bg-[rgba(0,229,122,0.05)] px-3 py-2.5 text-left transition-colors hover:border-neon disabled:opacity-45"
    >
      <WalletIcon src={option.icon} />
      <span className="text-sm text-chalk">{option.name}</span>
      <span className="eyebrow ml-auto text-neon">Ready</span>
    </button>
  );
}
