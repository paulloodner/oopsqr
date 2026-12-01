import { test } from "node:test";
import assert from "node:assert/strict";

import { sniffImageMime } from "../src/lib/image-bytes";

function header(...bytes: number[]): Uint8Array {
  const out = new Uint8Array(32);
  out.set(bytes, 0);
  return out;
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];

test("reconnaît PNG, JPEG et WebP par leurs octets d'en-tête", () => {
  assert.equal(sniffImageMime(header(...PNG)), "image/png");
  assert.equal(sniffImageMime(header(...JPEG)), "image/jpeg");
  assert.equal(
    sniffImageMime(header(0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50)),
    "image/webp"
  );
});

test("un contenu déchiffré inconnu n'est pas pris pour une image", () => {
  assert.equal(sniffImageMime(header(0x00, 0x01, 0x02, 0x03)), null);
  assert.equal(sniffImageMime(new Uint8Array(4)), null);
  assert.equal(sniffImageMime(new Uint8Array(0)), null);
});