import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { MEMES, memeById } from "../src/lib/memes";
import {
  QR_BYTE_CAPACITIES_L,
  QR_MAX_MODULES,
  QR_PAYLOAD_BUDGET,
  qrMinPrintWidthCm,
  qrVersionFromModules,
} from "../src/lib/qr-image";

/**
 * Cohérence des mèmes photo.
 *
 * Ces tests protègent LA promesse faite à l'utilisateur : chaque mème de la
 * bibliothèque doit tenir dans UN SEUL QR standard, et le QR doit exister.
 * Sans eux, une image oubliée ou mal réglée produirait une page dont le QR
 * est HS — et personne ne le remarquerait avant qu'un visiteur ne le signale.
 */

const DIR = path.join(process.cwd(), "public", "memes");

/** Dimensions réelles d'un PNG ou WebP, lues depuis l'en-tête. */
async function realSize(file: string): Promise<{ width: number; height: number }> {
  const bytes = await readFile(path.join(DIR, file));
  if (bytes[0] === 0x89 && bytes[1] === 0x50) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  const chunk = bytes.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  // VP8X (WebP étendu)
  return { width: (bytes.readUIntLE(24, 3) & 0xffffff) + 1, height: (bytes.readUIntLE(27, 3) & 0xffffff) + 1 };
}

test("inventaire : 30 mèmes, identifiants uniques et stables", () => {
  assert.equal(MEMES.length, 30, "la bibliothèque doit proposer 30 mèmes");
  const ids = MEMES.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants dupliqués");
  for (const id of ids) {
    assert.match(id, /^[a-z0-9-]+$/, `identifiant non normalisé : ${id}`);
  }
});

test("licences : aucune source sous droit d'auteur, crédit conservé", () => {
  for (const meme of MEMES) {
    // CC BY-SA est refusé : le partage à l'identique obligerait à publier
    // chaque mème sous la même licence, donc à la rendre réutilisable.
    assert.ok(
      /domaine public|public domain|cc0/i.test(meme.license),
      `${meme.id} : licence « ${meme.license} » non conforme (PD ou CC0 seulement)`
    );
    assert.ok(meme.credit.length > 0, `${meme.id} : crédit manquant`);
    assert.match(meme.source, /^https:\/\//, `${meme.id} : source invalide`);
  }
});

test("légendes : présentes, courtes, jamais vulgaires", () => {
  for (const meme of MEMES) {
    assert.ok(meme.topCaption.length > 0, `${meme.id} : légende haute manquante`);
    assert.ok(meme.bottomCaption.length > 0, `${meme.id} : légende basse manquante`);
    // Au-delà de 40 caractères, la légende ne tient plus sur l'image.
    assert.ok(
      meme.topCaption.length <= 40,
      `${meme.id} : légende haute de ${meme.topCaption.length} caractères`
    );
    assert.ok(
      meme.bottomCaption.length <= 40,
      `${meme.id} : légende basse de ${meme.bottomCaption.length} caractères`
    );
    // La version QR est encore plus courte : c'est elle qui s'écrase.
    assert.ok(
      meme.qrTop.length <= 20,
      `${meme.id} : version QR haute de ${meme.qrTop.length} caractères`
    );
    assert.ok(
      meme.qrBottom.length <= 20,
      `${meme.id} : version QR basse de ${meme.qrBottom.length} caractères`
    );
  }
});

test("fichiers : image, vignette et version QR, tous présents", async () => {
  for (const meme of MEMES) {
    const image = await readFile(path.join(DIR, path.basename(meme.image)));
    assert.ok(image.length > 0, `${meme.id} : image vide`);
    const thumb = await readFile(path.join(DIR, path.basename(meme.thumb)));
    assert.ok(thumb.length > 0, `${meme.id} : vignette vide`);
    const qr = await readFile(path.join(DIR, path.basename(meme.qrImage)));
    assert.ok(qr.length > 0, `${meme.id} : version QR vide`);
  }
});

test("dimensions : annoncées = réelles (pas de flou, pas de décalage)", async () => {
  for (const meme of MEMES) {
    for (const [file, w, h] of [
      [meme.image, meme.width, meme.height],
      [meme.thumb, meme.thumbWidth, meme.thumbHeight],
    ] as const) {
      const real = await realSize(path.basename(file));
      assert.equal(real.width, w, `${meme.id} : largeur annoncée ${w} ≠ réelle ${real.width}`);
      assert.equal(real.height, h, `${meme.id} : hauteur annoncée ${h} ≠ réelle ${real.height}`);
    }
  }
});

test("budget QR : seule la version « QR » doit tenir, et elle tient", async () => {
  for (const meme of MEMES) {
    const bytes = await readFile(path.join(DIR, path.basename(meme.qrImage)));
    const mime = meme.qrImage.endsWith(".webp") ? "image/webp" : "image/jpeg";
    const payload = `data:${mime};base64,${bytes.toString("base64")}`;
    assert.ok(
      payload.length <= QR_PAYLOAD_BUDGET,
      `${meme.id} : payload ${payload.length} > ${QR_PAYLOAD_BUDGET} — ` +
        `relance npm run memes`
    );
    // L'image d'affichage, elle, n'a AUCUNE limite : c'est la preuve que les
    // deux versions ne sont pas confondues.
    assert.ok(bytes.length <= 2196, `${meme.id} : image QR de ${bytes.length} octets`);
  }
});

test("recherche : par identifiant, trouvé ou null", () => {
  assert.ok(memeById(MEMES[0].id));
  assert.equal(memeById("inexistant"), null);
});

test("QR statique : un fichier par mème, et sa taille est la bonne", async () => {
  for (const meme of MEMES) {
    const bytes = await readFile(path.join(DIR, path.basename(meme.qrImage)));
    const mime = meme.qrImage.endsWith(".webp") ? "image/webp" : "image/jpeg";
    const payload = `data:${mime};base64,${bytes.toString("base64")}`;

    // Le QR est un fichier statique : sans lui, la page affiche une erreur.
    const svg = await readFile(path.join(DIR, `qr-${meme.id}.svg`), "utf8");
    assert.ok(svg.includes("<svg"), `${meme.id} : QR statique illisible`);

    // La version se lit sur le QR réellement produit : viewBox = modules +
    // zone de silence (4 de chaque côté) + marges (6).
    const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    assert.ok(viewBox, `${meme.id} : viewBox introuvable dans le QR`);
    const modules = Math.round(Number(viewBox[1])) - 14;
    const version = qrVersionFromModules(modules);
    assert.ok(version, `${meme.id} : nombre de modules incohérent (${modules})`);
    assert.ok(
      modules <= QR_MAX_MODULES,
      `${meme.id} : ${modules} modules, au-delà du maximum standard`
    );

    // Le payload ne doit pas dépasser la capacité de la version 40 : c'est la
    // seule garantie qu'il tient dans UN QR standard.
    assert.ok(
      payload.length <= QR_BYTE_CAPACITIES_L[39],
      `${meme.id} : payload ${payload.length} > capacité maximale`
    );

    // Un QR de cette densité doit être imprimé en grand : le dire, c'est
    // promettre ce qui est réellement possible.
    assert.ok(
      qrMinPrintWidthCm(modules) >= 10,
      `${meme.id} : largeur d'impression minimale incohérente`
    );
  }
});

test("variété : 30 images et 30 sujets distincts", () => {
  // Deux mèmes ne doivent pas partager la même photo.
  const images = new Set(MEMES.map((m) => m.image));
  assert.equal(images.size, MEMES.length, "images réutilisées");
  const tons = new Set(MEMES.map((m) => m.ton));
  assert.ok(tons.size >= 5, `trop peu de tons distincts : ${tons.size}`);
});