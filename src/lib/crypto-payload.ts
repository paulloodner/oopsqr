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

/** Déchiffre un payload base64 (iv + ciphertext+tag) avec une clé base64. */
export async function decryptPayload(payloadB64: string, keyB64: string): Promise<Uint8Array> {
  const subtle = SUBTLE();
  if (!subtle) throw new Error("chiffrement non supporté");
  const key = await subtle.importKey(
    "raw",
    b64ToBuf(keyB64) as unknown as BufferSource,
    { name: "AES-GCM" },
    true,
    ["decrypt"]
  );
  const merged = new Uint8Array(b64ToBuf(payloadB64));
  const iv = merged.subarray(0, 12);
  const body = merged.subarray(12);
  const plain = await subtle.decrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, body);
  return new Uint8Array(plain);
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