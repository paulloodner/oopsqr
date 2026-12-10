import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { matchesSearch, normalizeSearchText } from "../src/lib/search";

describe("normalizeSearchText", () => {
  it("supprime accents, casse et ponctuation", () => {
    assert.equal(normalizeSearchText("Mèmes & Wi-Fi !"), "memeswifi");
    assert.equal(normalizeSearchText(" RÉSEAU "), "reseau");
  });
});

describe("matchesSearch", () => {
  it("« wifi » trouve « Wi-Fi » (audit live)", () => {
    assert.equal(matchesSearch("wifi", "Le Wi-Fi est gratuit"), true);
    assert.equal(matchesSearch("Wi-Fi", "Blagues Wi-Fi"), true);
  });

  it("les accents ne comptent pas, dans un sens comme dans l'autre", () => {
    assert.equal(matchesSearch("reseau", "Le réseau local"), true);
    assert.equal(matchesSearch("réseau", "Le reseau local"), true);
    assert.equal(matchesSearch("MÈMES", "Mèmes & emojis"), true);
  });

  it("la catégorie fait partie des champs cherchés", () => {
    assert.equal(matchesSearch("mèmes", "Un titre", "Une description", "Un texte", "Mèmes & emojis"), true);
  });

  it("plusieurs mots : tous doivent être présents, l'ordre n'importe pas", () => {
    assert.equal(matchesSearch("gratuit wifi", "Le Wi-Fi est gratuit"), true);
    assert.equal(matchesSearch("wifi poste", "Le Wi-Fi est gratuit"), false);
  });

  it("requête vide : tout correspond", () => {
    assert.equal(matchesSearch("", "N'importe quoi"), true);
    assert.equal(matchesSearch("   ", "N'importe quoi"), true);
  });

  it("aucune correspondance si absent", () => {
    assert.equal(matchesSearch("zzzz", "Le Wi-Fi est gratuit"), false);
  });
});
