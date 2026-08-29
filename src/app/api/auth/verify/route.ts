import { NextResponse, type NextRequest } from "next/server";
import {
  NONCE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_S,
  encodeSession,
  normaliseAddress,
  normaliseChainId,
  normaliseFamily,
  sameAddress,
  verifySignature,
} from "@/lib/auth";
import { DESK_COOKIE } from "@/lib/desk";

export const dynamic = "force-dynamic";

/** Check the signature over the issued statement, then open a session. */
export async function POST(req: NextRequest) {
  const { address, signature } = (await req.json().catch(() => ({}))) as {
    address?: string;
    signature?: string;
  };
  if (!address || !signature) {
    return NextResponse.json(
      { error: "address and signature required" },
      { status: 400 },
    );
  }

  const raw = req.cookies.get(NONCE_COOKIE)?.value;
  if (!raw) {
    return NextResponse.json(
      { error: "The sign-in took too long. Start it again." },
      { status: 400 },
    );
  }

  let challenge: {
    address: string;
    family: string;
    chainId: number | null;
    message: string;
  };
  try {
    challenge = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "malformed challenge" }, { status: 400 });
  }

  const family = normaliseFamily(challenge.family);
  if (!sameAddress(challenge.address, address, family)) {
    return NextResponse.json(
      { error: "That address is not the one the house challenged." },
      { status: 400 },
    );
  }

  const ok = await verifySignature({
    message: challenge.message,
    address: challenge.address,
    signature,
    family,
  });
  if (!ok) {
    return NextResponse.json(
      { error: "That signature does not match." },
      { status: 401 },
    );
  }

  const settled = normaliseAddress(challenge.address, family);
  const chainId = normaliseChainId(challenge.chainId);

  const res = NextResponse.json({ address: settled, family, chainId });
  res.cookies.set(SESSION_COOKIE, encodeSession(settled, family, chainId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_S,
  });
  res.cookies.delete(NONCE_COOKIE);
  // A desk belongs to one address. Signing in as another starts a fresh one.
  res.cookies.delete(DESK_COOKIE);
  return res;
}
