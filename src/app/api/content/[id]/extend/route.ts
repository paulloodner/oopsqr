import { db } from "@/lib/db";
import {
  BASE_RETENTION_DAYS,
  EXTENSION_DAYS,
  MAX_EXTENSIONS,
  MAX_RETENTION_DAYS,
  canExtend,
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

  // Nombre d'extensions déjà consommées : le compteur en base fait foi.
  // `canExtend(daysLeft)` reste en filet pour les rares lignes antérieures au
  // compteur que le rattrapage d'ensureSchema aurait pu manquer.
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(creation.expiresAt).getTime() - Date.now()) / 86_400_000)
  );

  if (creation.extensions >= MAX_EXTENSIONS || !canExtend(daysLeft)) {
    return NextResponse.json(
      { ok: false, error: "deja_prolonge", message: "Ce QR est déjà à 30 jours." },
      { status: 409 }
    );
  }

  const target = retentionAfterExtension(creation.extensions + 1);
  const extended = await db.extendCreation(id, EXTENSION_DAYS);
  if (!extended) {
    // La garde SQL a refusé : une autre requête a déjà prolongé cette
    // création entre notre lecture et notre écriture.
    return NextResponse.json(
      { ok: false, error: "deja_prolonge", message: "Ce QR est déjà à 30 jours." },
      { status: 409 }
    );
  }

  // La date affichée est relue en base : c'est elle qui fait foi, et non la
  // valeur renvoyée par l'UPDATE (dont la lecture peut varier selon le
  // pilote). Une date fausse affichée à l'utilisateur serait pire qu'une
  // absence de date.
  const updated = await db.getCreation(id);
  const expiresAt = updated?.expiresAt ?? extended;

  return NextResponse.json({
    ok: true,
    expiresAt,
    daysLeft: target,
    baseDays: BASE_RETENTION_DAYS,
    maxDays: MAX_RETENTION_DAYS,
    extensions: MAX_EXTENSIONS,
  });
}
