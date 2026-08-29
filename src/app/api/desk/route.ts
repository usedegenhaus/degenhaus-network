import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession } from "@/lib/auth";
import { DESK_COOKIE, decodeDesk, emptyDesk } from "@/lib/desk";
import { viewDesk } from "@/lib/desk-view";

export const dynamic = "force-dynamic";

/**
 * The signed-in wallet's own desk.
 *
 * Returns 401 rather than an empty desk when nobody is signed in — the pages
 * that read this show a "connect first" panel, and an empty desk would look
 * like a desk with nothing in it instead.
 */
export async function GET(req: NextRequest) {
  const session = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const desk =
    decodeDesk(req.cookies.get(DESK_COOKIE)?.value, session.address) ??
    emptyDesk();

  return NextResponse.json(viewDesk(desk, session.address, Date.now()));
}
