/**
 * Compression adaptative d'image.
 *
 * Objectif : l'utilisateur dépose une image de n'importe quel poids (jusqu'à
 * plusieurs Mo) et n'a jamais à toucher un réglage technique. Le module
 * cherche le premier palier (dimensions × qualité) qui atteint le poids cible,
 * en s'arrêtant dès que c'est possible.
 *
 * Volontairement "pur" : aucune dépendance au DOM pour la logique de décision,
 * ce qui la rend testable sans navigateur.
 */

export interface CompressAttempt {
  maxSidePx: number;
  quality: number;
}

export interface CompressionTarget {
  /** Poids maximal souhaité, en octets. */
  maxBytes: number;
  /** Côté maximal de l'image de départ (évite d'agrandir). */
  sourceWidth: number;
  sourceHeight: number;
  /** Nombre maximum de tentatives avant abandon. */
  maxAttempts?: number;
}

export interface CompressionPlan {
  attempts: CompressAttempt[];
  /** Résumé humain, ex. « 1200×1200 q0,86 → 800×800 q0,55 ». */
  steps: number;
  targetBytes: number;
}

/** Paliers de qualité, du plus fidèle au plus agressif. */
export const QUALITY_STEPS = [0.86, 0.72, 0.6, 0.48, 0.36, 0.26, 0.18, 0.12];

/** Paliers de dimensions (côté maximal), du plus grand au plus petit. */
export const SIZE_STEPS = [1200, 800, 640, 480, 320, 220, 160, 110];

/**
 * Construit le plan d'essais : on réduit d'abord la qualité à taille constante
 * (moins destructif), puis on descend les dimensions.
 */
export function planCompression(target: CompressionTarget): CompressionPlan {
  const maxSide = Math.max(target.sourceWidth, target.sourceHeight, 1);
  const sizes = SIZE_STEPS.filter((s) => s <= maxSide);
  const finalSizes = sizes.length > 0 ? sizes : [Math.min(maxSide, 110)];
  const attempts: CompressAttempt[] = [];

  // Qualité seule, taille de départ inchangée.
  for (const q of QUALITY_STEPS) {
    attempts.push({ maxSidePx: finalSizes[0], quality: q });
  }
  // Puis réduction progressive des dimensions.
  for (const size of finalSizes.slice(1)) {
    for (const q of QUALITY_STEPS) {
      attempts.push({ maxSidePx: size, quality: q });
    }
  }

  return {
    attempts,
    steps: attempts.length,
    targetBytes: target.maxBytes,
  };
}

/**
 * Applique le premier essai qui atteint la cible. `render` produit le blob pour
 * un palier donné ; la recherche s'arrête dès que le poids convient.
 */
export async function compressToTarget(
  target: CompressionTarget,
  render: (attempt: CompressAttempt) => Promise<number>
): Promise<{ attempt: CompressAttempt; bytes: number } | null> {
  const plan = planCompression(target);
  const limit = Math.min(plan.attempts.length, target.maxAttempts ?? 24);

  for (let i = 0; i < limit; i += 1) {
    const attempt = plan.attempts[i];
    const bytes = await render(attempt);
    if (bytes <= target.maxBytes) return { attempt, bytes };
  }
  return null;
}

/** Ratio de compression lisible, ex. « 1,2 Mo → 180 ko ». */
export function describeCompression(originalBytes: number, finalBytes: number): string {
  const a = formatKb(originalBytes);
  const b = formatKb(finalBytes);
  if (finalBytes >= originalBytes) return `${a} → ${b} (pas de gain)`;
  const ratio = originalBytes / Math.max(finalBytes, 1);
  return `${a} → ${b} (${ratio >= 10 ? `÷${Math.round(ratio)}` : `÷${ratio.toFixed(1)}`})`;
}

export function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}