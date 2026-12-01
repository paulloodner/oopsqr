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

/** Rend un palier : redimensionne le grand côté puis compresse. */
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