"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { buildQrSvg, safeColor, type DotStyle } from "@/lib/qr-render";
import { sequenceContentKey } from "@/lib/qr-sequence";

interface QrSequenceProps {
  /** Textes des trames, dans l'ordre d'affichage. */
  frames: string[];
  /** QR par seconde : au-delà, un téléphone moyen en perd. */
  fps?: number;
  fg: string;
  bg: string;
  dotStyle: DotStyle;
  cornerStyle: DotStyle;
  logo?: string | null;
  /**
   * Index courant, tenu à jour SANS rendu du composant parent. L'export de la
   * trame visible lit cette valeur au moment du clic : remonter l'index par un
   * état re-rendrait tout l'éditeur à chaque trame, et ferait redémarrer la
   * séquence en boucle (compteur bloqué sur 1-2-3).
   */
  indexRef?: React.RefObject<number>;
  /** Grand format : QR aussi grand que possible (affichage plein écran pour scan). */
  big?: boolean;
}

/**
 * Affiche une séquence de QR qui défile. Un QR unique ne peut pas porter une
 * image (limite physique du symbole) : la personne qui scanne doit donc voir
 * les trames défiler sous son appareil photo.
 *
 * Le rendu ne calcule QUE la trame courante : construire 150 SVG d'un coup
 * bloquerait le thread principal plusieurs secondes.
 */
export function QrSequence({
  frames,
  fps = 8,
  fg,
  bg,
  dotStyle,
  cornerStyle,
  logo = null,
  indexRef,
  big = false,
}: QrSequenceProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  const total = frames.length;

  /**
   * La séquence ne redémarre que si son CONTENU change (voir
   * `sequenceContentKey`). Repartir de l'identité du tableau ferait redémarrer
   * à chaque rendu du parent, ce qui bloquait le défilement sur les trames 1-3.
   */
  const contentKey = sequenceContentKey(frames);
  const lastContentKey = useRef(contentKey);
  useEffect(() => {
    if (lastContentKey.current === contentKey) return;
    lastContentKey.current = contentKey;
    setIndex(0);
    setPlaying(true);
  }, [contentKey]);

  // Publication de l'index courant sans rendu du parent.
  useEffect(() => {
    if (indexRef) indexRef.current = index;
  }, [index, indexRef]);

  useEffect(() => {
    if (!playing || total <= 1) return;
    const delay = Math.max(30, Math.round(1000 / Math.max(1, fps)));
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % total);
    }, delay);
    return () => clearInterval(timer);
  }, [playing, total, fps]);

  const svg = useMemo(() => {
    const text = frames[Math.min(index, Math.max(0, total - 1))];
    if (!text) return "";
    return (
      buildQrSvg({
        data: text,
        fg: safeColor(fg, "#17151F"),
        bg: safeColor(bg, "#F7F5F0"),
        dotStyle,
        cornerStyle,
        // Les légendes et le logo sont volontairement absents des trames :
        // ils réduisent la correction d'erreur et n'apportent rien au scan.
        preferredLevel: "Q",
      })?.svg ?? ""
    );
  }, [index, frames, total, fg, bg, dotStyle, cornerStyle]);

  if (total === 0) return null;

  return (
    <div className={big ? "qr-sequence--big w-full" : "w-full"}>
      <div className="qr-stage">
        {svg ? (
          <div className="qr-svg" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <div className="flex aspect-square w-full max-w-[300px] items-center justify-center rounded-xl bg-white p-6 text-center text-sm text-midnight/50">
            Trame illisible.
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? "Pause" : "Lecture"}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setIndex(0);
            setPlaying(true);
          }}
        >
          <RotateCcw size={14} />
          Reprendre au début
        </button>
        <span
          className="ml-auto text-xs font-bold tabular-nums text-midnight/60"
          aria-live="polite"
        >
          {index + 1} / {total}
        </span>
      </div>

      <div
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-midnight/10"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-label="Progression du scan"
      >
        <div
          className="h-full bg-violet-deep transition-[width] duration-100"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>
    </div>
  );
}