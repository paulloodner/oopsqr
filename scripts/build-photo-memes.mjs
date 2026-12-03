/**
 * Construit les photos du catalogue : sujet réel, recadré, SANS texte.
 *
 * Décision de conception : le site ne grave plus de légende sur l'image. C'est
 * l'utilisateur qui écrit ce qu'il veut dans le créateur. Une surcouche de texte
 * imposée rendait la photo moins réutilisable et doublonnait avec les outils
 * d'édition déjà présents.
 *
 * Trois fichiers par photo, parce que les usages divergent :
 *  - meme-<id>.webp       1080 px, l'affichage (la qualité d'abord)
 *  - meme-<id>-thumb.webp 400 px, les vignettes de la bibliothèque
 *  - meme-<id>-qr.jpg     ≤ 2 196 octets, la charge utile du QR unique
 *
 * Usage : node scripts/build-photo-memes.mjs [--only <id>]
 */
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const { PHOTO_MEMES } = await import("./photo-meme-defs.mjs");

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "memes");
const CACHE = path.join(ROOT, "data", "memes-src");

/** Octets d'image disponibles dans un QR unique (miroir de qr-image.ts). */
const IMAGE_BUDGET = 2196;

/** Grand carré de l'affichage : au-delà, aucun écran ne le montre. */
const DISPLAY = 1080;
const THUMB = 400;

/** Au-delà, la qualité JPEG s'effondre ; en dessous, la photo devient bouillie. */
const QR_MAX_SIDE = 448;

const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;

/** Charge la source depuis le cache local, sinon la télécharge une fois. */
async function loadSource(def) {
  await mkdir(CACHE, { recursive: true });
  const local = path.join(CACHE, def.src);
  try {
    return await readFile(local);
  } catch {
    const res = await fetch(def.srcUrl);
    if (!res.ok) throw new Error(`${def.id} : téléchargement impossible (${res.status})`);
    const bytes = Buffer.from(await res.arrayBuffer());
    await writeFile(local, bytes);
    console.log(`  ${def.id}: source téléchargée (${(bytes.length / 1024).toFixed(0)} Ko)`);
    return bytes;
  }
}

/** Recadrage carré centré sur un point de l'image, puis mis à l'échelle. */
async function square(input, crop, size) {
  const meta = await sharp(input).metadata();
  const side = Math.min(meta.width, meta.height) / crop.zoom;
  const cx = meta.width * crop.x;
  const cy = meta.height * crop.y;
  const left = Math.max(0, Math.min(meta.width - side, cx - side / 2));
  const top = Math.max(0, Math.min(meta.height - side, cy - side / 2));
  return sharp(input)
    .extract({ left: Math.round(left), top: Math.round(top), width: Math.round(side), height: Math.round(side) })
    .resize(size, size, { kernel: "lanczos3" })
    .toBuffer();
}

const defs = only ? PHOTO_MEMES.filter((d) => d.id === only) : PHOTO_MEMES;
await mkdir(OUT, { recursive: true });

for (const def of defs) {
  const photo = await loadSource(def);

  // 1. Affichage : la qualité d'abord.
  const display = await square(photo, def.crop, DISPLAY);
  const displayImg = await sharp(display).webp({ quality: 84, effort: 6 }).toBuffer();
  await writeFile(path.join(OUT, `meme-${def.id}.webp`), displayImg);

  // 2. Vignette : la bibliothèque en charge 30.
  const thumb = await sharp(display)
    .resize(THUMB, THUMB, { kernel: "lanczos3" })
    .webp({ quality: 76, effort: 6 })
    .toBuffer();
  await writeFile(path.join(OUT, `meme-${def.id}-thumb.webp`), thumb);

  // 3. QR : visage serré, sur la plus grande taille qui tienne dans le budget.
  //    Contrairement à une photo « éditée », rien n'est gravé : le seul coût est
  //    le visage lui-même, donc on peut viser plus grand qu'avant.
  let qr = null;
  for (const size of [QR_MAX_SIDE, 416, 384, 368, 352, 336, 320, 304]) {
    for (const quality of [8, 7, 6, 5, 4]) {
      const face = await square(photo, def.qrCrop, size);
      const jpeg = await sharp(face)
        .jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:2:0" })
        .toBuffer();
      if (jpeg.length <= IMAGE_BUDGET) {
        qr = { bytes: jpeg, size, quality };
        break;
      }
    }
    if (qr) break;
  }
  if (!qr) {
    console.error(`  ${def.id}: IMPOSSIBLE de tenir dans ${IMAGE_BUDGET} octets`);
    process.exitCode = 1;
    continue;
  }
  await writeFile(path.join(OUT, `meme-${def.id}-qr.jpg`), qr.bytes);

  console.log(
    `  ${def.id}: affichage ${(displayImg.length / 1024).toFixed(0)} Ko · vignette ${(thumb.length / 1024).toFixed(0)} Ko · ` +
      `QR ${qr.size} px q${qr.quality} ${qr.bytes.length} o / ${IMAGE_BUDGET}`
  );
}

console.log(`\n${defs.length} photos construites.`);