/**
 * Écrit src/lib/memes.ts depuis `scripts/photo-meme-defs.mjs` et les fichiers
 * réellement présents dans public/memes/.
 *
 * Pourquoi généré : les dimensions d'affichage déclarées dans le registre
 * doivent correspondre AU PIXEL PRÈS aux fichiers servis. Les écrire à la
 * main, c'est garantir un décalage de mise en page (CLS) le jour où l'une
 * des images est régénérée à une autre taille.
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
    description: def.description,
    image: `/memes/meme-${def.id}.webp`,
    thumb: `/memes/meme-${def.id}-thumb.webp`,
    qrImage: `/memes/meme-${def.id}-qr.jpg`,
    width: display.width,
    height: display.height,
    thumbWidth: thumb.width,
    thumbHeight: thumb.height,
    qrWidth: qr.width,
    qrHeight: qr.height,
    topCaption: def.top,
    bottomCaption: def.bottom,
    qrTop: def.qrTop,
    qrBottom: def.qrBottom,
    ton: def.ton,
    credit: def.credit,
    license: def.license,
    source: def.source,
  });
}

const body = entries
  .map(
    (e) => `  {
    id: "${e.id}",
    title: ${JSON.stringify(e.title)},
    description: ${JSON.stringify(e.description)},
    image: "${e.image}",
    thumb: "${e.thumb}",
    qrImage: "${e.qrImage}",
    width: ${e.width},
    height: ${e.height},
    thumbWidth: ${e.thumbWidth},
    thumbHeight: ${e.thumbHeight},
    qrWidth: ${e.qrWidth},
    qrHeight: ${e.qrHeight},
    topCaption: ${JSON.stringify(e.topCaption)},
    bottomCaption: ${JSON.stringify(e.bottomCaption)},
    qrTop: ${JSON.stringify(e.qrTop)},
    qrBottom: ${JSON.stringify(e.qrBottom)},
    ton: ${JSON.stringify(e.ton)},
    credit: ${JSON.stringify(e.credit)},
    license: ${JSON.stringify(e.license)},
    source: ${JSON.stringify(e.source)},
  }`
  )
  .join(",\n");

const ts = `/**
 * Registre des mèmes — GÉNÉRÉ, ne pas éditer à la main.
 *
 * Source : scripts/photo-meme-defs.mjs.
 * Régénérer : npm run memes
 *
 * Trois fichiers par mème, parce qu'ils n'ont PAS le même travail :
 *  - \`image\` : la version d'affichage, 1080 px, la qualité d'abord ;
 *  - \`thumb\`  : la vignette de la bibliothèque, 30 images chargées sur
 *    la même page sans elles ;
 *  - \`qrImage\` : la charge utile du QR unique, 2 196 octets d'image
 *    MAXIMUM (miroir de src/lib/qr-image.ts). C'est un recadrage serré sur
 *    le visage avec un texte réduit : à ce poids, une photo complète
 *    deviendrait illisible.
 *
 * Pourquoi un registre statique et pas des lignes en base : les images
 * vivent déjà dans public/memes/ (fichiers versionnés, servis directement),
 * et un mème n'est pas un contenu utilisateur.
 */

export interface Meme {
  id: string;
  title: string;
  description: string;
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
  topCaption: string;
  bottomCaption: string;
  /** Version courte des légendes, gravée sur l'image du QR. */
  qrTop: string;
  qrBottom: string;
  ton: string;
  /** Crédit de la photo source, conservé par honnêteté. */
  credit: string;
  license: string;
  source: string;
}

export const MEMES: Meme[] = [
${body},
];

export function memeById(id: string): Meme | null {
  return MEMES.find((meme) => meme.id === id) ?? null;
}
`;

await writeFile(REGISTRY, ts, "utf8");
console.log(`Registre écrit : ${entries.length} mèmes → src/lib/memes.ts`);