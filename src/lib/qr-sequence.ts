/**
 * Séquence de QR affichable pour une image.
 *
 * Le codec `qr-frames` découpe des octets en trames ; ce module ajoute ce dont
 * l'interface a besoin : le nombre de QR à scanner, la durée estimée, et un
 * avertissement quand la séquence devient pénale pour la personne qui scanne.
 *
 * Aucune limite magique cachée : les chiffres viennent du codec, et le seuil
 * d'avertissement est une constante exportée, donc testable.
 */

import {
  encodeQrFrames,
  estimateFrameCount,
  estimateScanSeconds,
  type QrFrame,
} from "./qr-frames";

/**
 * Poids cible de l'image en mode hors ligne (séquence). Au-delà, le nombre de
 * trames devient décourageant à scanner (~54 trames pour 64 Ko) : on préfère
 * une image un peu plus compressée, mais qui se scanne en une fois.
 */
export const OFFLINE_IMAGE_MAX_BYTES = 64_000;

/** Nombre de trames au-delà duquel on avertit avant de lancer le scan. */
export const MAX_FRAMES_SOFT = 240;

/** Rythme de scan d'un téléphone, en QR par seconde. */
export const DEFAULT_SCAN_FPS = 8;

export interface ImageSequence {
  frames: QrFrame[];
  count: number;
  /** Taille des données encodées (payload chiffré + clé en tête). */
  dataBytes: number;
  scanSeconds: number;
  /** Message d'avertissement, ou null si la séquence reste confortable. */
  warning: string | null;
}

export function buildImageSequence(
  data: Uint8Array,
  type = "img",
  fps = DEFAULT_SCAN_FPS
): ImageSequence {
  const frames = encodeQrFrames(data, { type });
  return {
    frames,
    count: frames.length,
    dataBytes: data.length,
    scanSeconds: estimateScanSeconds(data.length, fps),
    warning: sequenceWarning(frames.length),
  };
}

/** Avertissement lisible quand la séquence devient trop longue à scanner. */
export function sequenceWarning(count: number, fps = DEFAULT_SCAN_FPS): string | null {
  if (count <= MAX_FRAMES_SOFT) return null;
  const seconds = Math.round((count / Math.max(1, fps)) * 10) / 10;
  return `${count} QR à scanner, environ ${seconds} s : choisis une image plus simple.`;
}

/** Résumé affiché dans l'éditeur, ex. « 137 QR · ~17 s de scan ». */
export function describeSequence(dataBytes: number, fps = DEFAULT_SCAN_FPS): string {
  const count = estimateFrameCount(dataBytes);
  const seconds = estimateScanSeconds(dataBytes, fps);
  return `${count} QR · ~${seconds} s de scan`;
}

/** Texte de la trame i (affichage) — évite de manipuler les champs en dur. */
export function frameTextAt(sequence: ImageSequence, index: number): string {
  const frame = sequence.frames[Math.max(0, Math.min(index, sequence.count - 1))];
  return frame?.text ?? "";
}

/**
 * Clé d'identité du CONTENU d'une séquence.
 *
 * Le lecteur de QR ne doit redémarrer que si la séquence change réellement.
 * Comparer l'identité du tableau ne suffit pas : un parent qui se re-rend
 * recrée le tableau à chaque fois, et la séquence redémarrait alors en boucle
 * (compteur bloqué sur les premières trames). On compare donc le nombre de
 * trames et les trames de bord, qui changent avec le contenu.
 */
export function sequenceContentKey(frames: string[]): string {
  if (frames.length === 0) return "";
  return `${frames.length}:${frames[0]}:${frames[frames.length - 1]}`;
}