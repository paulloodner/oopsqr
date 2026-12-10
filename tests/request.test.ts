import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clientIp,
  hasSameOrigin,
  hasValidImageMagic,
} from "../src/lib/request";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

test("hasValidImageMagic : vérifie la signature réelle du fichier", () => {
  assert.equal(hasValidImageMagic(PNG, "image/png"), true);
  assert.equal(hasValidImageMagic(Buffer.from("not an image"), "image/png"), false);
  assert.equal(hasValidImageMagic(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]), "image/jpeg"), true);
  assert.equal(hasValidImageMagic(Buffer.from("RIFF1234WEBP00"), "image/webp"), true);
  assert.equal(hasValidImageMagic(Buffer.from("RIFF1234WAVE00"), "image/webp"), false);
  assert.equal(hasValidImageMagic(PNG, "image/jpeg"), false);
});

test("clientIp : dernier saut de x-forwarded-for, sinon x-real-ip", () => {
  // Le dernier saut est celui ajouté par le proxy de confiance : la première
  // valeur (celle du client) ne doit jamais servir de clé de rate-limit.
  const req = new Request("https://x.test", {
    headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" },
  });
  assert.equal(clientIp(req), "10.0.0.1");
  const req2 = new Request("https://x.test", { headers: { "x-real-ip": "198.51.100.9" } });
  assert.equal(clientIp(req2), "198.51.100.9");
});

test("clientIp : un X-Forwarded-For fabriqué par le client ne change pas la clé", () => {
  // Régression : avec la première valeur comme clé, un attaquant faisant varier
  // son XFF remettait tous les quotas à zéro (prouvé en production).
  const spoofed = new Request("https://x.test", {
    headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9" },
  });
  const clean = new Request("https://x.test", {
    headers: { "x-forwarded-for": "9.9.9.9, 203.0.113.9" },
  });
  assert.equal(clientIp(spoofed), clientIp(clean));
  assert.equal(clientIp(spoofed), "203.0.113.9");
});

test("clientIp : cf-connecting-ip prime sur x-forwarded-for", () => {
  const req = new Request("https://x.test", {
    headers: {
      "cf-connecting-ip": "198.51.100.42",
      "x-forwarded-for": "1.2.3.4, 203.0.113.9",
    },
  });
  assert.equal(clientIp(req), "198.51.100.42");
});

test("hasSameOrigin : accepte les clients sans Origin, refuse une origine tierce", () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://oopsqr.onrender.com";
  assert.equal(hasSameOrigin(new Request("https://oopsqr.onrender.com/api/x", { method: "POST" })), true);
  assert.equal(
    hasSameOrigin(
      new Request("https://oopsqr.onrender.com/api/x", {
        method: "POST",
        headers: { origin: "https://oopsqr.onrender.com" },
      })
    ),
    true
  );
  assert.equal(
    hasSameOrigin(
      new Request("https://oopsqr.onrender.com/api/x", {
        method: "POST",
        headers: { origin: "https://evil.example.com" },
      })
    ),
    false
  );
});
