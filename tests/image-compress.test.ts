import { test } from "node:test";
import assert from "node:assert/strict";

import {
  QUALITY_STEPS,
  SIZE_STEPS,
  compressToTarget,
  describeCompression,
  formatKb,
  planCompression,
} from "../src/lib/image-compress";

test("plan de compression : d'abord la qualité, puis les dimensions", () => {
  const plan = planCompression({ maxBytes: 1000, sourceWidth: 4000, sourceHeight: 3000 });
  assert.ok(plan.attempts.length > 0);
  // Premier essai : taille de départ, meilleure qualité.
  assert.deepEqual(plan.attempts[0], { maxSidePx: 1200, quality: 0.86 });
  // On descend ensuite vers 800, 640... et jamais au-dessus de la source.
  const sizes = Array.from(new Set(plan.attempts.map((a) => a.maxSidePx))).sort((a, b) => b - a);
  assert.equal(sizes[0], 1200);
  for (const s of sizes) assert.ok(s <= 3000);
});

test("plan ne dépasse jamais la taille de la source", () => {
  const plan = planCompression({ maxBytes: 500, sourceWidth: 900, sourceHeight: 700 });
  for (const a of plan.attempts) assert.ok(a.maxSidePx <= 900);
  assert.ok(plan.attempts.some((a) => a.maxSidePx === 110));
});

test("source minuscule : on n'agrandit jamais au-delà d'elle", () => {
  const plan = planCompression({ maxBytes: 500, sourceWidth: 80, sourceHeight: 60 });
  // On ne dépasse pas la source : 80, pas 110.
  assert.ok(plan.attempts.every((a) => a.maxSidePx === 80));
  assert.equal(plan.attempts.length, QUALITY_STEPS.length);
});

test("compressToTarget s'arrête au premier palier conforme", async () => {
  const weight = (a: { maxSidePx: number; quality: number }) => Math.round(a.maxSidePx * a.quality * 1000);
  // Cible 400 ko : 1200×0,86 (1032 ko), 0,72 (864) puis 0,6 (720) échouent ;
  // 1200×0,48 (576) échoue ; 1200×0,36 (432) échoue ; 1200×0,26 (312) passe.
  const found = await compressToTarget({ maxBytes: 400_000, sourceWidth: 2000, sourceHeight: 2000 }, async (a) => weight(a));
  assert.ok(found);
  assert.ok(found.bytes <= 400_000);
  assert.equal(found.attempt.maxSidePx, 1200);
  assert.equal(found.attempt.quality, 0.26);
  assert.equal(found.bytes, 312_000);
});

test("compressToTarget renvoie null si impossible", async () => {
  const found = await compressToTarget({ maxBytes: 1, sourceWidth: 2000, sourceHeight: 2000 }, async () => 99_999);
  assert.equal(found, null);
});

test("compressToTarget respecte la limite d'essais", async () => {
  let calls = 0;
  const found = await compressToTarget({ maxBytes: 1, sourceWidth: 3000, sourceHeight: 3000, maxAttempts: 4 }, async () => {
    calls += 1;
    return 99_999;
  });
  assert.equal(calls, 4);
  assert.equal(found, null);
});

test("résumé de compression lisible", () => {
  assert.equal(formatKb(512), "512 o");
  assert.equal(formatKb(2048), "2 ko");
  assert.equal(formatKb(1024 * 1024), "1.0 Mo");
  // 1228800 / 184320 = 6,67 -> arrondi à une décimale.
  assert.equal(describeCompression(1200 * 1024, 180 * 1024), "1.2 Mo → 180 ko (÷6.7)");
  assert.equal(describeCompression(1000, 1000), "1000 o → 1000 o (pas de gain)");
});

test("paliers ordonnés et cohérents", () => {
  assert.deepEqual(QUALITY_STEPS, [0.86, 0.72, 0.6, 0.48, 0.36, 0.26, 0.18, 0.12]);
  assert.deepEqual(SIZE_STEPS, [1200, 800, 640, 480, 320, 220, 160, 110]);
});