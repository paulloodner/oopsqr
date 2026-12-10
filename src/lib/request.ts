import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * IP client pour les clés de rate-limit.
 *
 * Hiérarchie de confiance :
 * 1. `CF-Connecting-IP` — Cloudflare l'écrase à chaque passage : un client ne
 *    peut pas le fabriquer quand le site est derrière le proxy.
 * 2. Dernier saut de `X-Forwarded-For` — celui ajouté par le proxy de confiance
 *    le plus proche. La PREMIÈRE valeur (écrite par le client) ne convient pas :
 *    elle permettait de faire varier la clé à chaque requête et de remettre
 *    tous les quotas à zéro (vérifié en production avant correction).
 * 3. `X-Real-IP`, puis repli local.
 */
export function clientIp(req: NextRequest | Request): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1];
  }

  return req.headers.get("x-real-ip") ?? "local";
}

export function rateKey(req: NextRequest | Request, scope: string): string {
  const ip = clientIp(req);
  return `${scope}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
}

/**
 * Garde de taille de corps de requête, à appeler AVANT tout parse.
 *
 * `req.formData()` / `req.json()` gonflent la mémoire du process sans limite
 * (Render Free ≈ 512 Mo) : une seule requête de quelques centaines de Mo
 * suffisait à faire redémarrer le service. Un corps sans `Content-Length`
 * annoncé est refusé — les navigateurs l'envoient toujours (fetch string et
 * FormData), seuls les clients délibérément « chunked » le masquent.
 */
export function bodyTooLarge(req: Request, max: number): boolean {
  const raw = req.headers.get("content-length");
  if (raw === null) return true;
  const len = Number(raw);
  return !Number.isFinite(len) || len <= 0 || len > max;
}

export function publicOrigin(req: NextRequest | Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  try {
    return new URL(req.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

/**
 * Garde CSRF pour les actions mutatives (admin, écritures).
 * Les navigateurs envoient Origin sur les POST/PATCH/DELETE ; un Origin
 * différent de l'origine publique est rejeté. L'absence d'Origin est acceptée
 * pour les clients non navigateurs (cron, curl) — le cookie SameSite=lax
 * bloque déjà les envois cross-site côté navigateur.
 */
export function hasSameOrigin(req: NextRequest | Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  return origin.replace(/\/$/, "") === publicOrigin(req);
}

export function hasValidImageMagic(bytes: Buffer, mime: string): boolean {
  if (mime === "image/webp") {
    return (
      bytes.length > 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "image/png") {
    return (
      bytes.length > 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
}
