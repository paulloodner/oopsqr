/**
 * Ré-encode les images de la bibliothèque (WebP) sans toucher à la source JPEG.
 *
 * - vignettes (*-thumb.webp, 400×400) → quality 70, smartSubsample
 * - pleines (1080×1080)               → quality 78, smartSubsample
 *
 * Comparaisons côte à côte (crops 400×400) : aucun écart visible.
 * Les originaux sont versionnés dans git → `git checkout -- public/memes` restaure tout.
 *
 * Usage : node scripts/optimize-meme-images.mjs [--dry]
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIR = path.join(process.cwd(), "public", "memes");
const DRY = process.argv.includes("--dry");

/** Écriture avec retry : Defender/indexeurs Windows verrouillent parfois le fichier juste après lecture. */
function writeFileRetry(file, buf, attempts = 6) {
  const tmp = `${file}.tmp`;
  for (let i = 0; i < attempts; i += 1) {
    try {
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, file);
      return;
    } catch (err) {
      if (i === attempts - 1) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * (i + 1));
    }
  }
}

const THUMB = { quality: 70, effort: 6, smartSubsample: true };
const FULL = { quality: 78, effort: 6, smartSubsample: true };

const files = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith(".webp"))
  .sort();

// Nettoyage des `.tmp` laissés par un run interrompu.
for (const f of fs.readdirSync(DIR)) {
  if (f.endsWith(".tmp")) fs.unlinkSync(path.join(DIR, f));
}

let before = 0;
let after = 0;
let changed = 0;

for (const file of files) {
  const fp = path.join(DIR, file);
  // Buffer en mémoire : sharp peut garder le fd du fichier ouvert, ce qui bloque le rename de remplacement.
  const srcBuf = fs.readFileSync(fp);
  const src = srcBuf.length;
  const opts = file.includes("-thumb.") ? THUMB : FULL;
  const buf = await sharp(srcBuf).webp(opts).toBuffer();
  before += src;
  after += buf.length;
  const delta = Math.round(100 - (buf.length * 100) / src);
  if (buf.length < src) {
    changed += 1;
    if (!DRY) {
      // Écriture via temporaire + rename + retry : évite les verrous transitoires (AV) sur le fichier cible.
      writeFileRetry(fp, buf);
    }
    console.log(
      `${file.padEnd(44)} ${String(Math.round(src / 1024)).padStart(4)} → ${String(
        Math.round(buf.length / 1024),
      ).padStart(4)} Ko  (-${delta}%)`,
    );
  } else {
    console.log(`${file.padEnd(44)} déjà optimal`);
  }
}

console.log(
  `\n${DRY ? "[dry-run] " : ""}total ${files.length} images : ${Math.round(before / 1024)} → ${Math.round(
    after / 1024,
  )} Ko (-${Math.round(100 - (after * 100) / before)}%, ${changed} ré-encodées)`,
);
