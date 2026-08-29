import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession, newNonce, requestOrigin } from "@/lib/auth";
import { bookName } from "@/lib/desk-view";
import {
  TICKET_COOKIE,
  TICKET_TTL_S,
  buildTicket,
  validateTicket,
} from "@/lib/tickets";

export const dynamic = "force-dynamic";

/**
 * Write out what an action will do, for the wallet to show.
 *
 * The statement is kept server-side in a short-lived cookie as well as
 * returned, so the signature can be checked against the house's own copy
 * rather than whatever the browser sends back with it.
 */
export async function POST(req: NextRequest) {
  const session = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const ticket = validateTicket(await req.json().catch(() => null));
  if (!ticket) {
    return NextResponse.json(
      { error: "The house did not understand that action." },
      { status: 400 },
    );
  }

  const { domain } = requestOrigin(req);
  const challenge = {
    ...ticket,
    address: session.address,
    nonce: newNonce(),
    issuedAt: new Date().toISOString(),
    domain,
  };
  const message = buildTicket(challenge, bookName(ticket.vaultId));

  const res = NextResponse.json({ message });
  res.cookies.set(
    TICKET_COOKIE,
    JSON.stringify({ address: session.address, ticket, message }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: TICKET_TTL_S,
    },
  );
  return res;
}
