import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DATA_URL_PREFIXES,
  QR_MIN_QUALITY,
  QR_MIN_SIDE,
  QR_PAYLOAD_BUDGET,
  describeQrImage,
  imageBytesBudget,
  payloadLength,
  pickQrTier,
  qrPayloadUsage,
  qrSizeLadder,
  type QrAttempt,
} from "../src/lib/qr-image";

/* ------------------------------------------------------------------ budget */

test("budget : 2953 octets de QR, moins le préfixe et l'enveloppe base64", () => {
  assert.equal(QR_PAYLOAD_BUDGET, 2953);
  // Préfixe WebP : 23 caractères. (2953-23) = 2930 -> 732 groupes de 3 octets.
  assert.equal(imageBytesBudget("webp"), 2196);
  // JPEG : même longueur de préfixe (« jpeg » et « webp » font 4 lettres).
  assert.equal(imageBytesBudget("jpeg"), 2196);
});

test("budget : un payload plus large que le QR est détecté", () => {
  const budget = imageBytesBudget("webp");
  // Juste au budget, le payload tient encore (base64 padde compris).
  assert.ok(payloadLength(budget, "webp") <= QR_PAYLOAD_BUDGET);
  // Un octet de plus et ça déborde : c'est le piège du padding.
  assert.ok(payloadLength(budget + 1, "webp") > QR_PAYLOAD_BUDGET);
});

test("budget : l'usage du QR est un pourcentage cohérent", () => {
  const attempt: QrAttempt = { side: 140, quality: 0.44, bytes: 2000 };
  const usage = qrPayloadUsage(attempt);
  assert.ok(usage > 85 && usage < 100, `usage inattendu : ${usage}%`);
});

/* ------------------------------------------------------------------ échelle */

test("dimensions : la plus grande proposée ne dépasse jamais la source", () => {
  const ladder = qrSizeLadder(1200);
  assert.equal(ladder[0], 512); // plafonnée, jamais agrandie
  assert.ok(ladder.every((side) => side <= 1200));
  // Strictement décroissant : on garde le plus de détail possible d'abord.
  for (let i = 1; i < ladder.length; i += 1) {
    assert.ok(ladder[i] < ladder[i - 1], "l'échelle doit décroître");
  }
});

test("dimensions : une petite source garde sa taille", () => {
  const ladder = qrSizeLadder(80);
  assert.equal(ladder[0], 80, "une source de 80 px doit être encodée en 80 px");
  assert.ok(ladder.every((side) => side <= 80), "jamais agrandie");
  // Les paliers suivants ne font que descendre.
  assert.deepEqual(qrSizeLadder(300).filter((s) => s > 300), []);
});

/* ------------------------------------------------------------------ choix */

test("choix : la plus grande dimension dont la qualité reste correcte", () => {
  const attempts: QrAttempt[] = [
    { side: 512, quality: 0.07, bytes: 2100 }, // dégradé à cette taille
    { side: 320, quality: 0.24, bytes: 2050 }, // encore sous le seuil
    { side: 224, quality: 0.44, bytes: 2000 }, // correct
    { side: 168, quality: 0.68, bytes: 1900 }, // correct aussi, plus petit
  ];
  const decision = pickQrTier(attempts);
  assert.equal(decision.usable, true);
  assert.equal(decision.reason, "qualite_correcte");
  assert.equal(decision.chosen?.side, 224);
});

test("choix : sans palier correct, on garde le moins mauvais", () => {
  const attempts: QrAttempt[] = [
    { side: 128, quality: 0.14, bytes: 2100 },
    { side: 88, quality: 0.07, bytes: 1990 },
  ];
  const decision = pickQrTier(attempts);
  assert.equal(decision.usable, false);
  assert.equal(decision.reason, "meilleur_disponible");
  // La plus grande taille malgré la faible qualité : le plus de détail possible.
  assert.equal(decision.chosen?.side, 128);
});

test("choix : aucun palier ne rentre -> échec net", () => {
  const decision = pickQrTier([{ side: 128, quality: 0.9, bytes: 9000 }]);
  assert.equal(decision.chosen, null);
  assert.equal(decision.usable, false);
  assert.equal(decision.reason, "aucun");
});

test("choix : les seuils correspondent à ce qui est annoncé", () => {
  // Un palier juste sous le seuil de qualité ne doit PAS être jugé correct.
  const decision = pickQrTier([{ side: QR_MIN_SIDE, quality: QR_MIN_QUALITY - 0.01, bytes: 1000 }]);
  assert.equal(decision.usable, false);
  // Juste au-dessus, il l'est.
  const ok = pickQrTier([{ side: QR_MIN_SIDE, quality: QR_MIN_QUALITY, bytes: 1000 }]);
  assert.equal(ok.usable, true);
});

/* ------------------------------------------------------------------ affichage */

test("résumé : lisible et honnête sur ce que l'utilisateur obtient", () => {
  const text = describeQrImage({ side: 144, quality: 0.44, bytes: 2048 });
  assert.match(text, /^144×144 · qualité 0\.44 · 2 Ko · 1 QR standard$/);
  const light = describeQrImage({ side: 88, quality: 0.07, bytes: 300 });
  assert.match(light, /1 Ko/); // jamais « 0 Ko » pour une image
});

test("préfixes : WebP d'abord, c'est le plus léger encodable", () => {
  assert.ok(DATA_URL_PREFIXES.webp.length > 0);
  assert.ok(DATA_URL_PREFIXES.webp.startsWith("data:image/webp;base64,"));
});