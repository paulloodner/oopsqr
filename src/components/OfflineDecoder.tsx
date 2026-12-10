"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ScanLine, Trash2 } from "lucide-react";
import { decodeQrFrames } from "@/lib/qr-frames";
import { decryptBytesWithKey, splitKey } from "@/lib/crypto-payload";
import { bytesToObjectUrl, sniffImageMime } from "@/lib/image-bytes";

/**
 * Recolle une séquence de QR hors ligne, avec caméra ou par collage.
 *
 * Deux usages :
 *  1. **Caméra** : le destinataire pointe son téléphone vers les QR qui
 *     défilent (plein écran de l'expéditeur) ou imprimés. Les trames sont
 *     collectées automatiquement, dans n'importe quel ordre, et l'image
 *     s'affiche dès que la séquence est complète. Un QR unique (data-URI)
 *     scanné de la même façon s'affiche directement.
 *  2. **Collage** : les textes des trames (copiés depuis une application de
 *     scan), ou le contenu data-URI d'un QR unique, sont déchiffrés/affichés
 *     sur l'appareil. Rien n'est envoyé au serveur.
 */
export function OfflineDecoder() {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [image, setImage] = useState<{ url: string; mime: string; bytes: number } | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [progress, setProgress] = useState<{ have: number; total: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const collectedRef = useRef<Map<number, string>>(new Map());
  const digestRef = useRef<string>("");
  const totalRef = useRef<number>(0);

  function resetImage() {
    if (image) URL.revokeObjectURL(image.url);
    setImage(null);
  }

  function showImageBytes(bytes: Uint8Array) {
    const mime = sniffImageMime(bytes) ?? "image/webp";
    setError("");
    setImage({ url: bytesToObjectUrl(bytes, mime), mime, bytes: bytes.length });
  }

  /** Réassemble des trames complètes et affiche l'image déchiffrée. */
  async function assembleAndShow(texts: string[]): Promise<boolean> {
    const assembled = decodeQrFrames(texts.map((text, index) => ({ index, text })));
    if (!assembled.ok || !assembled.bytes) {
      setError(
        assembled.missing?.length
          ? `Il manque ${assembled.missing.length} trame(s) : ${assembled.missing.slice(0, 12).join(", ")}${assembled.missing.length > 12 ? "…" : ""}`
          : assembled.error ?? "Séquence illisible."
      );
      return false;
    }
    const parts = splitKey(assembled.bytes);
    if (!parts) {
      setError("Séquence trop courte : la clé de déchiffrement est absente.");
      return false;
    }
    try {
      const plain = await decryptBytesWithKey(parts.payload, parts.key);
      showImageBytes(plain);
      return true;
    } catch {
      setError("Déchiffrement impossible : la séquence est incomplète ou altérée.");
      return false;
    }
  }

  /** Affiche directement une image venue d'un data-URI (QR unique scanné/copié). */
  function showDataUri(token: string): boolean {
    const comma = token.indexOf(",");
    if (comma === -1) return false;
    const bytes = base64ToBytes(token.slice(comma + 1));
    if (!bytes || !sniffImageMime(bytes)) return false;
    showImageBytes(bytes);
    return true;
  }

  async function decode() {
    resetImage();
    setBusy(true);
    try {
      const dataUri = raw.slice(raw.indexOf("data:image/")).trim().split(/\s+/)[0];
      if (raw.includes("data:image/") && showDataUri(dataUri)) return;

      const texts = extractFrames(raw);
      if (texts.length === 0) {
        // Dernier recours : un base64 brut d'image, collé seul.
        const compact = raw.replace(/\s+/g, "");
        const asBytes = /^[A-Za-z0-9+/]+={0,2}$/.test(compact) ? base64ToBytes(compact) : null;
        if (asBytes && sniffImageMime(asBytes)) {
          showImageBytes(asBytes);
          return;
        }
        setError("Aucune trame reconnue. Chaque trame commence par « OQR1| ».");
        return;
      }
      await assembleAndShow(texts);
    } finally {
      setBusy(false);
    }
  }

  /* ---------------------------------------------------------------- caméra */

  function stopCamera() {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  /** Traite un texte scanné : trame de séquence, data-URI, ou autre chose. */
  async function handleScannedText(text: string) {
    const scanned = text.trim();
    if (scanned.startsWith("data:image/")) {
      if (showDataUri(scanned.split(/\s+/)[0])) stopCamera();
      return;
    }
    if (!scanned.startsWith("OQR1|")) return;

    const fields = scanned.split("|");
    if (fields.length !== 6) return;
    const total = Number(fields[2]);
    const index = Number(fields[3]);
    const digest = fields[4];
    if (!Number.isInteger(total) || !Number.isInteger(index) || index < 0 || index >= total) return;

    // Une autre séquence commence : on repart de zéro avec son empreinte.
    if (digestRef.current && digest !== digestRef.current) {
      collectedRef.current.clear();
    }
    digestRef.current = digest;
    totalRef.current = total;
    if (!collectedRef.current.has(index)) {
      collectedRef.current.set(index, scanned);
      setProgress({ have: collectedRef.current.size, total });
    }
    if (collectedRef.current.size === total) {
      const texts = Array.from({ length: total }, (_, i) => collectedRef.current.get(i) ?? "");
      stopCamera();
      await assembleAndShow(texts);
    }
  }

  async function startCamera() {
    resetImage();
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Caméra non disponible sur cet appareil ou dans ce navigateur. Colle les trames ci-dessous.");
      return;
    }
    let jsQR: (typeof import("jsqr"))["default"];
    let stream: MediaStream;
    try {
      jsQR = (await import("jsqr")).default;
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
    } catch {
      setError("Caméra refusée ou indisponible. Autorise l'accès, ou colle les trames ci-dessous.");
      return;
    }
    streamRef.current = stream;
    collectedRef.current.clear();
    digestRef.current = "";
    totalRef.current = 0;
    setProgress(null);
    setCameraOn(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) {
      stopCamera();
      return;
    }
    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      stopCamera();
      setError("La caméra n'a pas pu démarrer. Colle les trames ci-dessous.");
      return;
    }
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      stopCamera();
      return;
    }
    const tick = () => {
      if (!streamRef.current) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          });
          if (code?.data) void handleScannedText(code.data);
        } catch {
          // Image momentanément illisible : la boucle continue.
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {cameraOn ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={stopCamera}>
            <CameraOff size={15} />
            Arrêter la caméra
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void startCamera()}>
            <Camera size={15} />
            Scanner avec la caméra
          </button>
        )}
        {progress && (
          <span className="text-sm font-bold tabular-nums text-midnight/70" role="status">
            {progress.have}/{progress.total} trames…
          </span>
        )}
      </div>

      {/* La vidéo est toujours montée (masquée quand la caméra est éteinte) :
          les refs doivent exister avant le premier accès dans startCamera. */}
      <div className={cameraOn ? "space-y-2" : "hidden"}>
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="w-full rounded-2xl border-4 border-midnight/10 bg-black"
          aria-label="Caméra : pointe-la vers les QR à scanner"
        />
        <p className="text-center text-xs text-midnight/55" role="status">
          Pointe la caméra vers les QR qui défilent ou imprimés, sans trembler.
          Les trames se recollectent toutes seules, dans n’importe quel ordre.
        </p>
      </div>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div>
        <label className="field-label" htmlFor="frames">
          Ou colle les trames scannées
        </label>
        <textarea
          id="frames"
          className="textarea"
          rows={8}
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          placeholder={"OQR1|img|137|0|1a2b3c4d|dGhpcmRTdHJ…\nOQR1|img|137|1|1a2b3c4d|YWJjZGVm…\n…"}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void decode()}
          disabled={busy || raw.trim().length === 0}
        >
          <ScanLine size={15} />
          {busy ? "Lecture…" : "Déchiffrer et afficher"}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            stopCamera();
            resetImage();
            collectedRef.current.clear();
            digestRef.current = "";
            setProgress(null);
            setRaw("");
            setError("");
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
        Rien n’est envoyé : les trames sont scannées, recollées et déchiffrées dans
        ce navigateur. Un QR unique (texte ou image) scanné avec la caméra
        s’affiche directement, sans passer par le collage.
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

function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}
