"use client";

import { useEffect, useState } from "react";
import { AdSlot } from "@/components/AdSlot";

interface PostCreationAdProps {
  /** Change de valeur à chaque génération : relance le compte à rebours. */
  token: string;
  /** Secondes d'attente avant que les exports soient débloqués. */
  delaySeconds?: number;
  /** Appelé quand l'attente est terminée. */
  onReady: () => void;
}

/**
 * Emplacement publicitaire affiché APRÈS la génération du QR.
 *
 * Pourquoi un compte à rebours plutôt qu'un simple bandeau : la régie
 * (Adsterra/Monetag) a besoin d'un temps de vue pour qu'une impression compte.
 * Un bandeau que l'utilisateur ignore ne vaut rien. Le délai est donc affiché
 * — l'utilisateur sait pourquoi il attend, et la pause arrive après son QR,
 * jamais avant.
 */
export function PostCreationAd({ token, delaySeconds = 5, onReady }: PostCreationAdProps) {
  const [left, setLeft] = useState(delaySeconds);
  const [waiting, setWaiting] = useState(true);

  useEffect(() => {
    setLeft(delaySeconds);
    setWaiting(true);
  }, [token, delaySeconds]);

  useEffect(() => {
    if (!waiting) return;
    if (left <= 0) {
      setWaiting(false);
      onReady();
      return;
    }
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, waiting, onReady]);

  return (
    <div className="mt-4 rounded-2xl border border-midnight/10 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-midnight/65">
          {waiting ? (
            <>
              Téléchargement disponible dans{" "}
              <strong className="tabular-nums text-midnight">{left}</strong> s
            </>
          ) : (
            <strong className="text-midnight">Téléchargement débloqué</strong>
          )}
        </p>
        <span className="text-[0.62rem] font-bold uppercase tracking-wider text-midnight/65">
          Finance le service
        </span>
      </div>

      <div className="mt-3">
        <AdSlot variant="editor" minHeight={90} />
      </div>

      {/* Barre de progression : l'attente est visible, donc acceptable. */}
      <div
        className="mt-3 h-1 w-full overflow-hidden rounded-full bg-midnight/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={delaySeconds}
        aria-valuenow={delaySeconds - left}
        aria-label="Attente avant téléchargement"
      >
        <div
          className="h-full bg-violet-deep transition-[width] duration-1000 ease-linear"
          style={{ width: `${((delaySeconds - left) / delaySeconds) * 100}%` }}
        />
      </div>
    </div>
  );
}