import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession, verifySignature } from "@/lib/auth";
import { DESK_COOKIE, DESK_TTL_S, decodeDesk, emptyDesk, encodeDesk } from "@/lib/desk";
import { viewDesk } from "@/lib/desk-view";
import { TicketError, applyTicket } from "@/lib/apply";
import { TICKET_COOKIE, validateTicket } from "@/lib/tickets";

export const dynamic = "force-dynamic";

/**
 * Check the signature over the prepared statement, then apply the action.
 *
 * The ticket is read back from the house's own cookie, never from the request
 * body: a signature is only ever checked against the statement this server
 * wrote, so re-sending a valid signature with different numbers attached
 * changes nothing.
 */
export async function POST(req: NextRequest) {
  const session = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const { signature } = (await req.json().catch(() => ({}))) as {
    signature?: string;
  };
  if (!signature) {
    return NextResponse.json({ error: "signature required" }, { status: 400 });
  }

  const raw = req.cookies.get(TICKET_COOKIE)?.value;
  if (!raw) {
    return NextResponse.json(
      { error: "That ticket expired. Try the action again." },
      { status: 400 },
    );
  }

  let issued: { address: string; ticket: unknown; message: string };
  try {
    issued = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "malformed ticket" }, { status: 400 });
  }

  if (issued.address !== session.address) {
    return NextResponse.json(
      { error: "That ticket was written for another account." },
      { status: 400 },
    );
  }

  const ticket = validateTicket(issued.ticket);
  if (!ticket) {
    return NextResponse.json({ error: "malformed ticket" }, { status: 400 });
  }

  const ok = await verifySignature({
    message: issued.message,
    address: session.address,
    signature,
    family: session.family,
  });
  if (!ok) {
    return NextResponse.json(
      { error: "That signature does not match the ticket." },
      { status: 401 },
    );
  }

  const current =
    decodeDesk(req.cookies.get(DESK_COOKIE)?.value, session.address) ??
    emptyDesk();

  const now = Date.now();
  let applied;
  try {
    applied = applyTicket(current, ticket, now);
  } catch (e) {
    if (e instanceof TicketError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  const res = NextResponse.json({
    receipt: applied.receipt,
    desk: viewDesk(applied.desk, session.address, now),
  });
  res.cookies.set(DESK_COOKIE, encodeDesk(applied.desk, session.address), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DESK_TTL_S,
  });
  res.cookies.delete(TICKET_COOKIE);
  return res;
}
