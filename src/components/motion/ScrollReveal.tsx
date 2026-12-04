"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Révélation au défilement (GSAP ScrollTrigger).
 *
 * Principe : le contenu est rendu VISIBLE côté serveur (SEO, sans-JS), puis
 * animé à l'entrée par GSAP qui part d'un état décalé. On n'utilise PAS
 * `gsap.from` sur des éléments déjà affichés sans JS : ici, l'état initial est
 * posé par GSAP lui-même au montage, donc si le JS ne s'exécute jamais, rien
 * n'est caché.
 *
 * Accessibilité : tout est désactivé si l'utilisateur demande moins
 * d'animations (prefers-reduced-motion), et les éléments restent dans le flux
 * (pas de transform persistant qui casserait le focus clavier).
 */

type Effect = "up" | "fade" | "scale" | "left" | "right";

const OFFSETS: Record<Effect, { x?: number; y?: number; scale?: number }> = {
  up: { y: 42 },
  fade: {},
  scale: { scale: 0.92 },
  left: { x: 48 },
  right: { x: -48 },
};

export function ScrollReveal({
  children,
  effect = "up",
  delay = 0,
  duration = 0.8,
  stagger = 0.08,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  /** Direction d'entrée. */
  effect?: Effect;
  /** Délai avant le démarrage, en secondes. */
  delay?: number;
  duration?: number;
  /** Décalage entre enfants directs (effet cascade). 0 = bloc entier. */
  stagger?: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const targets = stagger > 0 && el.children.length > 1 ? Array.from(el.children) : [el];
      const from = OFFSETS[effect];

      gsap.set(targets, { opacity: 0, ...from, willChange: "transform, opacity" });
      const anim = gsap.to(targets, {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        duration,
        delay,
        stagger: stagger > 0 && targets.length > 1 ? stagger : 0,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          once: true,
        },
      });
      // Un élément déjà dans le viewport au montage doit apparaître tout de
      // suite : ScrollTrigger le déclenche automatiquement, on ne force rien.

      cleanup = () => {
        anim.scrollTrigger?.kill();
        anim.kill();
        gsap.set(targets, { clearProps: "all" });
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [effect, delay, duration, stagger]);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
