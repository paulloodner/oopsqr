/**
 * Règle les illustrations de mèmes pour qu'elles tiennent dans UN SEUL QR.
 *
 * Deux enseignements mesurés pendant la construction de ce script :
 *
 * 1. Le budget est de 2 196 octets d'image. Un QR version 40 porte 2 953
 *    octets ; il faut retirer le préfixe `data:image/…;base64,` et l'enveloppe
 *    base64 (+33 %, plus le padding). Voir src/lib/qr-image.ts, qui est la
 *    source de vérité et est testée.
 * 2. WebP n'est PAS toujours le plus léger. Sur une illustration à aplats et
 *    peu de couleurs, un PNG à palette réduite bat souvent le WebP. On essaie
 *    donc les deux et on garde le plus petit — c'est le sens de « le format
 *    d'image le plus léger ».
 *
 * Usage : node scripts/tune-memes.mjs [--keep-stale]
 */
import { createRequire } from "node:module";
import { readFile, writeFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

/** Octets d'image disponibles dans un QR unique (miroir de qr-image.ts). */
const IMAGE_BUDGET = 2196;
const SIZES = [384, 320, 256, 224, 192, 168, 144, 128];
const QUALITIES = [0.86, 0.72, 0.6, 0.48, 0.36, 0.26, 0.16];
const SRC = path.join(process.cwd(), "public", "memes");

/**
 * Encode un palier dans un format donné. Renvoie null si l'encodage échoue :
 * un palier non produit ne doit JAMAIS être considéré comme conforme.
 */
async function encode(svg, size, quality, format) {
  let pipeline = sharp(Buffer.from(svg), { density: 96 }).resize(size, size, {
    kernel: "lanczos3",
  });
  if (format === "webp") {
    // sharp attend la qualité WebP en entier 1..100.
    pipeline = pipeline.webp({ quality: Math.round(quality * 100), effort: 6 });
  } else {
    // PNG à palette : la qualité pilote le nombre de couleurs (4 à 64).
    pipeline = pipeline.png({
      compressionLevel: 9,
      palette: true,
      colors: Math.max(4, Math.round(quality * 64)),
      dither: 0,
      effort: 10,
    });
  }
  try {
    return await pipeline.toBuffer();
  } catch {
    return null;
  }
}

/**
 * Cherche le meilleur encodage qui tienne.
 *
 * Le critère est la QUALITÉ d'abord, puis la taille : un mème illisible à
 * 256 px ne vaut pas mieux qu'un mème net à 192 px. On explore toutes les
 * tailles avant de choisir — s'arrêter à la première qui passe produisait des
 * 256 px de qualité 0,16, le pire des deux mondes.
 */
async function tune(file) {
  const name = path.parse(file).name;
  const svg = await readFile(path.join(SRC, file), "utf8");
  let best = null;

  for (const size of SIZES) {
    for (const quality of QUALITIES) {
      for (const format of ["png", "webp"]) {
        const buffer = await encode(svg, size, quality, format);
        if (!buffer || buffer.length > IMAGE_BUDGET) continue;
        const better =
          !best ||
          quality > best.quality ||
          (quality === best.quality && size > best.size) ||
          (quality === best.quality && size === best.size && buffer.length < best.bytes);
        if (better) {
          best = { size, quality, format, bytes: buffer.length, buffer };
        }
      }
    }
  }

  if (!best) {
    console.log(`  ${name}: aucun palier sous ${IMAGE_BUDGET} octets`);
    return null;
  }

  const ext = best.format === "webp" ? "webp" : "png";
  await writeFile(path.join(SRC, `${name}.${ext}`), best.buffer);
  // Un seul fichier par mème : l'autre déclinaison serait ambiguë.
  for (const other of ["png", "webp"]) {
    if (other === ext) continue;
    await unlink(path.join(SRC, `${name}.${other}`)).catch(() => {});
  }

  const payload = `data:image/${ext};base64,` + best.buffer.toString("base64");
  console.log(
    `  ${name}: ${best.size}x${best.size} · qualité ${best.quality} · ${ext.toUpperCase()} · ` +
      `${best.bytes} o · payload ${payload.length} / 2953`
  );
  return { name, ...best, ext };
}

const files = (await readdir(SRC)).filter((f) => f.endsWith(".svg") && !f.includes("-qr"));
console.log(`Réglage de ${files.length} mèmes (budget ${IMAGE_BUDGET} octets d'image)\n`);
const results = await Promise.all(files.map(tune));
const ok = results.filter(Boolean);
console.log(`\n${ok.length}/${files.length} tiennent dans un QR unique.`);
process.exit(ok.length === files.length ? 0 : 1);