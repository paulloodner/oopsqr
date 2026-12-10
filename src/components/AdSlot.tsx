"use client";

import { AdSenseSlot } from "@/components/AdSenseSlot";
import { AdsterraSlot } from "@/components/AdsterraSlot";

/**
 * Emplacements publicitaires (financement du service gratuit), avec repli
 * automatique : AdSense si configuré, sinon Adsterra.
 *
 * ── Plusieurs emplacements sur une même page ───────────────────────────────
 * Le script de la régie ne remplit QUE le conteneur dont l'identifiant
 * correspond exactement à celui de l'emplacement (vérifié en production : un
 * second `div` avec le même identifiant reste vide). Chaque emplacement
 * visible supplémentaire nécessite donc son PROPRE conteneur, déclaré par
 * variables d'environnement :
 *
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT    + NEXT_PUBLIC_ADSTERRA_CONTAINER    (1)
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT_2  + NEXT_PUBLIC_ADSTERRA_CONTAINER_2  (2)
 *   NEXT_PUBLIC_ADSTERRA_SCRIPT_3  + NEXT_PUBLIC_ADSTERRA_CONTAINER_3  (3)
 *
 * Sans conteneur propre pour un emplacement secondaire/tertiaire,
 * l'emplacement ne rend RIEN.
 *
 * ── Pourquoi le repli Monetag « In-Page Push » a été retiré (audit live) ───
 * Le tag nap5k.com de Monetag injectait DEUX iframes fixes couvrant 100 % du
 * viewport (`z-index` maximal, `pointer-events: auto`, contenu invisible) :
 * tous les taps tactiles aboutissaient dans l'iframe publicitaire, les
 * boutons du site devenant incliquables au doigt. Attribution prouvée en
 * production par blocage domaine par domaine (bauval.org bloqué : les
 * iframes restent ; nap5k.com bloqué : elles disparaissent). Ce format — qui
 * repose en outre sur de fausses notifications système — ne doit jamais être
 * rechargé sur ce site.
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
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME;
  const { script: adsterraScript, container: adsterraContainer } = adsterraFor(placement);

  if (placement === "primary" && client && slot) {
    return <AdSenseSlot client={client} slot={slot} variant={variant} className={className} minHeight={minHeight} />;
  }
  if (adsterraScript && adsterraContainer) {
    return <AdsterraSlot script={adsterraScript} container={adsterraContainer} className={className} minHeight={minHeight} />;
  }
  return null;
}
