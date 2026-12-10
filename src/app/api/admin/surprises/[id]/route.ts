import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";
import { bodyTooLarge, hasSameOrigin } from "@/lib/request";
import { sanitizeEmoji, sanitizeLine, sanitizeText } from "@/lib/validation";
import { MAX_TEXT_LENGTH } from "@/lib/types";
import { invalidateSurprises } from "@/lib/surprises";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ error: "origine_invalide" }, { status: 403 });
  }
  const { id } = await params;
  const existing = await db.getSurprise(id);
  if (!existing) {
    return NextResponse.json({ error: "introuvable" }, { status: 404 });
  }
  // Corps vérifié avant le parse : req.json() lit tout en mémoire.
  if (bodyTooLarge(req, 64 * 1024)) {
    return NextResponse.json({ error: "payload_trop_lourd" }, { status: 413 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "payload_invalide" }, { status: 400 });
  }

  const next = {
    id,
    title: body.title === undefined ? existing.title : sanitizeLine(body.title, 80),
    category: body.category === undefined ? existing.category : sanitizeLine(body.category, 40) || "Divers",
    description: body.description === undefined ? existing.description : sanitizeLine(body.description, 160),
    emoji: body.emoji === undefined ? existing.emoji : sanitizeEmoji(body.emoji) || "🎁",
    text: body.text === undefined ? existing.text : sanitizeText(body.text, MAX_TEXT_LENGTH),
    active: body.active === undefined ? existing.active : Boolean(body.active),
    sort: body.sort === undefined ? existing.sort : Number(body.sort) || 0,
  };
  if (!next.title || !next.text) {
    return NextResponse.json({ error: "titre_et_texte_requis" }, { status: 400 });
  }
  const saved = await db.saveSurprise(next);
  await invalidateSurprises();
  return NextResponse.json(saved);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }
  if (!hasSameOrigin(req)) {
    return NextResponse.json({ error: "origine_invalide" }, { status: 403 });
  }
  const { id } = await params;
  const ok = await db.deleteSurprise(id);
  if (ok) await invalidateSurprises();
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
