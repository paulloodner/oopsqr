"use client";

import { useState } from "react";
import { Clock3, Loader2 } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { MAX_RETENTION_DAYS } from "@/lib/retention";

interface ExtendOfferProps {
  /** Identifiant de la création à prolonger. */
  id: string;
  /** Durée de vie actuelle, en jours. */
  daysLeft: number;
  /** Appelé après une extension réussie, avec la nouvelle échéance. */
  onExtended: (expiresAt: string) => void;
}

/**
 * Propose de porter la durée de vie de 14 à 30 jours contre une vue de pub.
 *
 * Le compte à rebours n'est pas décoratif : c'est ce qui donne à la régie le
 * temps de vue nécessaire pour que l'impression compte. Il est affiché AVANT
 * l'appel réseau, donc l'utilisateur sait exactement ce qu'il échange.
 */
export function ExtendOffer({ id, daysLeft, onExtended }: ExtendOfferProps) {
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const maxed = daysLeft >= MAX_RETENTION_DAYS;
  const waiting = left > 0;

  if (maxed) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-midnight/45">
        <Clock3 size={13} />
        Durée maximale atteinte ({MAX_RETENTION_DAYS} jours).
      </p>
    );
  }

  async function extend() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/content/${id}/extend`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 409
            ? "Ce QR est déjà prolongé."
            : "La prolongation a échoué. Réessaie dans un instant."
        );
        return;
      }
      setDone(true);
      onExtended(data.expiresAt);
    } catch {
      setError("La prolongation a échoué. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 rounded-xl border border-midnight/10 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-midnight/70">
          {done ? (
            <span className="text-violet-deep">Prolongé à {MAX_RETENTION_DAYS} jours !</span>
          ) : waiting ? (
            <>
              Pub en cours… <strong className="tabular-nums">{left}</strong> s
            </>
          ) : (
            <>
              Garder ce QR <strong>{MAX_RETENTION_DAYS} jours</strong> au lieu de {daysLeft}
            </>
          )}
        </p>
        {!done && (
          <button
            type="button"
            className="btn btn-violet btn-sm shrink-0"
            disabled={busy || waiting}
            onClick={() => {
              // 5 secondes de vue avant l'appel : c'est ce qui fait compter
              // l'impression auprès de la régie.
              setLeft(5);
              const timer = setInterval(() => {
                setLeft((value) => {
                  if (value <= 1) {
                    clearInterval(timer);
                    return 0;
                  }
                  return value - 1;
                });
              }, 1000);
            }}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Clock3 size={14} />}
            {waiting ? "Patientez" : busy ? "Envoi…" : "Voir la pub"}
          </button>
        )}
      </div>

      {/* L'emplacement n'est montré que pendant l'attente : une pub permanente
          à côté du lien gênerait la lecture pour rien. */}
      {waiting && (
        <div className="mt-2">
          <AdSlot variant="editor" minHeight={80} />
        </div>
      )}

      {error && (
        <p className="mt-2 text-[0.7rem] text-rose" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}