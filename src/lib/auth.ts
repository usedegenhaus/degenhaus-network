/**
 * Wallet sign-in — the server half.
 *
 * A browser can claim any address it likes, so connecting proves nothing on
 * its own. Instead the house issues a nonce, the wallet signs a readable
 * statement carrying it, and the signature is checked here against the claimed
 * address. A verified address gets an HMAC-signed, httpOnly session cookie.
 *
 * Two signing families, checked two different ways:
 *
 *   Solana  ed25519 over the raw statement bytes, verified with tweetnacl.
 *   EVM     secp256k1 over the EIP-191 prefixed statement, verified with viem,
 *           which recovers the signer and compares it to the claimed address.
 *
 * Nothing from the browser is trusted either way: the statement is rebuilt here
 * from the challenge this server issued, so a signature over anything else
 * opens no session. Both are message signatures, not transactions — no funds
 * move and no network fee is paid.
 */

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { verifyMessage } from "viem";
import { brand } from "@/config/brand";
import { evmChainLabel, type Family } from "@/config/chains";

export const NONCE_COOKIE = "degenhaus_nonce";
export const SESSION_COOKIE = "degenhaus_session";
export const NONCE_TTL_S = 5 * 60;
export const SESSION_TTL_S = 7 * 24 * 60 * 60;

export type { Family };

export function normaliseFamily(value: unknown): Family {
  return value === "evm" ? "evm" : "solana";
}

/** EVM chain ids arrive from a wallet, so they are checked before being used. */
export function normaliseChainId(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 2 ** 53 ? n : null;
}

/**
 * HMAC key for the session cookie.
 *
 * There is deliberately no fallback in production. Any default written here
 * would be known to everyone who can read the source, and anyone who knows it
 * can forge a session cookie for any address. Failing the deploy loudly beats
 * serving traffic unguarded.
 */
function secret(): string {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 32) return configured;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET is missing or shorter than 32 characters. Set it to at " +
        "least 32 random characters before serving traffic — sessions cannot " +
        "be signed safely without it.",
    );
  }

  // Local development only. Never reached in production.
  return "degenhaus-development-only-not-a-secret";
}

export function newNonce(): string {
  return bs58.encode(randomBytes(16));
}

/**
 * The host the visitor actually opened.
 *
 * Used verbatim in the signed statement so the wallet shows the same address
 * as the address bar, preview deployments included. It is never the basis of a
 * security decision: what decides validity is a signature over the exact same
 * statement, and the host is kept in the challenge cookie so it can be rebuilt.
 */
export function requestOrigin(req: { headers: Headers }): {
  domain: string;
  uri: string;
} {
  const host = req.headers.get("host");
  if (!host || host.length > 255 || /[^\w.:-]/.test(host)) {
    return { domain: brand.domain, uri: `https://${brand.domain}` };
  }
  const proto = host.startsWith("localhost") ? "http" : "https";
  return { domain: host, uri: `${proto}://${host}` };
}

/**
 * The exact bytes the wallet is asked to sign. Rebuilt here to verify.
 *
 * The EVM form follows the shape of EIP-4361 so that wallets which recognise a
 * sign-in message can present it as one; the Solana form says the same things
 * in the same order. Neither claims a chain the house has not been told.
 */
export function buildMessage(input: {
  address: string;
  nonce: string;
  issuedAt: string;
  family: Family;
  chainId: number | null;
  domain: string;
  uri: string;
}): string {
  const network =
    input.family === "solana"
      ? "Chain: solana:mainnet"
      : `Chain ID: ${input.chainId ?? "unstated"} (${evmChainLabel(input.chainId)})`;

  return [
    `${input.domain} wants you to sign in with your ${
      input.family === "solana" ? "Solana" : "Ethereum"
    } account:`,
    input.address,
    "",
    `Take a seat at ${brand.name}. Signing this opens a session. It is not a ` +
      "transaction: no funds move and no network fee is paid.",
    "",
    `URI: ${input.uri}`,
    "Version: 1",
    network,
    `Nonce: ${input.nonce}`,
    `Issued At: ${input.issuedAt}`,
  ].join("\n");
}

/**
 * Check a signature against a statement, for whichever family signed it.
 *
 * Every failure returns false rather than throwing: a malformed address, a
 * signature of the wrong length and a signature by the wrong key are all the
 * same answer to the caller, and none of them should be able to crash a route.
 */
export async function verifySignature(input: {
  message: string;
  address: string;
  signature: string;
  family: Family;
}): Promise<boolean> {
  if (input.family === "evm") return verifyEvm(input);
  return verifySolana(input);
}

function verifySolana(input: {
  message: string;
  address: string;
  signature: string;
}): boolean {
  let publicKey: Uint8Array;
  let signature: Uint8Array;
  try {
    publicKey = bs58.decode(input.address);
    signature = bs58.decode(input.signature);
  } catch {
    return false;
  }
  if (publicKey.length !== 32 || signature.length !== 64) return false;

  try {
    return nacl.sign.detached.verify(
      new TextEncoder().encode(input.message),
      signature,
      publicKey,
    );
  } catch {
    return false;
  }
}

async function verifyEvm(input: {
  message: string;
  address: string;
  signature: string;
}): Promise<boolean> {
  if (!/^0x[0-9a-fA-F]{40}$/.test(input.address)) return false;
  if (!/^0x[0-9a-fA-F]{130,}$/.test(input.signature)) return false;

  try {
    return await verifyMessage({
      address: input.address as `0x${string}`,
      message: input.message,
      signature: input.signature as `0x${string}`,
    });
  } catch {
    return false;
  }
}

/** Shape an address the way its own chain writes it. */
export function normaliseAddress(address: string, family: Family): string {
  return family === "evm" ? address.toLowerCase() : address;
}

/** Two addresses of the same family, compared the way that family compares them. */
export function sameAddress(a: string, b: string, family: Family): boolean {
  return normaliseAddress(a, family) === normaliseAddress(b, family);
}

/* ---- session cookie: base64url(payload).hmac ---- */

export interface Session {
  address: string;
  family: Family;
  chainId: number | null;
  issuedAt: number;
  expiresAt: number;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(
  address: string,
  family: Family,
  chainId: number | null,
  now = Date.now(),
): string {
  const session: Session = {
    address,
    family,
    chainId,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_S * 1000,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(
  cookie: string | undefined,
  now = Date.now(),
): Session | null {
  if (!cookie) return null;
  const [payload, mac] = cookie.split(".");
  if (!payload || !mac) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given))
    return null;

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    ) as Session;
    if (!session.address || session.expiresAt < now) return null;
    return { ...session, family: normaliseFamily(session.family) };
  } catch {
    return null;
  }
}
