"use client";

import { useEffect } from "react";

/**
 * Bannière Monetag (format « In-Page Push » : bannière native discrète,
 * conforme aux Better Ads Standards).
 *
 * Sert de **repli** lorsque la régie principale (Adsterra) ne renvoie aucune
 * annonce : voir le sélecteur automatique dans `AdSlot`.
 */
export function MonetagSlot({
  zone,
  variant = "footer",
  className = "",
  minHeight = 120,
}: {
  zone: string;
  variant?: "home" | "library" | "editor" | "reveal" | "footer";
  className?: string;
  minHeight?: number;
}) {
  useEffect(() => {
    if (document.querySelector(`script[data-oopsqr-monetag="${zone}"]`)) return;
    const s = document.createElement("script");
    s.dataset.oopsqrMonetag = zone;
    // Tag officiel Monetag (injecté en texte pour respecter la CSP).
    s.text =
      `(function(s){s.dataset.zone='${zone}',s.src='https://nap5k.com/tag.min.js'})` +
      `([document.documentElement, document.body].filter(Boolean).pop()` +
      `.appendChild(document.createElement('script')))`;
    document.head.appendChild(s);
  }, [zone]);

  /**
   * La régie enveloppe chaque création dans un `<a href="//">` sans texte : les
   * lecteurs d'écran annoncent alors un lien vide (échec `link-name`). On lui
   * donne un nom SANS toucher à la cible du clic ni au href — corriger le href
   * lui-même empêcherait la monétisation de fonctionner.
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
    const stop = window.setTimeout(() => obs.disconnect(), 20000);
    return () => {
      obs.disconnect();
      window.clearTimeout(stop);
    };
  }, [zone]);

  return (
    <aside
      className={`ad-slot ${className}`}
      data-variant={variant}
      aria-label="Publicité"
      style={{ minHeight }}
    >
      <span className="ad-slot__tag">Publicité</span>
      {/* La bannière Monetag s'affiche en surimpression ; ce conteneur réserve
          simplement l'espace et porte le libellé. */}
      <div className="monetag-slot" data-zone={zone} />
    </aside>
  );
}