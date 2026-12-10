import { db } from "@/lib/db";
import { REPORT_REASONS } from "@/lib/types";
import { bodyTooLarge, hasSameOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ error: "origine_invalide" }, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "report"), 20, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // Corps vérifié avant le parse : req.json() lit tout en mémoire.
  if (bodyTooLarge(req, 64 * 1024)) {
    return NextResponse.json({ error: "payload_trop_lourd" }, { status: 413 });
  }
  let body: { id?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "payload_invalide" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const reason = typeof body.reason === "string" ? body.reason : "";
  if (!id || !REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) {
    return NextResponse.json({ error: "donnees_invalides" }, { status: 400 });
  }

  const creation = await db.getCreation(id);
  if (
    !creation ||
    creation.status !== "active" ||
    new Date(creation.expiresAt).getTime() <= Date.now()
  ) {
    return NextResponse.json({ error: "introuvable" }, { status: 404 });
  }

  await db.reportCreation(id, reason);
  return NextResponse.json({ ok: true });
}
