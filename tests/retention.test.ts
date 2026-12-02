import { test } from "node:test";
import assert from "node:assert/strict";

import {
  METADATA_RETENTION_DAYS,
  metadataPurgeCutoff,
  totalRetentionDays,
} from "../src/lib/retention";

const FIXED_NOW = Date.UTC(2026, 11, 1, 12, 0, 0); // 1er décembre 2026, 12:00 UTC
const DAY = 24 * 60 * 60 * 1000;

test("durées : 14 jours de contenu + 30 jours de métadonnées", () => {
  assert.equal(METADATA_RETENTION_DAYS, 30);
  // C'est le chiffre publié dans la politique de confidentialité : si l'un
  // change, l'autre doit suivre (la constante est utilisée par les deux).
  assert.equal(totalRetentionDays(), 44);
});

test("cutoff de purge : exactement 30 jours avant maintenant", () => {
  const cutoff = metadataPurgeCutoff(FIXED_NOW);
  assert.ok(cutoff instanceof Date, "un Date est attendu (horodatage typé)");
  assert.equal(FIXED_NOW - cutoff.getTime(), METADATA_RETENTION_DAYS * DAY);
});

test("cutoff de purge : horodatage cohérent avec la date annoncée", () => {
  // 1er décembre - 30 jours = 1er novembre 2026.
  assert.equal(metadataPurgeCutoff(FIXED_NOW).toISOString().slice(0, 10), "2026-11-01");
});

test("cutoff de purge : bornes de mois sans dérive", () => {
  // 30 jours, pas un mois calendaire : le 31 mars - 30 jours = 1er mars.
  const march = metadataPurgeCutoff(Date.UTC(2026, 2, 31)).toISOString().slice(0, 10);
  assert.equal(march, "2026-03-01");
});