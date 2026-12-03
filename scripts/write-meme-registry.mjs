/**
 * Écrit src/lib/memes.ts depuis `scripts/photo-meme-defs.mjs` et les fichiers
 * réellement présents dans public/memes/.
 *
 * Pourquoi généré : les dimensions annoncées doivent correspondre AU PIXEL PRÈS
 * aux fichiers servis. Les écrire à la main garantit un décalage de mise en
 * page (CLS) le jour où une image est régénérée à une autre taille.
 *
 * Usage : node scripts/write-meme-registry.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "memes");
const REGISTRY = path.join(ROOT, "src", "lib", "memes.ts");

const { PHOTO_MEMES } = await import("./photo-meme-defs.mjs");

/** Dimensions lues depuis l'en-tête réel du fichier (PNG, WebP lossy/lossless). */
async function imageSize(file) {
  const buf = await readFile(path.join(OUT, file));
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") {
    return { width: (buf.readUIntLE(24, 3) & 0xffffff) + 1, height: (buf.readUIntLE(27, 3) & 0xffffff) + 1 };
  }
  throw new Error(`format non lu : ${file}`);
}

/** Dimensions d'un JPEG, en parcourant ses marqueurs. */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    if (marker === 0xda) break;
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error("dimensions JPEG introuvables");
}

const entries = [];
for (const def of PHOTO_MEMES) {
  const display = await imageSize(`meme-${def.id}.webp`);
  const thumb = await imageSize(`meme-${def.id}-thumb.webp`);
  const qr = jpegSize(await readFile(path.join(OUT, `meme-${def.id}-qr.jpg`)));
  entries.push({
    id: def.id,
    title: def.title,
    credit: def.credit,
    license: def.license,
    source: def.source,
    image: `/memes/meme-${def.id}.webp`,
    thumb: `/memes/meme-${def.id}-thumb.webp`,
    qrImage: `/memes/meme-${def.id}-qr.jpg`,
    width: display.width,
    height: display.height,
    thumbWidth: thumb.width,
    thumbHeight: thumb.height,
    qrWidth: qr.width,
    qrHeight: qr.height,
  });
}

const body = entries
  .map(
    (e) => `  {
    id: "${e.id}",
    title: ${JSON.stringify(e.title)},
    credit: ${JSON.stringify(e.credit)},
    license: ${JSON.stringify(e.license)},
    source: ${JSON.stringify(e.source)},
    image: "${e.image}",
    thumb: "${e.thumb}",
    qrImage: "${e.qrImage}",
    width: ${e.width},
    height: ${e.height},
    thumbWidth: ${e.thumbWidth},
    thumbHeight: ${e.thumbHeight},
    qrWidth: ${e.qrWidth},
    qrHeight: ${e.qrHeight},
  }`
  )
  .join(",\n");

const ts = `/**
 * Catalogue des photos — GÉNÉRÉ, ne pas éditer à la main.
 *
 * Source : scripts/photo-meme-defs.mjs. Régénérer : npm run memes
 *
 * Pas de légende, pas de description : chaque photo est une image BRUTE que
 * l'utilisateur légende lui-même dans le créateur. Le titre ne décrit que le
 * sujet — il sert de titre de page, de texte alternatif et d'aperçu social.
 *
 * Trois fichiers par photo, parce que les usages divergent :
 *  - \`image\` : la version d'affichage, 1080 px, la qualité d'abord ;
 *  - \`thumb\` : la vignette de la bibliothèque, 30 images par page sans elles ;
 *  - \`qrImage\` : la charge utile du QR unique, 2 196 octets d'image MAXIMUM
 *    (miroir de src/lib/qr-image.ts). C'est un recadrage serré sur le sujet :
 *    à ce poids, une photo complète deviendrait illisible.
 */

export interface Meme {
  id: string;
  /** Le sujet de la photo — sert aussi de texte alternatif. */
  title: string;
  /** Crédit de la photo source, conservé par honnêteté. */
  credit: string;
  license: string;
  source: string;
  /** Version d'affichage, sous /public. */
  image: string;
  /** Vignette pour les grilles. */
  thumb: string;
  /** Image transportée dans le QR unique. */
  qrImage: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  qrWidth: number;
  qrHeight: number;
}

export const MEMES: Meme[] = [
${body},
];

export function memeById(id: string): Meme | null {
  return MEMES.find((meme) => meme.id === id) ?? null;
}
`;

await writeFile(REGISTRY, ts, "utf8");
console.log(`Registre écrit : ${entries.length} photos → src/lib/memes.ts`);