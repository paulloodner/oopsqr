import { db } from "@/lib/db";
import {
  MAX_EXTENSIONS,
  MAX_RETENTION_DAYS,
  retentionAfterExtension,
} from "@/lib/retention";
import { hasSameOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Prolonge une création de 14 à 30 jours, contre une vue de publicité.
 *
 * Pourquoi ce compromis, et pas un suivi réel de la vue : vérifier qu'une
 * annonce a réellement été vue demande un SDK de régie (Google, Adsterra…) que
 * ce site n'intègre pas. Le compte à rebours affiché AVANT l'appel joue ce rôle
 * de façon visible et honnête — l'utilisateur sait ce qu'il achète. La limite
 * d'une seule extension évite que la gratuité ne devuelle infinie.
 *
 * Le débit est borné (10 par heure et par IP) : sans ça, n'importe qui pourrait
 * prolonger les créations des autres à la chaîne.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "origine_invalide" }, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "extend"), 10, 60 * 60 * 1000);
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
    return NextResponse.json({ ok: false, error: "introuvable" }, { status: 404 });
  }

  // Nombre d'extensions déjà consommées, déduit de la durée de vie restante.
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(creation.expiresAt).getTime() - Date.now()) / 86_400_000)
  );
  const extensions = Math.max(
    0,
    Math.min(
      MAX_EXTENSIONS,
      Math.floor((daysLeft - 14) / (MAX_RETENTION_DAYS - 14) + 0.001)
    )
  );

  if (extensions >= MAX_EXTENSIONS) {
    return NextResponse.json(
      { ok: false, error: "deja_prolonge", message: "Ce QR est déjà à 30 jours." },
      { status: 409 }
    );
  }

  const target = retentionAfterExtension(extensions + 1);
  const added = await db.extendCreation(id, target - 14);
  if (added === 0) {
    return NextResponse.json({ ok: false, error: "echec" }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    expiresAt: new Date(Date.now() + target * 86_400_000).toISOString(),
    daysLeft: target,
  });
}