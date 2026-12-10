/**
 * Compression adaptative appliquée à une image réelle (navigateur).
 *
 * `image-compress.ts` décide QUEL palier essayer ; ce module produit le blob
 * correspondant sur un canvas. La boucle s'arrête au premier palier qui atteint
 * le poids cible, et le blob gagnant est réutilisé (pas de second rendu).
 *
 * Séparé du recadrage : le recadrage produit une image « maître » de bonne
 * qualité, et la compression vers la cible est appliquée là où elle est utile
 * — au moment de publier (mode connecté) ou de construire la séquence de QR
 * (mode hors ligne). Changer de mode réutilise la même image maître.
 */

import { compressToTarget, type CompressAttempt } from "./image-compress";
import {
  DATA_URL_PREFIXES,
  QR_PAYLOAD_BUDGET,
  imageBytesBudget,
  payloadLength,
  pickQrTier,
  type QrAttempt,
} from "./qr-image";

export interface ImageTarget {
  /** Poids maximal souhaité, en octets. */
  maxBytes: number;
  /** Dimensions de l'image de départ (jamais d'agrandissement). */
  sourceWidth: number;
  sourceHeight: number;
  maxAttempts?: number;
}

export interface CompressedImage {
  blob: Blob;
  mime: string;
  bytes: number;
  maxSidePx: number;
  quality: number;
}

/** Poids cible en mode connecté : la page de révélation reste rapide. */
export const CONNECTED_IMAGE_MAX_BYTES = 1_400_000;

export async function compressImageToTarget(
  blob: Blob,
  target: ImageTarget
): Promise<CompressedImage | null> {
  const produced = new Map<string, CompressedImage>();

  const measure = async (attempt: CompressAttempt): Promise<number> => {
    const key = `${attempt.maxSidePx}:${attempt.quality}`;
    const cached = produced.get(key);
    if (cached) return cached.bytes;
    const rendered = await renderTier(blob, attempt.maxSidePx, attempt.quality);
    // Un palier non rendu ne doit JAMAIS être considéré comme conforme.
    if (!rendered) return Number.MAX_SAFE_INTEGER;
    produced.set(key, rendered);
    return rendered.bytes;
  };

  const hit = await compressToTarget(target, measure);
  if (!hit) return null;
  return produced.get(`${hit.attempt.maxSidePx}:${hit.attempt.quality}`) ?? null;
}

/**
 * Compression INTELLIGENTE vers le budget d'un QR unique.
 *
 * Stratégie en trois temps, pour rester instantané (borné à ~14 encodages) :
 *   1. une sonde à 512 px mesure le poids par pixel de l'image ;
 *   2. ce taux donne une ESTIMATION du côté qui devrait tenir ;
 *   3. on descend par pas de 30 % jusqu'à tenir, puis on remonte la qualité
 *      et la taille tant qu'il reste de la place.
 *
 * Une recherche exhaustive (toutes les tailles × toutes les qualités) prenait
 * 14 secondes sur une image bruitée de 1600 px — inacceptable.
 */
export async function compressForSingleQr(
  blob: Blob,
  sourceWidth: number,
  sourceHeight: number
): Promise<{
  attempt: QrAttempt;
  dataUrl: string;
  usable: boolean;
} | null> {
  const budget = imageBytesBudget("webp");
  const sourceSide = Math.max(sourceWidth, sourceHeight, 1);
  const maxSide = Math.min(sourceSide, 512);

  const attempts: QrAttempt[] = [];
  const encoded = new Map<string, Blob>();

  const tryTier = async (
    side: number,
    quality: number
  ): Promise<QrAttempt | null> => {
    const key = `${side}:${quality}`;
    const cached = encoded.get(key);
    if (cached) {
      return { side, quality, bytes: cached.size };
    }
    const rendered = await renderTier(blob, side, quality);
    // Seul le format visé est comparé : un repli JPEG ne pèse pas pareil.
    if (!rendered || rendered.mime !== "image/webp") return null;
    encoded.set(key, rendered.blob);
    const attempt = { side, quality, bytes: rendered.bytes };
    attempts.push(attempt);
    return attempt;
  };

  /* 1. Sonde. */
  let side = maxSide;
  let quality = 0.5;
  const probe = await tryTier(side, quality);
  if (!probe) return null;

  /* 2. Descente jusqu'à tenir dans le budget. */
  let chosen: QrAttempt | null = probe.bytes <= budget ? probe : null;
  while (!chosen && side > 72) {
    side = Math.max(72, Math.round(side * 0.7));
    quality = 0.5;
    const attempt = await tryTier(side, quality);
    if (attempt && attempt.bytes <= budget) chosen = attempt;
  }
  if (!chosen) {
    const last = await tryTier(72, 0.07);
    if (!last || last.bytes > budget) return null;
    chosen = last;
  }

  /* 3. Affinage : qualité puis taille, tant qu'il reste de la place. */
  for (let turn = 0; turn < 10; turn += 1) {
    const usage = payloadLength(chosen.bytes) / QR_PAYLOAD_BUDGET;
    if (usage > 0.9) break;

    // a) Monter la qualité si la place le permet.
    if (chosen.quality < 0.92) {
      const next = Math.min(0.92, Math.round((chosen.quality + 0.14) * 100) / 100);
      const attempt = await tryTier(chosen.side, next);
      if (attempt && attempt.bytes <= budget) {
        chosen = attempt;
        continue;
      }
    }

    // b) Sinon monter la taille — en baissant un peu la qualité si besoin.
    //    C'est ce qui fait la différence : un palier intermédiaire
    //    (plus grand, un peu moins fidèle) est souvent plus lisible qu'une
    //    petite image très fidèle.
    const grown = Math.min(maxSide, Math.round(chosen.side * 1.3));
    if (grown <= chosen.side) break;
    let grew = false;
    for (const drop of [0, 0.08, 0.16, 0.24]) {
      const quality = Math.max(0.05, Math.round((chosen.quality - drop) * 100) / 100);
      const attempt = await tryTier(grown, quality);
      if (attempt && attempt.bytes <= budget) {
        chosen = attempt;
        grew = true;
        break;
      }
    }
    if (!grew) break;
  }

  const decision = pickQrTier(attempts);
  // Le palier retourné est CELUI de la décision (le plus grand palier correct
  // parmi les essais), pas le palier au bout de la boucle d'affinage : les
  // deux pouvaient diverger, et `usable` décrivait alors un autre palier que
  // celui affiché à l'utilisateur.
  const winnerAttempt = decision.chosen ?? chosen;
  const winner = encoded.get(`${winnerAttempt.side}:${winnerAttempt.quality}`);
  if (!winner) return null;

  return {
    attempt: winnerAttempt,
    dataUrl: DATA_URL_PREFIXES.webp + (await blobToBase64(winner)),
    // Sans pallier correct, l'appelant saura qu'il doit basculer sur la
    // séquence plutôt que d'afficher une vignette illisible.
    usable: decision.usable,
  };
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
async function renderTier(
  blob: Blob,
  maxSidePx: number,
  quality: number
): Promise<CompressedImage | null> {
  const source = await decodeImage(blob);
  if (!source) return null;

  const longest = Math.max(source.width, source.height, 1);
  const side = Math.max(1, Math.min(maxSidePx, longest));
  const width = Math.max(1, Math.round((source.width / longest) * side));
  const height = Math.max(1, Math.round((source.height / longest) * side));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);

  const encoded = await encode(canvas, quality);
  if (!encoded) return null;
  return { ...encoded, maxSidePx, quality };
}

async function encode(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<{ blob: Blob; mime: string; bytes: number } | null> {
  const webp = await toBlob(canvas, "image/webp", quality);
  if (webp && webp.type === "image/webp") {
    return { blob: webp, mime: "image/webp", bytes: webp.size };
  }
  // Repli JPEG pour les navigateurs sans encodeur WebP.
  const jpeg = await toBlob(canvas, "image/jpeg", quality);
  if (!jpeg) return null;
  return { blob: jpeg, mime: "image/jpeg", bytes: jpeg.size };
}

function toBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

type DrawableImage = ImageBitmap | HTMLImageElement;

async function decodeImage(blob: Blob): Promise<DrawableImage | null> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // On tente le repli <img> ci-dessous.
    }
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      // L'URL n'est plus utile une fois l'image décodée en mémoire.
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}