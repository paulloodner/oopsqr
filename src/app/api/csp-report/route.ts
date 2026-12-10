import { db } from "@/lib/db";
import { bodyTooLarge, hasSameOrigin, rateKey } from "@/lib/request";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Réception des rapports de violation CSP (`report-uri` dans les en-têtes).
 * Les rapports sont bornés en débit puis journalisés dans la table `events` :
 * on peut ainsi détecter une source bloquée à tort (régie publicitaire,
 * police, iframe) sans ouvrir de collecteur externe.
 */
export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return new NextResponse(null, { status: 403 });
  }
  const rate = await db.checkRateLimit(rateKey(req, "csp"), 30, 60 * 1000);
  if (!rate.allowed) {
    return new NextResponse(null, { status: 429 });
  }

  // Corps vérifié avant le parse : req.json() lit tout en mémoire.
  if (bodyTooLarge(req, 64 * 1024)) {
    return new NextResponse(null, { status: 413 });
  }
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  // Deux formats possibles : { "csp-report": {...} } ou un tableau Reporting API.
  const reports = Array.isArray(payload) ? payload : [payload];
  const first = reports[0] as Record<string, unknown> | undefined;
  const report = (first?.["csp-report"] ?? first) as Record<string, unknown> | undefined;
  const detail = [
    report?.["document-uri"],
    report?.["violated-directive"] ?? report?.["effectiveDirective"],
    report?.["blocked-uri"],
  ]
    .filter(Boolean)
    .map((value) => String(value).slice(0, 80))
    .join(" | ")
    .slice(0, 200);

  if (detail) {
    try {
      await db.recordEvent("csp", detail);
    } catch {
      // journaliser ne doit jamais faire échouer la réponse
    }
  }

  return new NextResponse(null, { status: 204 });
}