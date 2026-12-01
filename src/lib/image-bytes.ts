/**
 * Ponts octets ↔ image, utilisés côté navigateur pour transporter une image
 * dans un QR (hors ligne) ou dans un blob chiffré (connecté).
 */

/** Blob -> octets (le QR et le chiffrement travaillent en octets). */
export async function blobToBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

/** Reconnaît le format d'une image par ses octets d'en-tête. */
export function sniffImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // WebP : "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  // PNG : 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG : FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

/**
 * Transforme des octets déchiffrés en URL affichable. L'appelant doit révoquer
 * l'URL quand l'image n'est plus montrée (fuite mémoire sinon).
 */
export function bytesToObjectUrl(bytes: Uint8Array, mime: string): string {
  const blob = new Blob([bytes as unknown as BlobPart], { type: mime });
  return URL.createObjectURL(blob);
}