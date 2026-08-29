/**
 * Signed tickets.
 *
 * Signing in proves who you are once. It does not authorise what you do next,
 * so nothing on the floor moves on the strength of a session cookie alone:
 * every action is written out as a sentence naming exactly what it will do,
 * the wallet signs those bytes, and the signature is checked here before the
 * desk is touched.
 *
 * The wording matters. A wallet shows the bytes it is asked to sign, so the
 * statement is written to be read by the person holding the wallet — an amount,
 * a book, a fee, in plain words — rather than an opaque payload.
 */

import { brand } from "@/config/brand";

export const TICKET_COOKIE = "degenhaus_ticket";
/** A ticket is only good for a few minutes; sign it or ask for another. */
export const TICKET_TTL_S = 3 * 60;

export type TicketKind =
  | "open-book"
  | "back"
  | "withdraw"
  | "bank"
  | "compound"
  | "buy"
  | "sell"
  | "fund-book"
  | "pull-book";

export const TICKET_KINDS: TicketKind[] = [
  "open-book",
  "back",
  "withdraw",
  "bank",
  "compound",
  "buy",
  "sell",
  "fund-book",
  "pull-book",
];

/** Everything an action needs, before it has been signed. */
export interface TicketRequest {
  kind: TicketKind;
  /** SOL the action moves, where it moves any. */
  amount?: number;
  /** Book being backed, withdrawn from, or traded in. */
  vaultId?: string;
  /** New book's name, for open-book. */
  name?: string;
  focus?: "memes" | "utilities" | "everything";
  /** Profit fee in percent, for open-book. */
  fee?: number;
  /** Token mint, for buy. */
  mint?: string;
  /** Position id, for sell. */
  positionId?: string;
  /** Share of a position to sell, 1–100. */
  sharePct?: number;
}

export interface TicketChallenge extends TicketRequest {
  address: string;
  nonce: string;
  issuedAt: string;
  domain: string;
}

function amountLine(amount: number | undefined): string {
  if (amount === undefined) return "";
  return `${trimSol(amount)} SOL`;
}

function trimSol(value: number): string {
  return Number(value.toFixed(4)).toString();
}

/** The human-readable line at the top of the statement. */
export function ticketSummary(t: TicketRequest, vaultName?: string): string {
  const where = vaultName ? `"${vaultName}"` : "the book";
  switch (t.kind) {
    case "open-book":
      return `Open a book called "${t.name}" with a ${t.fee}% profit fee.`;
    case "back":
      return `Back ${where} with ${amountLine(t.amount)}.`;
    case "withdraw":
      return `Take ${amountLine(t.amount)} out of ${where} and back to your balance.`;
    case "bank":
      return `Bank ${amountLine(t.amount)} of profit from ${where}, after the manager's fee.`;
    case "compound":
      return `Roll ${amountLine(t.amount)} of profit back into ${where} as principal.`;
    case "buy":
      return `Spend ${amountLine(t.amount)} from your book on ${t.mint}.`;
    case "sell":
      return `Sell ${t.sharePct}% of an open position in your book.`;
    case "fund-book":
      return `Move ${amountLine(t.amount)} from your balance into your book.`;
    case "pull-book":
      return `Move ${amountLine(t.amount)} out of your book, back to your balance.`;
  }
}

/**
 * The exact bytes the wallet is asked to sign.
 *
 * Rebuilt on the server from the challenge it issued, so a signature over
 * anything else authorises nothing.
 */
export function buildTicket(
  challenge: TicketChallenge,
  vaultName?: string,
): string {
  const lines = [
    `${challenge.domain} — ${brand.name}`,
    "",
    ticketSummary(challenge, vaultName),
    "",
    `Account: ${challenge.address}`,
    `Action: ${challenge.kind}`,
  ];

  if (challenge.vaultId) lines.push(`Book: ${challenge.vaultId}`);
  if (challenge.amount !== undefined)
    lines.push(`Amount: ${trimSol(challenge.amount)} SOL`);
  if (challenge.mint) lines.push(`Token: ${challenge.mint}`);
  if (challenge.positionId) lines.push(`Position: ${challenge.positionId}`);
  if (challenge.sharePct !== undefined)
    lines.push(`Share: ${challenge.sharePct}%`);
  if (challenge.fee !== undefined) lines.push(`Profit fee: ${challenge.fee}%`);
  if (challenge.focus) lines.push(`Focus: ${challenge.focus}`);

  lines.push(
    "",
    "This signature authorises the action above on your paper balance. It is " +
      "not a transfer: no SOL leaves your wallet and no network fee is paid.",
    "",
    `Nonce: ${challenge.nonce}`,
    `Issued At: ${challenge.issuedAt}`,
  );

  return lines.join("\n");
}

/** Reject anything malformed before a wallet is ever asked to sign it. */
export function validateTicket(input: unknown): TicketRequest | null {
  if (typeof input !== "object" || input === null) return null;
  const t = input as Record<string, unknown>;

  const kind = t.kind;
  if (typeof kind !== "string" || !TICKET_KINDS.includes(kind as TicketKind))
    return null;

  const out: TicketRequest = { kind: kind as TicketKind };

  if (t.amount !== undefined) {
    const amount = Number(t.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000)
      return null;
    out.amount = Math.round(amount * 10_000) / 10_000;
  }
  if (t.vaultId !== undefined) {
    if (typeof t.vaultId !== "string" || t.vaultId.length > 64) return null;
    out.vaultId = t.vaultId;
  }
  if (t.name !== undefined) {
    if (typeof t.name !== "string") return null;
    const name = t.name.trim();
    if (name.length < 1 || name.length > 32) return null;
    out.name = name;
  }
  if (t.focus !== undefined) {
    if (!["memes", "utilities", "everything"].includes(t.focus as string))
      return null;
    out.focus = t.focus as TicketRequest["focus"];
  }
  if (t.fee !== undefined) {
    const fee = Number(t.fee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 25) return null;
    out.fee = Math.round(fee * 10) / 10;
  }
  if (t.mint !== undefined) {
    if (
      typeof t.mint !== "string" ||
      t.mint.length < 32 ||
      t.mint.length > 44 ||
      !/^[1-9A-HJ-NP-Za-km-z]+$/.test(t.mint)
    )
      return null;
    out.mint = t.mint;
  }
  if (t.positionId !== undefined) {
    if (typeof t.positionId !== "string" || t.positionId.length > 64)
      return null;
    out.positionId = t.positionId;
  }
  if (t.sharePct !== undefined) {
    const share = Number(t.sharePct);
    if (!Number.isFinite(share) || share <= 0 || share > 100) return null;
    out.sharePct = Math.round(share);
  }

  return out;
}
