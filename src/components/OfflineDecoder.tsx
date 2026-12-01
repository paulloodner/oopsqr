"use client";

import { useState } from "react";
import { ScanLine, Trash2 } from "lucide-react";
import { decodeQrFrames } from "@/lib/qr-frames";
import { decryptBytesWithKey, splitKey } from "@/lib/crypto-payload";
import { bytesToObjectUrl, sniffImageMime } from "@/lib/image-bytes";

/**
 * Recolle une séquence de QR hors ligne, sans caméra.
 *
 * Sert à deux choses : vérifier qu'une séquence produite par l'éditeur se
 * déchiffre bien, et dépanner une personne dont l'application de scan copie le
 * texte des trames. Tout se passe sur l'appareil : aucune trame n'est envoyée.
 */
export function OfflineDecoder() {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [image, setImage] = useState<{ url: string; mime: string; bytes: number } | null>(null);

  function reset() {
    if (image) URL.revokeObjectURL(image.url);
    setImage(null);
    setError("");
  }

  async function decode() {
    reset();
    setBusy(true);
    try {
      const texts = extractFrames(raw);
      if (texts.length === 0) {
        setError("Aucune trame reconnue. Chaque trame commence par « OQR1| ».");
        return;
      }
      const assembled = decodeQrFrames(texts.map((text, index) => ({ index, text })));
      if (!assembled.ok || !assembled.bytes) {
        setError(
          assembled.missing?.length
            ? `Il manque ${assembled.missing.length} trame(s) : ${assembled.missing.slice(0, 12).join(", ")}${assembled.missing.length > 12 ? "…" : ""}`
            : assembled.error ?? "Séquence illisible."
        );
        return;
      }
      const parts = splitKey(assembled.bytes);
      if (!parts) {
        setError("Séquence trop courte : la clé de déchiffrement est absente.");
        return;
      }
      const plain = await decryptBytesWithKey(parts.payload, parts.key);
      const mime = sniffImageMime(plain) ?? "image/webp";
      setImage({ url: bytesToObjectUrl(plain, mime), mime, bytes: plain.length });
    } catch {
      setError("Déchiffrement impossible : la séquence est incomplète ou altérée.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <label className="field-label" htmlFor="frames">
        Coller les trames scannées
      </label>
      <textarea
        id="frames"
        className="textarea"
        rows={8}
        value={raw}
        onChange={(event) => setRaw(event.target.value)}
        placeholder={"OQR1|img|137|0|1a2b3c4d|dGhpcmRTdHJ…\nOQR1|img|137|1|1a2b3c4d|YWJjZGVm…\n…"}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={decode}
          disabled={busy || raw.trim().length === 0}
        >
          <ScanLine size={15} />
          {busy ? "Lecture…" : "Déchiffrer et afficher"}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            reset();
            setRaw("");
          }}
          disabled={busy}
        >
          <Trash2 size={15} />
          Tout effacer
        </button>
      </div>

      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {image && (
        <div className="space-y-2">
          <img
            src={image.url}
            alt="Image déchiffrée"
            className="mx-auto w-full max-w-md rounded-2xl border-4 border-midnight/10"
          />
          <p className="text-center text-xs text-midnight/50">
            {image.mime} · {Math.round(image.bytes / 1024)} ko déchiffrés sur cet appareil
          </p>
        </div>
      )}

      <p className="text-xs leading-relaxed text-midnight/50">
        Rien n’est envoyé : les trames sont recollées et déchiffrées dans ce
        navigateur. Les trames d’une même séquence peuvent être collées dans
        n’importe quel ordre.
      </p>
    </div>
  );
}

/** Isole les textes de trames, même noyés dans d'autres lignes. */
function extractFrames(raw: string): string[] {
  const found: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const start = line.indexOf("OQR1|");
    if (start === -1) continue;
    const token = line.slice(start).trim().split(/\s+/)[0];
    if (token.startsWith("OQR1|")) found.push(token);
  }
  return found;
}