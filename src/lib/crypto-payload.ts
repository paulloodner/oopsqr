/**
 * Chiffrement local des données transportées (image ou message).
 *
 * - AES-GCM 256 bits via WebCrypto, disponible dans tous les navigateurs.
 * - La clé est générée localement (extractable) et transportée dans le
 *   fragment d'URL (#k=...) : le fragment n'est jamais envoyé au serveur HTTP,
 *   donc il n'apparaît ni dans nos logs ni dans l'historique du serveur.
 * - En mode « QR autonome », la clé est concaténée au payload avant encodage :
 *   le QR contient alors tout, et la personne qui scanne récupère l'image au
 *   déchiffrement. La confidentialité repose alors sur le fait que le QR n'est
 *   montré qu'à qui l'on veut.
 */

const SUBTLE = () => (globalThis.crypto?.subtle ?? null);

export interface EncryptedPayload {
  /** Texte à transporter (base64 : IV + sel GCM + ciphertext). */
  payload: string;
  /** Clé en base64 (à mettre dans le fragment d'URL). */
  keyB64: string;
}

export async function makeKey(): Promise<CryptoKey> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  return subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}

export async function keyToBase64(key: CryptoKey): Promise<string> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  const raw = await subtle.exportKey("raw", key);
  return bufToB64(raw);
}

/** Chiffre des octets bruts ; renvoie base64(iv + ciphertext+tag). */
export async function encryptBytes(bytes: Uint8Array, key: CryptoKey): Promise<string> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = await subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    bytes as unknown as BufferSource
  );
  const merged = new Uint8Array(iv.length + cipher.byteLength);
  merged.set(iv, 0);
  merged.set(new Uint8Array(cipher), iv.length);
  return bufToB64(merged.buffer);
}

/** Chiffre et prépare la clé correspondante. */
export async function encryptWithNewKey(bytes: Uint8Array): Promise<EncryptedPayload> {
  const key = await makeKey();
  return { payload: await encryptBytes(bytes, key), keyB64: await keyToBase64(key) };
}

/** Longueur d'une clé AES-256 exportée en brut. */
export const KEY_BYTES = 32;

/** La clé en octets bruts (pour la concaténer au payload d'un QR autonome). */
export async function keyBytes(key: CryptoKey): Promise<Uint8Array> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  return new Uint8Array(await subtle.exportKey("raw", key));
}

/**
 * Chiffre en octets bruts : IV (12) + ciphertext + tag GCM. C'est la forme
 * transportée dans les QR autonomes, sans passerelle base64 inutile.
 */
export async function encryptBytesRaw(bytes: Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = await subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    bytes as unknown as BufferSource
  );
  const merged = new Uint8Array(iv.length + cipher.byteLength);
  merged.set(iv, 0);
  merged.set(new Uint8Array(cipher), iv.length);
  return merged;
}

/** Chiffre avec une clé neuve ET la concatène en tête du résultat. */
export async function encryptWithKeyPrefix(bytes: Uint8Array): Promise<Uint8Array> {
  const key = await makeKey();
  return prependKey(await keyBytes(key), await encryptBytesRaw(bytes, key));
}

/**
 * Concatène la clé (32 o) devant le payload chiffré. En mode « QR autonome »
 * le QR porte alors tout : le scanner récupère l'image au déchiffrement, sans
 * aucun serveur. La confidentialité repose sur le fait que le QR n'est montré
 * qu'à qui l'on veut.
 */
export function prependKey(key: Uint8Array, payload: Uint8Array): Uint8Array {
  if (key.length !== KEY_BYTES) throw new Error(`clé de ${KEY_BYTES} octets attendue`);
  const out = new Uint8Array(key.length + payload.length);
  out.set(key, 0);
  out.set(payload, key.length);
  return out;
}

/** Sépare la clé du payload ; null si le bloc est trop court. */
export function splitKey(data: Uint8Array): { key: Uint8Array; payload: Uint8Array } | null {
  if (data.length <= KEY_BYTES) return null;
  return { key: data.subarray(0, KEY_BYTES), payload: data.subarray(KEY_BYTES) };
}

export function b64ToBytes(b64: string): Uint8Array {
  return new Uint8Array(b64ToBuf(b64));
}

/** Déchiffre des octets (IV + ciphertext + tag) avec une clé base64. */
export async function decryptBytes(bytes: Uint8Array, keyB64: string): Promise<Uint8Array> {
  return decryptBytesWithKey(bytes, b64ToBytes(keyB64));
}

/** Déchiffre des octets avec une clé brute (cas du QR autonome). */
export async function decryptBytesWithKey(bytes: Uint8Array, key: Uint8Array): Promise<Uint8Array> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  const cryptoKey = await subtle.importKey(
    "raw",
    key as unknown as BufferSource,
    { name: "AES-GCM" },
    true,
    ["decrypt"]
  );
  return decryptWithKey(bytes, cryptoKey);
}

async function decryptWithKey(bytes: Uint8Array, cryptoKey: CryptoKey): Promise<Uint8Array> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  if (bytes.length <= 12) throw new Error("payload trop court");
  const iv = bytes.subarray(0, 12);
  const body = bytes.subarray(12);
  const plain = await subtle.decrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource, tagLength: 128 },
    cryptoKey,
    body as unknown as BufferSource
  );
  return new Uint8Array(plain);
}

/** Déchiffre un payload base64 (iv + ciphertext+tag) avec une clé base64. */
export async function decryptPayload(payloadB64: string, keyB64: string): Promise<Uint8Array> {
  return decryptBytes(b64ToBytes(payloadB64), keyB64);
}

/** Forme courte de clé affichable dans un lien (32 premiers octets suffisent). */
export async function shortKeyB64(key: CryptoKey): Promise<string> {
  const subtle = SUBTLE();
  if (!subtle) return "";
  const raw = await subtle.exportKey("raw", key);
  // .buffer porte sur toute la clé : on ne prend que les 16 premiers octets.
  return bufToB64(raw.slice(0, 16) as ArrayBuffer);
}

function bufToB64(buf: ArrayBuffer): string {
  if (typeof Buffer !== "undefined") return Buffer.from(new Uint8Array(buf)).toString("base64");
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBuf(b64: string): ArrayBuffer {
  if (typeof Buffer !== "undefined") {
    const buf = Buffer.from(b64, "base64");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out.buffer;
}