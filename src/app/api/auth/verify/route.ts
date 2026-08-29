import { NextResponse, type NextRequest } from "next/server";
import {
  NONCE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_S,
  encodeSession,
  normaliseCluster,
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

  let challenge: { address: string; cluster: string; message: string };
  try {
    challenge = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "malformed challenge" }, { status: 400 });
  }

  if (challenge.address !== address) {
    return NextResponse.json(
      { error: "That address is not the one the house challenged." },
      { status: 400 },
    );
  }

  const ok = verifySignature({
    message: challenge.message,
    address,
    signature,
  });
  if (!ok) {
    return NextResponse.json(
      { error: "That signature does not match." },
      { status: 401 },
    );
  }

  const cluster = normaliseCluster(challenge.cluster);
  const res = NextResponse.json({ address, cluster });
  res.cookies.set(SESSION_COOKIE, encodeSession(address, cluster), {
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
