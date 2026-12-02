/**
 * Budget d'un QR unique pour une image — logique PURE (aucun canvas), donc
 * testable sans navigateur.
 *
 * L'objectif : faire tenir N'IMPORTE QUELLE image dans UN SEUL QR standard
 * (~2,2 Ko de données), en choisissant le meilleur couple
 * (dimensions × qualité × format) qui respecte le budget.
 *
 * Le budget est mesuré, pas estimé : un QR version 40 en mode octet porte
 * 2 953 octets, et le préfixe `data:...;base64,` ainsi que l'enveloppe base64
 * (+33 %) mangent une partie de cette capacité.
 */

/** Charge utile maximale d'un QR unique (v40, correction L, mode octet). */
export const QR_PAYLOAD_BUDGET = 2953;

/**
 * Préfixes des data: URL, du plus léger au plus lourd.
 * WebP est le format le plus léger qu'un navigateur sache ENCODER (AVIF est
 * plus petit encore mais aucun canvas ne peut le produire).
 */
export const DATA_URL_PREFIXES = {
  webp: "data:image/webp;base64,",
  jpeg: "data:image/jpeg;base64,",
} as const;

export type QrImageFormat = keyof typeof DATA_URL_PREFIXES;

/**
 * Octets d'image disponibles une fois le préfixe et le base64 décomptés.
 *
 * Le calcul est exact, pas approché : le base64 padde (3 octets -> 4 caractères,
 * avec `=` final), donc un budget naïf en `(n * 3/4)` accepte des images dont le
 * payload dépasse d'un ou deux caractères la capacité du QR.
 */
export function imageBytesBudget(format: QrImageFormat = "webp"): number {
  const prefix = DATA_URL_PREFIXES[format].length;
  const base64Budget = QR_PAYLOAD_BUDGET - prefix;
  const groups = Math.floor(base64Budget / 4); // groupes complets de 3 octets
  return groups * 3;
}

/** Longueur du payload QR produite par une image de `imageBytes` octets. */
export function payloadLength(imageBytes: number, format: QrImageFormat = "webp"): number {
  const base64 = Math.ceil(imageBytes / 3) * 4;
  return DATA_URL_PREFIXES[format].length + base64;
}

/**
 * Dimensions candidates, de la plus grande à la plus petite.
 *
 * La première candidate est toujours la taille de la source elle-même (plafonnée
 * à 512 px) : on ne rapetissit JAMAIS sans raison, et on ne réduit que si le
 * budget ou la qualité l'exige.
 */
export function qrSizeLadder(sourceSide: number): number[] {
  const own = Math.max(16, Math.min(sourceSide, 512));
  const caps = [512, 384, 320, 256, 224, 192, 168, 144, 128, 116, 104, 88, 72];
  return [own, ...caps.filter((side) => side < own)];
}

/** Palier de qualité, du plus fidèle au plus dégradé. */
export const QR_QUALITY_STEPS = [0.92, 0.8, 0.68, 0.56, 0.44, 0.34, 0.24, 0.14, 0.07];

export interface QrAttempt {
  side: number;
  quality: number;
  bytes: number;
}

/**
 * Seuils de qualité en dessous desquels une image n'est plus présentation :
 * on préfère alors la basculer sur la séquence de QR (plus de place, mais un
 * logiciel dédié est nécessaire pour la lire).
 */
export const QR_MIN_QUALITY = 0.34;
export const QR_MIN_SIDE = 104;

export interface QrTierDecision {
  /** Palier retenu, ou null si aucun ne sauve la mise. */
  chosen: QrAttempt | null;
  /** Vrai si l'image tient dans un seul QR sans perte rédhibitoire. */
  usable: boolean;
  /** Pourquoi ce palier a été retenu (journalisation, tests). */
  reason: "qualite_correcte" | "meilleur_disponible" | "aucun";
}

/**
 * Choisit le palier parmi les essais réellement encodés.
 *
 * Règle : la plus GRANDE dimension dont la qualité obtenue reste correcte.
 * Quand plusieurs tailles tiennent, la plus grande garde le plus de détail
 * (texte d'un mème, contours) ; quand aucune n'atteint le seuil de qualité, on
 * prend celle qui s'en rapproche le plus — c'est au appelant de décider si ça
 * vaut le coup face à la séquence.
 */
export function pickQrTier(attempts: QrAttempt[]): QrTierDecision {
  const fitting = attempts.filter((a) => a.bytes <= imageBytesBudget("webp"));
  if (fitting.length === 0) return { chosen: null, usable: false, reason: "aucun" };

  const correct = fitting.filter((a) => a.quality >= QR_MIN_QUALITY && a.side >= QR_MIN_SIDE);
  if (correct.length > 0) {
    const best = correct.reduce((a, b) => (b.side > a.side ? b : a));
    return { chosen: best, usable: true, reason: "qualite_correcte" };
  }

  // Aucun palier correct : on garde le moins mauvais (le plus de détails).
  const best = fitting.reduce((a, b) => (b.side > a.side ? b : a));
  return { chosen: best, usable: false, reason: "meilleur_disponible" };
}

/** Résumé lisible, affiché à l'utilisateur. */
export function describeQrImage(attempt: QrAttempt): string {
  const kb = Math.max(1, Math.round(attempt.bytes / 1024));
  return `${attempt.side}×${attempt.side} · qualité ${attempt.quality.toFixed(2)} · ${kb} Ko · 1 QR standard`;
}

/** Charge utile réellement occupée dans le QR, en pourcentage du budget. */
export function qrPayloadUsage(attempt: QrAttempt, format: QrImageFormat = "webp"): number {
  return Math.round((payloadLength(attempt.bytes, format) / QR_PAYLOAD_BUDGET) * 100);
}