"use client";

import { useState, type ReactNode } from "react";
import { useWallet } from "@/lib/wallet";
import type { TicketRequest } from "@/lib/tickets";
import { sol } from "@/lib/format";

/**
 * Anything that changes your desk goes through here.
 *
 * The pattern is the same every time: the house writes the ticket, the wallet
 * shows it, you sign, the house applies it. So the button below always reports
 * one of three things — waiting for your wallet, what changed, or why nothing
 * did. It never just goes quiet.
 */

function Receipt({ result }: { result: { ok: boolean; message: string } | null }) {
  if (!result) return null;
  return (
    <p
      role="status"
      className={`mt-2 rounded border px-2.5 py-1.5 text-[0.6875rem] leading-relaxed ${
        result.ok
          ? "border-[rgba(82,192,139,0.35)] text-jade"
          : "border-[rgba(217,96,63,0.4)] text-clay"
      }`}
    >
      {result.message}
    </p>
  );
}

/** A button that signs one fixed action. */
export function SignButton({
  ticket,
  children,
  variant = "plain",
  small = false,
  disabled = false,
  confirm,
  onDone,
}: {
  ticket: TicketRequest | (() => TicketRequest);
  children: ReactNode;
  variant?: "plain" | "brass";
  small?: boolean;
  disabled?: boolean;
  /** Shown next to the button before it is pressed, e.g. the fee that applies. */
  confirm?: string;
  onDone?: () => void;
}) {
  const { connected, openModal, submit, signing } = useWallet();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!connected) {
      openModal();
      return;
    }
    setBusy(true);
    setResult(null);
    const outcome = await submit(
      typeof ticket === "function" ? ticket() : ticket,
    );
    setResult(outcome);
    setBusy(false);
    if (outcome.ok) onDone?.();
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => void run()}
        disabled={disabled || busy || signing}
        className={`btn ${variant === "brass" ? "btn-brass" : ""} ${small ? "btn-sm" : ""}`}
      >
        {busy ? "Check your wallet…" : children}
      </button>
      {confirm && !result && (
        <p className="mt-1.5 text-[0.6875rem] text-[var(--color-ash)]">
          {confirm}
        </p>
      )}
      <Receipt result={result} />
    </div>
  );
}

/** An amount box with a signing button beside it. */
export function AmountAction({
  label,
  cta,
  max,
  maxLabel,
  build,
  note,
  onDone,
  variant = "brass",
}: {
  label: string;
  cta: string;
  /** Upper bound, in SOL. The button will not offer more than exists. */
  max: number;
  maxLabel?: string;
  build: (amount: number) => TicketRequest;
  note?: string;
  onDone?: () => void;
  variant?: "plain" | "brass";
}) {
  const { connected, openModal, submit, signing } = useWallet();
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const amount = Number(raw);
  const valid = Number.isFinite(amount) && amount > 0 && amount <= max;

  const run = async () => {
    if (!connected) {
      openModal();
      return;
    }
    if (!valid) return;
    setBusy(true);
    setResult(null);
    const outcome = await submit(build(amount));
    setResult(outcome);
    setBusy(false);
    if (outcome.ok) {
      setRaw("");
      onDone?.();
    }
  };

  return (
    <div>
      <label className="eyebrow mb-1.5 block">{label}</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            className="field pr-16"
            inputMode="decimal"
            placeholder="0.00"
            value={raw}
            onChange={(e) => setRaw(e.target.value.replace(/[^0-9.]/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") void run();
            }}
            aria-label={label}
          />
          <button
            type="button"
            onClick={() => setRaw(String(max))}
            disabled={max <= 0}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded px-1.5 py-0.5 text-[0.625rem] tracking-wider text-[var(--color-ash)] uppercase transition-colors hover:text-brass disabled:opacity-30"
          >
            Max
          </button>
        </div>
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || signing || (connected && !valid)}
          className={`btn ${variant === "brass" ? "btn-brass" : ""} shrink-0`}
        >
          {busy ? "Check your wallet…" : connected ? cta : "Connect wallet"}
        </button>
      </div>

      <p className="tabular mt-1.5 text-[0.6875rem] text-[var(--color-ash)]">
        {maxLabel ?? "Available"}: {sol(max)} SOL
        {raw && !valid && (
          <span className="down ml-2">
            {amount > max ? "More than you have." : "Enter an amount."}
          </span>
        )}
      </p>
      {note && (
        <p className="mt-1 text-[0.6875rem] leading-relaxed text-[var(--color-ash)]">
          {note}
        </p>
      )}
      <Receipt result={result} />
    </div>
  );
}

/**
 * The line that appears wherever paper SOL does.
 *
 * Said once per screen, not once per button, and never buried: what the house
 * holds is nothing, and the balance is a practice balance.
 */
export function PaperNote({ className = "" }: { className?: string }) {
  return (
    <p
      className={`text-[0.6875rem] leading-relaxed text-[var(--color-ash)] ${className}`}
    >
      This balance is paper. {""}
      <span className="text-chalk">
        No SOL is transferred, held or custodied
      </span>{" "}
      — the house has no key to your wallet and never asks for one. What is real
      is the signature: every action here is authorised by your own wallet
      before it is applied.
    </p>
  );
}
