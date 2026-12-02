/**
 * Génère les SVG des mèmes puis le registre TypeScript.
 *
 * Usage :
 *   node scripts/generate-memes.mjs          écrit les SVG
 *   node scripts/generate-memes.mjs --registry  écrit src/lib/memes.ts
 *
 * L'étape de réglage (`scripts/tune-memes.mjs`) doit tourner ENTRE les deux :
 * elle produit les .webp finaux dont les dimensions réelles sont nécessaires au
 * registre (les déclarer évite le suréchantillonnage flou et le CLS).
 */
import { writeFile, readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES, ARCHETYPES, renderMemeSvg } from "./meme-defs.mjs";
import { MEME_DEFS, validateDefs } from "./meme-list.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "memes");
const REGISTRY = path.join(ROOT, "src", "lib", "memes.ts");

/* ------------------------------------------------------------------ 1. SVG */

async function writeSvgs() {
  const errors = validateDefs();
  if (errors.length > 0) {
    console.error("Définitions invalides :\n  " + errors.join("\n  "));
    process.exit(1);
  }
  await mkdir(OUT_DIR, { recursive: true });

  const knownArches = Object.keys(ARCHETYPES);
  const knownPalettes = Object.keys(PALETTES);

  for (const def of MEME_DEFS) {
    if (!knownArches.includes(def.arch)) {
      console.error(`archétype inconnu pour ${def.id} : ${def.arch}`);
      process.exit(1);
    }
    if (!knownPalettes.includes(def.palette)) {
      console.error(`palette inconnue pour ${def.id} : ${def.palette}`);
      process.exit(1);
    }
    const svg = renderMemeSvg(def.arch, def.palette);
    await writeFile(path.join(OUT_DIR, `meme-${def.id}.svg`), svg, "utf8");
  }
  console.log(`${MEME_DEFS.length} SVG écrits dans public/memes/`);
  console.log("→ maintenant : node scripts/tune-memes.mjs");
}

/* ------------------------------------------------------------ 2. registre */

/** Dimensions réelles d'un WebP/PNG, lues depuis l'en-tête du fichier. */
async function imageSize(file) {
  const buf = await readFile(path.join(OUT_DIR, file));
  if (file.endsWith(".webp")) {
    // WebP : "RIFF" <4 octets taille> "WEBP" puis le chunk "VP8 " ou "VP8L"/"VP8X".
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8 ") {
      // VP8 bitstream : les 14 bits de largeur suivent l'en-tête de 3 octets.
      const w = buf.readUInt16LE(26) & 0x3fff;
      const h = buf.readUInt16LE(28) & 0x3fff;
      return { width: w, height: h };
    }
    if (chunk === "VP8L") {
      // VP8L : 14 bits de largeur puis 14 de hauteur, en little-endian.
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X") {
      return {
        width: (buf.readUIntLE(24, 3) & 0xffffff) + 1,
        height: (buf.readUIntLE(27, 3) & 0xffffff) + 1,
      };
    }
  }
  if (file.endsWith(".png")) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  throw new Error(`format non lu : ${file}`);
}

async function writeRegistry() {
  const entries = [];
  const missing = [];

  for (const def of MEME_DEFS) {
    // Le réglage garde UN seul format par mème : on regarde lequel existe.
    let file = null;
    for (const ext of ["webp", "png"]) {
      try {
        await readFile(path.join(OUT_DIR, `meme-${def.id}.${ext}`));
        file = `meme-${def.id}.${ext}`;
        break;
      } catch {
        /* absent : on tente l'autre */
      }
    }
    if (!file) {
      missing.push(def.id);
      continue;
    }
    const { width, height } = await imageSize(file);
    entries.push({
      id: def.id,
      title: def.title,
      description: def.description,
      image: `/memes/${file}`,
      width,
      height,
      topCaption: def.top,
      bottomCaption: def.bottom,
      ton: def.ton,
    });
  }

  if (missing.length > 0) {
    console.error(`Images manquantes pour : ${missing.join(", ")}`);
    console.error("Lance d'abord : node scripts/tune-memes.mjs");
    process.exit(1);
  }

  const body = entries
    .map(
      (e) => `  {
    id: "${e.id}",
    title: ${JSON.stringify(e.title)},
    description: ${JSON.stringify(e.description)},
    image: "${e.image}",
    width: ${e.width},
    height: ${e.height},
    topCaption: ${JSON.stringify(e.topCaption)},
    bottomCaption: ${JSON.stringify(e.bottomCaption)},
    ton: ${JSON.stringify(e.ton)},
  }`
    )
    .join(",\n");

  const ts = `/**
 * Registre des mèmes illustrés — GÉNÉRÉ, ne pas éditer à la main.
 *
 * Source : scripts/meme-list.mjs (légendes) + scripts/meme-defs.mjs (dessin).
 * Régénérer : node scripts/generate-memes.mjs && node scripts/tune-memes.mjs && node scripts/generate-memes.mjs --registry
 *
 * Pourquoi un registre statique et pas des lignes en base : les images vivent
 * déjà dans \`public/memes/\` (fichiers versionnés, servis directement), et un
 * mème n'est pas un contenu utilisateur. Le garder en code évite une colonne
 * supplémentaire et une migration pour des champs qui ne changent jamais.
 *
 * Chaque image est réglée par \`scripts/tune-memes.mjs\` pour tenir dans UN SEUL
 * QR (budget de 2 196 octets d'image, miroir de \`qr-image.ts\`).
 */

export interface Meme {
  /** Identifiant stable, utilisé dans l'URL. */
  id: string;
  title: string;
  description: string;
  /** Chemin sous /public. */
  image: string;
  /**
   * Dimensions réelles du fichier, produites par \`scripts/tune-memes.mjs\`.
   * Les déclarer évite deux défauts : le décalage de mise en page (CLS) et le
   * suréchantillonnage, qui rendrait une image de 128 px floue à l'affichage.
   */
  width: number;
  height: number;
  /** Légendes proposées, courtes pour rester lisibles. */
  topCaption: string;
  bottomCaption: string;
  ton: string;
}

export const MEMES: Meme[] = [
${body},
];

export function memeById(id: string): Meme | null {
  return MEMES.find((meme) => meme.id === id) ?? null;
}

/** Charge utile du QR pour un mème : l'image encodée en data: URL. */
export function memeQrData(meme: Meme): string {
  // Le navigateur lira ce data: URL et affichera l'image, hors ligne.
  return \`\${meme.image}\`;
}

/**
 * Texte du QR en mode hors ligne : l'image est transportée telle quelle, pas
 * en lien. C'est le format que \`compressForSingleQr\` produit déjà côté
 * éditeur pour une image importée.
 */
export const MEME_QR_PREFIX = "data:image/";
`;

  await writeFile(REGISTRY, ts, "utf8");
  console.log(`Registre écrit : ${entries.length} mèmes → src/lib/memes.ts`);
  const sizes = entries.map((e) => `${e.width}×${e.height}`);
  console.log("Dimensions :", [...new Set(sizes)].join(", "));
}

const flag = process.argv[2];
if (flag === "--registry") {
  await writeRegistry();
} else {
  await writeSvgs();
}