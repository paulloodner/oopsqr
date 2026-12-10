"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Bannière native (format discret, pas de popunder ni de push).
 *
 * En production, la variable d'environnement `NEXT_PUBLIC_ADSTERRA_SCRIPT`
 * pointe en réalité vers un script Monetag (domaine bauval.org) : c'est donc
 * CE composant qui charge la régie, quel que soit son nom. La politique de
 * confidentialité nomme Monetag pour cette raison.
 *
 * Le script est chargé à l'affichage de l'emplacement : la régie fait partie
 * du service gratuit, elle n'est plus conditionnée par un choix préalable.
 */
export function AdsterraSlot({
  script,
  container,
  className = "",
  minHeight = 120,
}: {
  script: string;
  container: string;
  className?: string;
  minHeight?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);

  // Tant que la régie n'a rien mis dans le conteneur, l'emplacement reste
  // invisible (espace réservé sans cadre ni libellé) : un cadre pointillé
  // vide donne l'impression d'un site cassé, surtout dans le pli mobile.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const check = () => {
      if (el.childElementCount > 0) setFilled(true);
    };
    check();
    const obs = new MutationObserver(check);
    obs.observe(el, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (document.querySelector(`script[data-oopsqr-adsterra="${container}"]`)) return;
    const s = document.createElement("script");
    s.async = true;
    s.setAttribute("data-cfasync", "false");
    s.src = script;
    s.dataset.oopsqrAdsterra = container;
    document.head.appendChild(s);
  }, [script, container]);

  /**
   * La régie enveloppe chaque création dans un `<a href="//">` sans texte : les
   * lecteurs d'écran annoncent alors un lien vide (échec `link-name`) et les
   * outils d'indexation voient un href non exploitable (échec
   * `crawlable-anchors`). On donne un nom SANS toucher à la cible du clic ni au
   * href — le modifier empêcherait la monétisation de fonctionner.
   */
  useEffect(() => {
    const nommer = () => {
      document.querySelectorAll('a[href="//"]:not([aria-label])').forEach((a) => {
        a.setAttribute("aria-label", "Publicité");
      });
    };
    nommer();
    const obs = new MutationObserver(nommer);
    obs.observe(document.body, { childList: true, subtree: true });
    const stop = window.setTimeout(() => obs.disconnect(), 30000);
    return () => {
      obs.disconnect();
      window.clearTimeout(stop);
    };
  }, [container]);

  return (
    <aside
      className={`ad-slot${filled ? " ad-slot--filled" : ""} ${className}`}
      aria-label="Publicité"
      style={{ minHeight }}
    >
      <span className="ad-slot__tag">Publicité</span>
      <div id={container} ref={containerRef} />
    </aside>
  );
}