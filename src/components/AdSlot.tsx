"use client";

import { useEffect, useState } from "react";

import { AdSenseSlot } from "@/components/AdSenseSlot";
import { AdsterraSlot } from "@/components/AdsterraSlot";
import { MonetagSlot } from "@/components/MonetagSlot";

/**
 * Emplacements publicitaires (financement du service gratuit), avec repli
 * automatique : AdSense si configuré, sinon Adsterra, sinon Monetag.
 *
 * Si Adsterra est configuré mais ne renvoie aucune annonce (script vide,
 * panne de la régie, blocage), on bascule sur Monetag après quelques
 * secondes : la monétisation ne dépend plus d'un seul prestataire.
 *
 * ── Plusieurs emplacements sur une même page ───────────────────────────────
 * Le script de la régie (Adsterra/Monetag) ne remplit QUE le conteneur dont
 * l'identifiant correspond exactement à celui de l'emplacement (vérifié en
 * production : un second `div` avec le même identifiant reste vide, et une
 * classe ou un identifiant modifié n'est pas rempli non plus).
 * Conséquence : chaque emplacement visible supplémentaire nécessite son PROPRE
 * conteneur, déclaré par variables d'environnement :
 *
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT    + NEXT_PUBLIC_ADSTERRA_CONTAINER    (1)
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT_2  + NEXT_PUBLIC_ADSTERRA_CONTAINER_2  (2)
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT_3  + NEXT_PUBLIC_ADSTERRA_CONTAINER_3  (3)
 *
 * Si l'emplacement demandé n'a pas de conteneur propre, on tente la zone
 * Monetag « In-Page Push » (`data-zone`), seul format de la régie prévu pour
 * plusieurs placements sur une page. Chaque emplacement peut avoir SA zone
 * propre (statistiques séparées par emplacement dans le tableau de bord) :
 *
 *   NEXT_PUBLIC_MONETAG_ZONE    (emplacement principal, repli)
 *   NEXT_PUBLIC_MONETAG_ZONE_2  (emplacement secondaire)
 *   NEXT_PUBLIC_MONETAG_ZONE_3  (emplacement tertiaire)
 *
 * Sans zone dédiée pour un emplacement, la zone principale est réutilisée.
 * Sans aucun de ces éléments, l'emplacement ne rend RIEN : on ne laisse
 * jamais de cadre vide.
 */
export type AdPlacement = "primary" | "secondary" | "tertiary";

function adsterraFor(placement: AdPlacement): {
  script?: string;
  container?: string;
} {
  if (placement === "secondary") {
    return {
      script: process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_2,
      container: process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER_2,
    };
  }
  if (placement === "tertiary") {
    return {
      script: process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_3,
      container: process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER_3,
    };
  }
  return {
    script: process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT,
    container: process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER,
  };
}

/** Zone Monetag propre à chaque emplacement (repli sur la zone principale). */
function monetagFor(placement: AdPlacement): string | undefined {
  if (placement === "secondary") {
    return process.env.NEXT_PUBLIC_MONETAG_ZONE_2 ?? process.env.NEXT_PUBLIC_MONETAG_ZONE;
  }
  if (placement === "tertiary") {
    return process.env.NEXT_PUBLIC_MONETAG_ZONE_3 ?? process.env.NEXT_PUBLIC_MONETAG_ZONE;
  }
  return process.env.NEXT_PUBLIC_MONETAG_ZONE;
}

export function AdSlot({
  variant = "footer",
  placement = "primary",
  className = "",
  minHeight = 120,
}: {
  variant?: "home" | "library" | "editor" | "reveal" | "footer";
  placement?: AdPlacement;
  className?: string;
  minHeight?: number;
}) {
  const [useFallback, setUseFallback] = useState(false);

  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME;
  const adsterraScript = process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT;
  const adsterraContainer = process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER;
  const monetagZone = monetagFor(placement);

  // Surveillance de l'emplacement Adsterra : s'il reste vide, on bascule.
  // Uniquement pour l'emplacement principal : les emplacements secondaires
  // n'ont pas de repli « même régie », ils utilisent déjà la zone Monetag.
  useEffect(() => {
    if (placement !== "primary") return;
    if (!adsterraScript || !adsterraContainer || !monetagZone) return;
    let settled = false;
    const check = () => {
      if (settled) return;
      const el = document.getElementById(adsterraContainer);
      if (el && el.children.length > 0) settled = true;
    };
    const timer = window.setInterval(check, 1500);
    const timeout = window.setTimeout(() => {
      window.clearInterval(timer);
      if (settled) return;
      const el = document.getElementById(adsterraContainer);
      if (!el || el.children.length === 0) setUseFallback(true);
    }, 9000);
    return () => {
      settled = true;
      window.clearInterval(timer);
      window.clearTimeout(timeout);
    };
  }, [placement, adsterraScript, adsterraContainer, monetagZone]);

  // Emplacements secondaires : conteneur dédié s'il existe, sinon zone
  // Monetag (format multi-placements), sinon rien.
  if (placement !== "primary") {
    const extra = adsterraFor(placement);
    if (extra.script && extra.container) {
      return (
        <AdsterraSlot
          script={extra.script}
          container={extra.container}
          className={className}
          minHeight={minHeight}
        />
      );
    }
    if (monetagZone) {
      return (
        <MonetagSlot
          zone={monetagZone}
          variant={variant}
          className={className}
          minHeight={minHeight}
        />
      );
    }
    return null;
  }

  if (client && slot) {
    return <AdSenseSlot client={client} slot={slot} variant={variant} className={className} minHeight={minHeight} />;
  }
  if (useFallback && monetagZone) {
    return <MonetagSlot zone={monetagZone} variant={variant} className={className} minHeight={minHeight} />;
  }
  if (adsterraScript && adsterraContainer) {
    return <AdsterraSlot script={adsterraScript} container={adsterraContainer} className={className} minHeight={minHeight} />;
  }
  if (monetagZone) {
    return <MonetagSlot zone={monetagZone} variant={variant} className={className} minHeight={minHeight} />;
  }
  return null;
}
