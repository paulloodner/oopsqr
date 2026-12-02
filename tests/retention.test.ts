import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BASE_RETENTION_DAYS,
  MAX_EXTENSIONS,
  MAX_RETENTION_DAYS,
  METADATA_RETENTION_DAYS,
  metadataPurgeCutoff,
  retentionAfterExtension,
  totalRetentionDays,
} from "../src/lib/retention";

const FIXED_NOW = Date.UTC(2026, 11, 1, 12, 0, 0); // 1er décembre 2026, 12:00 UTC
const DAY = 24 * 60 * 60 * 1000;

test("durées affichées : 14 jours par défaut, 30 au maximum", () => {
  assert.equal(BASE_RETENTION_DAYS, 14);
  assert.equal(MAX_RETENTION_DAYS, 30);
  // C'est le chiffre publié dans la politique de confidentialité.
  assert.equal(totalRetentionDays(), 60);
});

test("extension : une seule suffit pour atteindre le maximum", () => {
  assert.equal(retentionAfterExtension(0), 14);
  assert.equal(retentionAfterExtension(1), 30);
  // Au-delà, on plafonne : jamais plus de 30 jours.
  assert.equal(retentionAfterExtension(2), 30);
  assert.equal(retentionAfterExtension(99), 30);
});

test("extension : la limite est bien d'une seule", () => {
  assert.equal(MAX_EXTENSIONS, 1);
  // Une création déjà à 30 jours ne doit plus pouvoir être prolongée.
  assert.equal(retentionAfterExtension(MAX_EXTENSIONS), MAX_RETENTION_DAYS);
});

test("métadonnées : 30 jours après expiration, 60 au total", () => {
  assert.equal(METADATA_RETENTION_DAYS, 30);
  assert.equal(totalRetentionDays(), 30 + 30);
});

test("cutoff de purge : 30 jours avant maintenant", () => {
  const cutoff = metadataPurgeCutoff(FIXED_NOW);
  assert.equal(FIXED_NOW - cutoff.getTime(), METADATA_RETENTION_DAYS * DAY);
  assert.ok(cutoff instanceof Date, "un Date est attendu (horodatage typé)");
});