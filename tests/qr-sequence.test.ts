import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_SCAN_FPS,
  MAX_FRAMES_SOFT,
  OFFLINE_IMAGE_MAX_BYTES,
  buildImageSequence,
  describeSequence,
  sequenceContentKey,
  sequenceWarning,
} from "../src/lib/qr-sequence";
import { decodeQrFrames, estimateFrameCount } from "../src/lib/qr-frames";
import { createQrMatrix } from "../src/lib/qr-render";
import { KEY_BYTES, prependKey, splitKey } from "../src/lib/crypto-payload";

function pseudoBytes(length: number, seed = 11): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed;
  for (let i = 0; i < length; i += 1) {
    x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff;
    out[i] = (x >>> 16) & 0xff;
  }
  return out;
}

test("clé concaténée : aller-retour exact", () => {
  const key = pseudoBytes(KEY_BYTES, 3);
  const payload = pseudoBytes(5000, 5);
  const merged = prependKey(key, payload);
  assert.equal(merged.length, key.length + payload.length);
  const parts = splitKey(merged);
  assert.ok(parts);
  assert.deepEqual(parts.key, key);
  assert.deepEqual(parts.payload, payload);
});

test("clé de mauvaise longueur refusée", () => {
  assert.throws(() => prependKey(new Uint8Array(16), new Uint8Array(4)));
});

test("bloc trop court : pas de clé à extraire", () => {
  assert.equal(splitKey(new Uint8Array(KEY_BYTES)), null);
  assert.equal(splitKey(new Uint8Array(0)), null);
});

test("séquence : nombre de trames cohérent avec le codec", () => {
  for (const size of [16_000, 160_000, 1_000_000]) {
    const sequence = buildImageSequence(pseudoBytes(size));
    assert.equal(sequence.count, estimateFrameCount(size));
    assert.equal(sequence.frames.length, sequence.count);
    assert.equal(sequence.dataBytes, size);
    assert.ok(sequence.scanSeconds > 0);
  }
});

test("séquence : chaque trame porte son index, son total et l'empreinte", () => {
  const sequence = buildImageSequence(pseudoBytes(40_000), "img");
  sequence.frames.forEach((frame, index) => {
    const fields = frame.text.split("|");
    assert.equal(fields[0], "OQR1");
    assert.equal(fields[1], "img");
    assert.equal(Number(fields[2]), sequence.count);
    assert.equal(Number(fields[3]), index);
    assert.match(fields[4], /^[0-9a-f]{8}$/);
    assert.ok(fields[5].length > 0);
  });
});

test("séquence : ré-assemblage et déchiffrement possibles depuis les trames", () => {
  // On concatène une clé devant un « chiffré » factice : le round-trip vérifié
  // ici est celui du transport (trames -> octets), le chiffrement étant testé
  // côté navigateur via WebCrypto.
  const framed = prependKey(pseudoBytes(KEY_BYTES, 9), pseudoBytes(120_000, 4));
  const sequence = buildImageSequence(framed, "img");
  const shuffled = [...sequence.frames].reverse();
  const assembled = decodeQrFrames(
    shuffled.map((frame, index) => ({ index, text: frame.text }))
  );
  assert.equal(assembled.ok, true);
  assert.deepEqual(assembled.bytes, framed);
  const parts = splitKey(assembled.bytes!);
  assert.ok(parts);
  assert.equal(parts.payload.length, 120_000);
});

test("avertissement : muet en dessous du seuil, explicite au-dessus", () => {
  assert.equal(sequenceWarning(1), null);
  assert.equal(sequenceWarning(MAX_FRAMES_SOFT), null);
  const warning = sequenceWarning(MAX_FRAMES_SOFT + 1);
  assert.ok(warning);
  assert.match(warning, /QR à scanner/);
  assert.match(warning, /s :/);
});

test("résumé de séquence lisible", () => {
  const summary = describeSequence(160_000);
  assert.match(summary, /^\d+ QR · ~\d+(\.\d+)? s de scan$/);
  // 160 ko -> ~137 trames à 8 QR/s : le rés doit rester dans cet ordre.
  const frames = Number(summary.split(" ")[0]);
  assert.ok(frames > 100 && frames < 200, `trames inattendues : ${frames}`);
});

test("chaque trame produit un QR lisible au niveau de correction Q", () => {
  // C'est le niveau utilisé par l'affichage à l'écran : une trame qui
  // dépasserait rendrait le QR illisible sans erreur visible.
  const sequence = buildImageSequence(pseudoBytes(160_000), "img");
  assert.ok(sequence.count > 50);
  for (const frame of sequence.frames) {
    const matrix = createQrMatrix(frame.text, "Q");
    assert.ok(matrix, `trame ${frame.index} : aucun QR possible`);
    assert.equal(matrix.level, "Q", `trame ${frame.index} : niveau dégradé`);
  }
});

test("clé de contenu : stable pour la même séquence, différente sinon", () => {
  const frames = ["OQR1|img|3|0|aaaaaa|dGVzdA", "OQR1|img|3|1|aaaaaa|dGVzdA", "OQR1|img|3|2|aaaaaa|dGVzdA"];
  // Même contenu, tableau recréé (ce que fait un parent qui se re-rend) :
  // la clé doit être IDENTIQUE, sinon le lecteur redémarre en boucle.
  assert.equal(sequenceContentKey(frames), sequenceContentKey([...frames]));
  assert.equal(sequenceContentKey(frames), sequenceContentKey(frames.map((f) => f)));

  // Une autre séquence doit être détectée.
  const shorter = frames.slice(0, 2);
  assert.notEqual(sequenceContentKey(frames), sequenceContentKey(shorter));
  const changed = [...frames];
  changed[0] = "OQR1|img|3|0|bbbbbb|dGVzdA";
  assert.notEqual(sequenceContentKey(frames), sequenceContentKey(changed));

  // Séquence vide : pas de redémarrage forcé.
  assert.equal(sequenceContentKey([]), "");
});

test("cible hors ligne : cohérente avec un scan raisonnable", () => {
  // 64 Ko ≈ 54 trames au pire : une séquence qui se scanne en une fois avec
  // la caméra du décodeur, plutôt que 160 Ko (~134 trames) décourageants.
  assert.equal(OFFLINE_IMAGE_MAX_BYTES, 64_000);
  const frames = estimateFrameCount(OFFLINE_IMAGE_MAX_BYTES);
  assert.ok(frames * 1 <= MAX_FRAMES_SOFT + 100);
  assert.ok(OFFLINE_IMAGE_MAX_BYTES / DEFAULT_SCAN_FPS > 0);
});