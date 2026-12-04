/**
 * Compression des images de marque (logo, icônes).
 *
 * Le logo sert d'image de partage (og:image) sur TOUTES les pages : à
 * 778 Ko, il était téléchargé en entier à chaque partage sur les réseaux
 * sociaux, et occupait la plus grosse part du poids du dossier `public/`.
 *
 * Le script :
 *   1. ré-écrit le PNG en palette 8 bits quand l'image s'y prête (le logo
 *      n'a que quelques aplats) — division par ~10 du poids ;
 *   2. garde EXACTEMENT les dimensions d'origine (800×800 pour le logo,
 *      512×512 pour l'icône) : les balises og:image déclarent ces tailles,
 *      les réseaux sociaux s'en servent pour le format de l'aperçu ;
 *   3. n'écrit le fichier que s'il est réellement plus léger.
 *
 * Usage : node scripts/optimize-brand-images.mjs
 */
import { readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BRAND_DIR = path.join(process.cwd(), "public", "brand");
const ICONS = path.join(process.cwd(), "public", "icon.png");
const APPLE_ICON = path.join(process.cwd(), "public", "apple-icon.png");

/** Palette 8 bits : idéal pour les logos à aplats, invisible à l'œil. */
async function compressPng(input, output) {
  const before = (await stat(output)).size;
  const image = sharp(input, { failOn: "none" });
  const meta = await image.metadata();
  const buffer = await image
    .resize(meta.width, meta.height, { fit: "fill" })
    .png({ compressionLevel: 9, effort: 10, palette: true, quality: 90 })
    .toBuffer();
  if (buffer.length < before) {
    await writeFile(output, buffer);
    console.log(
      `${path.relative(process.cwd(), output)} : ${before} o -> ${buffer.length} o ` +
        `(${Math.round((1 - buffer.length / before) * 100)} % gagnés, ${meta.width}×${meta.height})`
    );
  } else {
    console.log(`${path.relative(process.cwd(), output)} : déjà optimal (${before} o)`);
  }
}

const targets = [
  [path.join(BRAND_DIR, "logo.png"), path.join(BRAND_DIR, "logo.png")],
  [path.join(BRAND_DIR, "icon-512.png"), path.join(BRAND_DIR, "icon-512.png")],
  [ICONS, ICONS],
  [APPLE_ICON, APPLE_ICON],
];

for (const [input, output] of targets) {
  try {
    await readFile(input);
    await compressPng(input, output);
  } catch (error) {
    console.warn(`${path.relative(process.cwd(), input)} : ignoré (${error.message})`);
  }
}
