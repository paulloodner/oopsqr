import {
  ADMIN_COOKIE,
  ADMIN_MAX_AGE,
  checkPassword,
  signAdminToken,
} from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { bodyTooLarge, hasSameOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ error: "origine_invalide" }, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "login"), 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // Corps vérifié avant le parse : req.json() lit tout en mémoire.
  if (bodyTooLarge(req, 64 * 1024)) {
    return NextResponse.json({ error: "payload_trop_lourd" }, { status: 413 });
  }
  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "payload_invalide" }, { status: 400 });
  }

  if (!body.password || !checkPassword(body.password)) {
    return NextResponse.json({ error: "mot_de_passe_incorrect" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, signAdminToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
