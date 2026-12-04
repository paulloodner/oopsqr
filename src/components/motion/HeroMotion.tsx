"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Choreographie d'entrée du hero (GSAP) : titre, paragraphe, badges puis
 * créateur express, en cascade. Jouée une seule fois au chargement.
 *
 * Les cibles sont repérées par attribut data-hero (server components) : le
 * composant reste compatible SSR et ne s'exécute que si les éléments existent.
 * Sous prefers-reduced-motion, rien ne bouge — le HTML servi est complet.
 */
export function HeroMotion({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scope.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const { gsap } = await import("gsap");
      if (cancelled) return;

      const title = el.querySelector("[data-hero='title']");
      const lede = el.querySelector("[data-hero='lede']");
      const badges = el.querySelectorAll("[data-hero='badge']");
      const creator = el.querySelector("[data-hero='creator']");
      const actions = el.querySelectorAll("[data-hero='action']");

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (title) {
        tl.from(title, { opacity: 0, y: 36, duration: 0.7 });
      }
      if (lede) {
        tl.from(lede, { opacity: 0, y: 22, duration: 0.55 }, "-=0.35");
      }
      if (badges.length) {
        tl.from(badges, { opacity: 0, y: 12, duration: 0.4, stagger: 0.07 }, "-=0.25");
      }
      if (creator) {
        tl.from(creator, { opacity: 0, y: 44, scale: 0.98, duration: 0.75 }, "-=0.2");
      }
      if (actions.length) {
        tl.from(actions, { opacity: 0, y: 14, duration: 0.4, stagger: 0.08 }, "-=0.35");
      }

      cleanup = () => {
        tl.kill();
        gsap.set(el.querySelectorAll("[data-hero]"), { clearProps: "all" });
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={scope} className="contents">
      {children}
    </div>
  );
}
