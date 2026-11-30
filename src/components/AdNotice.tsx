"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "oopsqr-ad-notice";

/**
 * Bandeau d'information (une seule fois, non bloquant).
 * Il explique POURQUOI il y a de la publicité : le service est gratuit et n'a
 * ni compte ni abonnement, la régie discrète paie les serveurs. Aucun choix
 * technique n'est demandé — c'est une transparence, pas un consentement.
 */
export function AdNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // stockage indisponible : le bandeau réapparaîtra, sans gravité
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Information sur la publicité"
      // Sur mobile, placé AU-DESSUS de la barre de navigation (5,25 rem) pour
      // ne jamais masquer le bouton « Créer » ; sur desktop, en bas de l'écran.
      className="fixed inset-x-0 bottom-[5.25rem] z-40 mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-cream/15 bg-midnight/95 px-4 py-3 text-cream shadow-2xl backdrop-blur md:bottom-0 md:rounded-t-2xl md:border-t"
    >
      <p className="min-w-0 flex-1 text-xs leading-relaxed text-cream/80">
        <strong className="font-display text-cream">OOPSQR est gratuit.</strong> Les
        publicités discrètes ci-dessous paient les serveurs — pas d&apos;abonnement,
        pas de compte, et aucune donnée revendue.{" "}
        <Link className="underline" href="/confidentialite">
          En savoir plus
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="rounded-full bg-lime px-4 py-2 text-xs font-extrabold text-midnight hover:brightness-105"
      >
        Compris
      </button>
    </div>
  );
}