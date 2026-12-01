import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_FRAME_DATA_BYTES,
  MAX_SINGLE_QR_BYTES,
  decodeQrFrames,
  encodeQrFrames,
  estimateFrameCount,
  estimateScanSeconds,
  payloadDigest,
} from "../src/lib/qr-frames";

function pseudoBytes(length: number, seed = 7): Uint8Array {
  // Données peu compressibles : le pire cas pour un QR.
  const out = new Uint8Array(length);
  let x = seed;
  for (let i = 0; i < length; i += 1) {
    x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff;
    out[i] = (x >>> 16) & 0xff;
  }
  return out;
}

test("limite du QR unique rappelée et cohérente", () => {
  assert.equal(MAX_SINGLE_QR_BYTES, 2953);
  assert.ok(DEFAULT_FRAME_DATA_BYTES < MAX_SINGLE_QR_BYTES);
});

test("aller-retour complet sur 1 Ko", () => {
  const data = pseudoBytes(1024);
  const frames = encodeQrFrames(data);
  assert.equal(frames.length, 1);
  const res = decodeQrFrames(frames.map((f) => ({ index: f.index, text: f.text })));
  assert.ok(res.ok, res.error);
  assert.deepEqual(res.bytes, data);
});

test("aller-retour complet sur 50 Ko (beaucoup de trames)", () => {
  const data = pseudoBytes(50 * 1024);
  const frames = encodeQrFrames(data);
  // 51200 octets -> 68268 caractères base64 -> 43 trames de 1600 caractères.
  assert.equal(frames.length, 43);
  const res = decodeQrFrames(frames.map((f) => ({ index: f.index, text: f.text })));
  assert.ok(res.ok, res.error);
  assert.ok(res.bytes);
  assert.equal(res.bytes.length, data.length);
  assert.deepEqual(res.bytes, data);
});

test("aller-retour complet sur 1 Mo et 5 Mo", () => {
  for (const size of [1024 * 1024, 5 * 1024 * 1024]) {
    const data = pseudoBytes(size);
    const frames = encodeQrFrames(data, { type: "img" });
    const res = decodeQrFrames(frames.map((f) => ({ index: f.index, text: f.text })));
    assert.ok(res.ok, res.error);
    assert.ok(res.bytes);
    assert.equal(res.bytes.length, size);
    assert.equal(payloadDigest(res.bytes), payloadDigest(data));
  }
});

test("les trames se ré-assemblent dans le désordre", () => {
  const data = pseudoBytes(3000);
  const frames = encodeQrFrames(data).map((f) => ({ index: f.index, text: f.text }));
  const shuffled = [...frames].reverse();
  const res = decodeQrFrames(shuffled);
  assert.ok(res.ok, res.error);
  assert.deepEqual(res.bytes, data);
});

test("une trame manquante est signalée avec son index", () => {
  const data = pseudoBytes(4000);
  const frames = encodeQrFrames(data).map((f) => ({ index: f.index, text: f.text }));
  const without = frames.filter((f) => f.index !== 1);
  const res = decodeQrFrames(without);
  assert.equal(res.ok, false);
  assert.deepEqual(res.missing, [1]);
});

test("une trame corrompue fait échouer l'empreinte", () => {
  const data = pseudoBytes(2000);
  const frames = encodeQrFrames(data).map((f) => ({ index: f.index, text: f.text }));
  const corrupted = frames.map((f, i) => (i === 0 ? { ...f, text: f.text.slice(0, -4) + "AAAA" } : f));
  const res = decodeQrFrames(corrupted);
  assert.equal(res.ok, false);
});

test("deux séquences différentes ne sont pas mélangées", () => {
  const a = encodeQrFrames(pseudoBytes(100, 1)).map((f) => ({ index: f.index, text: f.text }));
  const b = encodeQrFrames(pseudoBytes(100, 2)).map((f) => ({ index: f.index, text: f.text }));
  const res = decodeQrFrames([a[0], b[0]]);
  assert.equal(res.ok, false);
});

test("chaque trame reste dans la capacité d'un QR texte", () => {
  const data = pseudoBytes(1024 * 1024);
  const frames = encodeQrFrames(data, { chunkBytes: DEFAULT_FRAME_DATA_BYTES });
  // marge de sécurité : base64 +33 % d'entête, et on veut rester sous 2953
  for (const f of frames) {
    assert.ok(f.text.length < MAX_SINGLE_QR_BYTES, `trame ${f.index} trop longue`);
  }
});

test("estimation du temps de scan cohérente avec le nombre de trames", () => {
  // 4800 octets -> 6400 caractères base64 -> 4 trames de 1600 caractères.
  assert.equal(estimateFrameCount(DEFAULT_FRAME_DATA_BYTES * 3), 4);
  // 1 Mo -> 1398101 caractères base64 -> 874 trames -> 87,4 s à 10 fps :
  // le vrai chiffre, et la raison pour laquelle la compression est obligatoire.
  assert.equal(estimateScanSeconds(1024 * 1024, 10, DEFAULT_FRAME_DATA_BYTES), 87.4);
  // Une image compressée à 180 ko -> 154 trames -> 15,4 s à 10 fps.
  assert.equal(estimateScanSeconds(180 * 1024, 10, DEFAULT_FRAME_DATA_BYTES), 15.4);
});