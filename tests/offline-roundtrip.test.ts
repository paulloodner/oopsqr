import { test } from "node:test";
import assert from "node:assert/strict";

import { buildImageSequence } from "../src/lib/qr-sequence";
import { decodeQrFrames } from "../src/lib/qr-frames";
import { decryptBytesWithKey, encryptWithKeyPrefix, splitKey } from "../src/lib/crypto-payload";
import { sniffImageMime } from "../src/lib/image-bytes";

/**
 * Aller-retour RÉEL du mode hors ligne, sans navigateur :
 * chiffrement AES-GCM (WebCrypto de Node) -> trames de QR -> ré-assemblage
 * dans le désordre -> extraction de la clé -> déchiffrement -> image d'origine.
 *
 * C'est exactement ce que fait l'application : seuls le canvas (compression)
 * et l'affichage manquent, eux testés dans le navigateur.
 */

/** Fausse image WebP : en-tête valide + corps peu compressible. */
function fakeWebp(length: number): Uint8Array {
  const out = new Uint8Array(length);
  out.set([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50], 0);
  let x = 12345;
  for (let i = 12; i < length; i += 1) {
    x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff;
    out[i] = (x >>> 16) & 0xff;
  }
  return out;
}

test("hors ligne : image compressée -> QR -> image d'origine, octet pour octet", async () => {
  const original = fakeWebp(120_000); // poids réaliste après compression ciblée

  const framed = await encryptWithKeyPrefix(original);
  // La clé (32 o) est en tête, le chiffré derrière : 12 o d'IV + tag inclus.
  assert.equal(framed.length, 32 + 12 + original.length + 16);

  const sequence = buildImageSequence(framed, "img");
  assert.ok(sequence.count > 50, `séquence trop courte : ${sequence.count}`);

  // Scan dans le désordre, comme un téléphone.
  const shuffled = [...sequence.frames].reverse();
  const assembled = decodeQrFrames(shuffled.map((frame, index) => ({ index, text: frame.text })));
  assert.equal(assembled.ok, true);

  const parts = splitKey(assembled.bytes!);
  assert.ok(parts);
  const plain = await decryptBytesWithKey(parts.payload, parts.key);
  assert.deepEqual(plain, original);
  assert.equal(sniffImageMime(plain), "image/webp");
});

test("hors ligne : une trame manquante empêche le déchiffrement", async () => {
  const framed = await encryptWithKeyPrefix(fakeWebp(60_000));
  const sequence = buildImageSequence(framed, "img");
  const incomplete = sequence.frames.filter((_, index) => index !== 3);
  const assembled = decodeQrFrames(
    incomplete.map((frame, index) => ({ index, text: frame.text }))
  );
  assert.equal(assembled.ok, false);
  assert.deepEqual(assembled.missing, [3]);
});

test("hors ligne : une clé étrangère ne déchiffre pas", async () => {
  const framed = await encryptWithKeyPrefix(fakeWebp(20_000));
  const other = await encryptWithKeyPrefix(fakeWebp(20_000));
  const parts = splitKey(framed);
  const wrong = splitKey(other);
  assert.ok(parts && wrong);
  await assert.rejects(() => decryptBytesWithKey(parts.payload, wrong.key));
});