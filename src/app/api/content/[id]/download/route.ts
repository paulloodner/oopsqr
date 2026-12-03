import { db } from "@/lib/db";
import { hasSameOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Incrémente le compteur de téléchargements d'une création.
 * Borné en débit (60/heure par IP) : sans cela, le compteur serait gonflable à
 * volonté, ce qui fausse les statistiques de l'espace d'administration.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "origine_invalide" }, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "download"), 60, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  const { id } = await params;
  const creation = await db.getCreation(id);
  if (
    !creation ||
    creation.status !== "active" ||
    new Date(creation.expiresAt).getTime() <= Date.now()
  ) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  await db.incrementDownloads(id);
  return NextResponse.json({ ok: true });
}