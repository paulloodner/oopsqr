import { db } from "@/lib/db";
import { ENCRYPTED_MIME } from "@/lib/types";
import { BASE_RETENTION_DAYS } from "@/lib/retention";
import { sanitizeCaption, sanitizeEmoji, sanitizeText } from "@/lib/validation";
import { hasSameOrigin, hasValidImageMagic, bodyTooLarge, publicOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
/** Poids maximal d'un blob chiffré (l'ajout GCM est négligeable). */
const MAX_ENCRYPTED_BYTES = 8 * 1024 * 1024;
/** Corps multipart maximal (blob chiffré + champs + overhead de bordure). */
const MAX_BODY_BYTES = 9 * 1024 * 1024;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ error: "origine_invalide" }, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "create"), 12, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "rate_limited", message: "Trop de créations. Réessaie dans une heure." },
      { status: 429 }
    );
  }

  // Taille vérifiée AVANT le parse : formData() lit tout le corps en mémoire.
  if (bodyTooLarge(req, MAX_BODY_BYTES)) {
    return NextResponse.json({ error: "payload_trop_lourd" }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "payload_invalide" }, { status: 400 });
  }

  const type = String(form.get("type") ?? "");
  if (type !== "text" && type !== "image") {
    return NextResponse.json({ error: "type_invalide" }, { status: 400 });
  }

  const text = sanitizeText(form.get("text") ?? "");
  const emoji = sanitizeEmoji(form.get("emoji") ?? "");
  const caption = sanitizeCaption(form.get("caption") ?? "");
  const fg = /^#[0-9a-fA-F]{6}$/.test(String(form.get("fg") ?? ""))
    ? String(form.get("fg")).toLowerCase()
    : "#17151f";
  const bg = /^#[0-9a-fA-F]{6}$/.test(String(form.get("bg") ?? ""))
    ? String(form.get("bg")).toLowerCase()
    : "#f7f5f0";

  let imageB64: string | null = null;
  let imageMime: string | null = null;

  if (type === "image") {
    const encrypted = String(form.get("payload") ?? "").trim();
    if (encrypted) {
      // Chemin normal : le client chiffre localement et n'envoie qu'un bloc
      // opaque. Le serveur ne détient jamais la clé, donc ne peut pas lire
      // l'image — même en cas de fuite de la base.
      if (!BASE64.test(encrypted) || encrypted.length > MAX_ENCRYPTED_BYTES) {
        return NextResponse.json({ error: "payload_invalide" }, { status: 400 });
      }
      const bytes = Buffer.from(encrypted, "base64");
      if (bytes.length === 0 || bytes.length > MAX_ENCRYPTED_BYTES) {
        return NextResponse.json({ error: "image_trop_lourde" }, { status: 413 });
      }
      imageB64 = bytes.toString("base64");
      imageMime = ENCRYPTED_MIME;
    } else {
      // Repli historique : fichier en clair (créations sans chiffrement).
      const file = form.get("image");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "image_requise" }, { status: 400 });
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ error: "image_trop_lourde" }, { status: 413 });
      }
      const mime = file.type;
      if (!["image/webp", "image/png", "image/jpeg"].includes(mime)) {
        return NextResponse.json({ error: "image_format" }, { status: 400 });
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      if (!hasValidImageMagic(bytes, mime)) {
        return NextResponse.json({ error: "image_invalide" }, { status: 400 });
      }
      imageB64 = bytes.toString("base64");
      imageMime = mime;
    }
  } else if (!text) {
    return NextResponse.json({ error: "texte_requis" }, { status: 400 });
  }

  const id = await db.newCreationId();

  const expiresAt = new Date(
    Date.now() + BASE_RETENTION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  await db.createCreation({
    id,
    type,
    text: type === "text" ? text : null,
    emoji: type === "text" ? emoji || null : null,
    caption: type === "image" ? caption || null : null,
    imageB64,
    imageMime,
    fg,
    bg,
    expiresAt,
  });

  const now = Date.now();
  const store = globalThis as typeof globalThis & { __oopsqrLastCleanup?: number };
  if (now - (store.__oopsqrLastCleanup ?? 0) > 10 * 60 * 1000) {
    store.__oopsqrLastCleanup = now;
    try {
      await db.cleanupExpired();
    } catch {
      // ne bloque pas la création si le nettoyage échoue
    }
  }

  return NextResponse.json(
    {
      id,
      url: `${publicOrigin(req)}/s/${id}`,
      expiresAt,
    },
    { status: 201 }
  );
}
