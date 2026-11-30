/**
 * Emplacements publicitaires (financement du service gratuit).
 *
 * Règles de placement, inspirées des standards Better Ads / IAB :
 * - jamais avant le contenu utile (la surprise reste le cœur de la page) ;
 * - un seul emplacement par écran, dans une coupure naturelle du contenu ;
 * - espace réservé (hauteur minimum) pour éviter tout décalage de mise en page ;
 * - libellé « Publicité » toujours visible ;
 * - jamais collé à un bouton d'action (télécharger, créer…) pour éviter les clics
 *   accidentels.
 */
export function AdSlot({
  variant = "footer",
  className = "",
  minHeight = 120,
}: {
  variant?: "home" | "library" | "editor" | "reveal" | "footer";
  className?: string;
  minHeight?: number;
}) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME;
  const adsterraScript = process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT;
  const adsterraContainer = process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER;

  if (client && slot) {
    return (
      <AdSenseSlot
        client={client}
        slot={slot}
        variant={variant}
        className={className}
        minHeight={minHeight}
      />
    );
  }
  if (adsterraScript && adsterraContainer) {
    return (
      <AdsterraSlot
        script={adsterraScript}
        container={adsterraContainer}
        className={className}
        minHeight={minHeight}
      />
    );
  }
  return null;
}

import { AdSenseSlot } from "@/components/AdSenseSlot";
import { AdsterraSlot } from "@/components/AdsterraSlot";