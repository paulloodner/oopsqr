"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Transition de page (GSAP) pour le routeur App de Next.js.
 *
 * Le composant est monté dans le layout du site : à chaque changement de
 * chemin, l'enfant est re-clé par pathname (Next démonte/remonte le contenu),
 * et l'animation d'entrée joue à nouveau — un voile de fondu + montée douce.
 *
 * Pas de sortie animée : dans l'App Router, l'ancienne page est déjà démontée
 * quand la nouvelle se rend ; simuler une sortie demanderait de geler la
 * navigation (View Transitions ou framer-motion layout). Ici on privilégie
 * une entrée soignée, rapide (0.45 s), qui ne retarde jamais le contenu.
 *
 * Accessibilité : désactivé sous prefers-reduced-motion, et l'opacité repart
 * de 0.001 seulement quand le JS tourne (le HTML servi reste indexable).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement | null>(null);
  // Le pathname inclut un faux changement au premier rendu ; on anime aussi
  // la première apparition : c'est l'entrée dans le site.

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const { gsap } = await import("gsap");
      if (cancelled) return;

      gsap.set(el, { opacity: 0, y: 14 });
      const anim = gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.45,
        ease: "power2.out",
        onComplete: () => gsap.set(el, { clearProps: "transform" }),
      });
      cleanup = () => anim.kill();
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [pathname]);

  return (
    <div ref={ref} key={pathname} data-page-transition>
      {children}
    </div>
  );
}
