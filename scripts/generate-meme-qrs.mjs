/**
 * Produit le QR de chaque mème sous forme de FICHIER SVG statique.
 *
 * Pourquoi : la page d'un mème embarquait le SVG du QR en ligne. Un QR qui
 * porte une image de 2 Ko est un QR version 40 — 177 modules de côté — dont le
 * rendu « carré » produit ~16 000 sous-chemins, soit 240 Ko de HTML par page.
 * Trois conséquences : une page cinq fois plus lourde que les autres, un
 * chemin critique de rendu allongé, et surtout un QR affiché à 1,36 px par
 * module, donc IMPOSSIBLE à scanner à l'écran.
 *
 * Le fichier statique règle les trois : quelques kilo-octets servis et
 * mis en cache, et surtout un QR téléchargeable en pleine résolution.
 *
 * Usage : node --import tsx scripts/generate-meme-qrs.mjs
 */
import { readFile, writeFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";

import { buildQrSvg } from "../src/lib/qr-render.ts";
import { MEMES } from "../src/lib/memes.ts";

/** Charge utile maximale d'un QR unique (v40, correction L, mode octet). */
const QR_BUDGET = 2953;
const OUT = path.join(process.cwd(), "public", "memes");

/** Nombre minimal de pixels par module pour un scan fiable. */
const MIN_PX_PER_MODULE = 3;

const results = [];
for (const meme of MEMES) {
  // La version « QR » n'est pas la version d'affichage : c'est celle qui
  // tient dans le budget. Elle est produite par build-photo-memes.mjs.
  const qrImage = meme.qrImage ?? meme.image;
  const file = path.join(process.cwd(), "public", qrImage.replace(/^\//, ""));
  const bytes = await readFile(file);
  const mime = qrImage.endsWith(".webp") ? "image/webp" : "image/jpeg";
  const payload = `data:${mime};base64,${bytes.toString("base64")}`;

  if (payload.length > QR_BUDGET) {
    console.log(`  ${meme.id}: payload ${payload.length} > ${QR_BUDGET} — ignoré`);
    results.push({ id: meme.id, ok: false });
    continue;
  }

  const qr = buildQrSvg({
    data: payload,
    fg: "#17151F",
    bg: "#F7F5F0",
    dotStyle: "square",
    cornerStyle: "square",
    // Les légendes courtes, pas les phrases d'exposition : le QR est déjà
    // saturé par l'image, ses bandeaux doivent rester lisibles.
    labelTop: (meme.qrTop ?? meme.topCaption).slice(0, 40).toUpperCase(),
    labelBottom: (meme.qrBottom ?? meme.bottomCaption).slice(0, 40).toUpperCase(),
    labelScale: 0.85,
    preferredLevel: "L",
  });

  if (!qr) {
    console.log(`  ${meme.id}: QR impossible`);
    results.push({ id: meme.id, ok: false });
    continue;
  }

  const target = path.join(OUT, `qr-${meme.id}.svg`);
  await writeFile(target, qr.svg, "utf8");

  // Taille réelle affichable : au-delà, le scan devient fiable.
  const modules = qr.layout.qrSize + qr.layout.quiet * 2;
  const minWidthCm = Math.ceil((modules * MIN_PX_PER_MODULE) / 96 * 2.54 * 10) / 10;

  console.log(
    `  ${meme.id}: ${modules} modules · ${(qr.svg.length / 1024).toFixed(1)} Ko · ` +
      `largeur mini ${minWidthCm} cm`
  );
  results.push({ id: meme.id, ok: true, modules, svgBytes: qr.svg.length, minWidthCm });
}

// Nettoyage des QR obsolètes (un mème renommé ne doit pas laisser de fichier).
const existing = await readdir(OUT);
for (const file of existing) {
  if (!file.startsWith("qr-") || !file.endsWith(".svg")) continue;
  if (!MEMES.some((m) => `qr-${m.id}.svg` === file)) {
    await unlink(path.join(OUT, file));
    console.log(`  obsolète supprimé : ${file}`);
  }
}

const ok = results.filter((r) => r.ok).length;
console.log(`\n${ok}/${results.length} QR de mème générés.`);
process.exit(ok === results.length ? 0 : 1);
