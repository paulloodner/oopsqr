/**
 * Séquence de QR « images » — dépassement de la limite monochrome d'un QR.
 *
 * La norme ISO/IEC 18004 fixe à 2 953 octets la charge maximale d'un symbole
 * (version 40, correction d'erreur L, mode binaire). Impossible à dépasser
 * dans UN QR : c'est la géométrie du symbole.
 *
 * La méthode éprouvée (BBQr / BC-UR, utilisée par les portefeuilles Bitcoin) :
 * découper les données en N trames, chacune encodée dans son propre QR, puis
 * les ré-assembler côté scanner. Chaque trame est autonome et porte son index,
 * ce qui permet de scanner dans le désordre et de détecter les trous.
 *
 * Format d'une trame (texte, sans dépendance binaire) :
 *   OQR1|<type>|<total_trames>|<index>|<empreinte>|<chunk_base64>
 *
 * Aucune de ces informations n'est secrète : la confidentialité vient du
 * chiffrement des données elles-mêmes, pas de ce format de transport.
 */

/** Charge utile visée par trame, en octets, avant base64. */
export const DEFAULT_FRAME_DATA_BYTES = 1600;
/** Charge maximale théorique d'un QR (v40, ECC L, mode binaire). */
export const MAX_SINGLE_QR_BYTES = 2953;

export interface QrFrame {
  /** Index de la trame (0-based, ordre d'affichage). */
  index: number;
  /** Nombre total de trames. */
  total: number;
  /** Le texte à encoder dans le QR. */
  text: string;
}

export interface EncodeOptions {
  /** Octets de données par trame (avant base64). */
  chunkBytes?: number;
  /** Étiquette courte du contenu (ex. "img", "wifi"). */
  type?: string;
}

/** Empreinte FNV-1a 32 bits du payload complet, en hexa. */
export function payloadDigest(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function encodeQrFrames(data: Uint8Array, options: EncodeOptions = {}): QrFrame[] {
  const chunkBytes = Math.max(64, Math.min(options.chunkBytes ?? DEFAULT_FRAME_DATA_BYTES, MAX_SINGLE_QR_BYTES));
  const type = options.type ?? "bin";
  // IMPORTANT : on encode TOUT le payload en base64 AVANT de découper.
  // Découper des octets puis encoder chaque morceau casserait l'alignement
  // base64 (3 octets -> 4 caractères) et la concaténation serait fausse.
  const b64 = uint8ToBase64(data);
  const total = Math.max(1, Math.ceil(b64.length / chunkBytes));
  const digest = payloadDigest(data);
  const frames: QrFrame[] = [];

  for (let index = 0; index < total; index += 1) {
    const start = index * chunkBytes;
    const chunk = b64.slice(start, Math.min(start + chunkBytes, b64.length));
    frames.push({
      index,
      total,
      text: `OQR1|${type}|${total}|${index}|${digest}|${chunk}`,
    });
  }
  return frames;
}

export interface DecodedFrame {
  index: number;
  text: string;
}

export interface DecodeResult {
  ok: boolean;
  bytes?: Uint8Array;
  /** Empreinte calculée sur les données ré-assemblées. */
  digest?: string;
  /** Indices manquants, si la séquence est incomplète. */
  missing?: number[];
  error?: string;
}

/** Ré-assemble des trames reçues dans le désordre. */
export function decodeQrFrames(frames: DecodedFrame[]): DecodeResult {
  if (frames.length === 0) return { ok: false, error: "aucune trame" };
  const parts: string[] = [];
  let total = 0;
  let digest = "";

  for (const frame of frames) {
    const fields = frame.text.split("|");
    if (fields.length !== 6 || fields[0] !== "OQR1") {
      return { ok: false, error: `trame ${frame.index} : format invalide` };
    }
    const fTotal = Number(fields[2]);
    const fIndex = Number(fields[3]);
    if (!Number.isInteger(fIndex) || !Number.isInteger(fTotal) || fIndex < 0 || fIndex >= fTotal) {
      return { ok: false, error: `trame ${frame.index} : entête invalide` };
    }
    if (digest && fields[4] !== digest) {
      return { ok: false, error: "trames issues de séquences différentes" };
    }
    total = fTotal;
    digest = fields[4];
    parts[fIndex] = fields[5];
  }

  const missing: number[] = [];
  for (let i = 0; i < total; i += 1) {
    if (!parts[i]) missing.push(i);
  }
  if (missing.length > 0) return { ok: false, missing, digest, error: `${missing.length} trame(s) manquante(s)` };

  const bytes = base64ToUint8(parts.join(""));
  const actual = payloadDigest(bytes);
  if (actual !== digest) return { ok: false, error: "empreinte incohérente", digest: actual };
  return { ok: true, bytes, digest: actual };
}

/** Nombre de trames nécessaires pour un volume de données (base64 inclus). */
export function estimateFrameCount(dataBytes: number, chunkBytes = DEFAULT_FRAME_DATA_BYTES): number {
  // Les trames découpent la représentation base64 (+33 % d'enveloppe).
  const b64Length = Math.ceil(dataBytes / 3) * 4;
  return Math.max(1, Math.ceil(b64Length / chunkBytes));
}

/** Durée de scan estimée à un rythme donné, en secondes. */
export function estimateScanSeconds(dataBytes: number, fps: number, chunkBytes = DEFAULT_FRAME_DATA_BYTES): number {
  const frames = estimateFrameCount(dataBytes, chunkBytes);
  return Math.round((frames / Math.max(1, fps)) * 10) / 10;
}

/* ------------------------------------------------------------------ helpers */

export function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function base64ToUint8(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}