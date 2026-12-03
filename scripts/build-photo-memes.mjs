/**
 * Construit les mèmes PHOTO : sujet réel + texte incrusté dans l'image.
 *
 * Une leçon mesurée pendant la conception : le budget d'un QR unique
 * (2 196 octets d'image) est TROP PETIT pour une photo. À 2 196 octets, un
 * JPEG de visage tient en 320 px de côté et le texte devient illisible ; un
 * PNG postérisé descend encore plus bas. Le seul compromis qui marche est
 * de NE PAS réutiliser l'image d'affichage : la version QR est un recadrage
 * serré sur le visage, avec un texte réduit à deux mots-clés, sur 352 px.
 * Le visage reste reconnaissable, la blague se lit.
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

/** Police des mèmes. Impact est la référence ; repli si la machine ne l'a pas. */
const FONT = "Impact, 'Arial Black', 'Anton', sans-serif";

/** Largeur moyenne d'un caractère Impact majuscule, en fractions de la casse. */
const CHAR = 0.47;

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

/** Découpe un texte en lignes d'au maximum `maxChars` caractères. */
function wrap(text, maxChars) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= maxChars) line += " " + word;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function escapeXml(text) {
  return text.replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">");
}

/**
 * Gabarit de texte, à la façon d'un mème : blanc épais, contour noir,
 * centré, collé aux bords haut et bas.
 *
 * `ratio` est la taille de police en fraction du côté ; `lines` le maximum
 * par bloc. La police rétrécit d'elle-même jusqu'à ce que la plus longue
 * ligne tienne dans la largeur utile — sinon un mème long déborderait hors
 * du cadre.
 */
function textOverlay(size, top, bottom, ratio, maxLines = 2) {
  const usable = size * 0.94;
  let fs = Math.round(size * ratio);
  let topLines;
  let bottomLines;
  for (;;) {
    const maxChars = Math.floor(usable / (CHAR * fs));
    topLines = wrap(top, maxChars);
    bottomLines = wrap(bottom, maxChars);
    const widest = Math.max(
      ...[...topLines, ...bottomLines].map((l) => l.length * CHAR * fs)
    );
    if (widest <= usable || fs <= Math.round(size * 0.045)) break;
    fs -= 2;
  }
  const gap = fs * 1.06;
  const stroke = Math.max(2, Math.round(fs * 0.12));
  const body = (lines, firstY) =>
    lines.map((line, i) => `<text x="${size / 2}" y="${Math.round(firstY + i * gap)}">${escapeXml(line)}</text>`).join("");
  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <g font-family="${FONT}" font-size="${fs}" font-weight="bold" fill="#fff" stroke="#000"
     stroke-width="${stroke}" paint-order="stroke" text-anchor="middle" style="letter-spacing:0">
    ${body(topLines, fs + 6)}
    ${body(bottomLines.map((l, i) => l), size - 8 - (bottomLines.length - 1) * gap)}
  </g>
</svg>`;
}

const defs = only ? PHOTO_MEMES.filter((d) => d.id === only) : PHOTO_MEMES;
await mkdir(OUT, { recursive: true });

for (const def of defs) {
  const photo = await loadSource(def);

  // 1. Affichage : la qualité d'abord.
  const display = await square(photo, def.crop, DISPLAY);
  const displayImg = await sharp(display)
    .composite([{ input: Buffer.from(textOverlay(DISPLAY, def.top, def.bottom, 0.068)) }])
    .webp({ quality: 84, effort: 6 })
    .toBuffer();
  await writeFile(path.join(OUT, `meme-${def.id}.webp`), displayImg);

  // 2. Vignette : la bibliothèque en charge 30.
  const thumb = await sharp(display)
    .resize(THUMB, THUMB, { kernel: "lanczos3" })
    .composite([{ input: Buffer.from(textOverlay(THUMB, def.top, def.bottom, 0.078)) }])
    .webp({ quality: 76, effort: 6 })
    .toBuffer();
  await writeFile(path.join(OUT, `meme-${def.id}-thumb.webp`), thumb);

  // 3. QR : visage serré + deux mots-clés, sur la plus grande taille qui tienne.
  let qr = null;
  for (const size of [384, 368, 352, 336, 320, 304]) {
    for (const quality of [7, 6, 5, 4]) {
      const face = await square(photo, def.qrCrop, size);
      const composed = await sharp(face)
        .composite([{ input: Buffer.from(textOverlay(size, def.qrTop, def.qrBottom, 0.1)) }])
        .toBuffer();
      const jpeg = await sharp(composed)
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

console.log(`\n${defs.length} mèmes photo construits.`);