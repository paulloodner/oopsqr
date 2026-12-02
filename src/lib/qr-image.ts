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

/**
 * Capacités en octets du mode octet, niveau de correction L, versions 1 à 40.
 *
 * Cette table est la norme (ISO/IEC 18004). Elle sert de garde-fou : un
 * payload qui dépasse la capacité de la version 40 ne tient dans AUCUN QR
 * standard, quelle que soit la façon dont l'encodeur découpe ses segments.
 */
export const QR_BYTE_CAPACITIES_L = [
  17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644,
  718, 792, 858, 929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840,
  1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953,
];

/** Nombre maximal de modules d'un QR standard (version 40). */
export const QR_MAX_MODULES = 177;

/**
 * Version correspondant à un nombre de modules.
 *
 * La norme donne 21 modules pour la version 1, puis 4 modules de plus par
 * version : 21 + 4 × (version − 1), soit 177 modules pour la version 40 —
 * le maximum, celui qui porte un QR de 2 953 octets.
 *
 * On ne PRÉDIIT PAS la version à partir de la longueur du payload : l'encodeur
 * peut découper un même texte en segments de modes différents (numérique,
 * alphanumérique, octet), et le nombre de modules varie alors d'un octet près.
 * La version se lit donc sur le QR réellement produit.
 */
export function qrVersionFromModules(modules: number): number | null {
  if (modules < 21 || modules > QR_MAX_MODULES) return null;
  const version = (modules - 17) / 4;
  return Number.isInteger(version) ? version : null;
}

/**
 * Largeur minimale d'impression, en centimètres, pour un scan fiable.
 *
 * On retient 3 pixels par module : en dessous, un téléphone a du mal à lire
 * les modules. 96 pixels par pouce, soit 2,54 cm.
 */
export const MIN_PIXELS_PER_MODULE = 3;

export function qrMinPrintWidthCm(modules: number): number {
  const cm = (modules * MIN_PIXELS_PER_MODULE * 2.54) / 96;
  return Math.ceil(cm * 10) / 10;
}