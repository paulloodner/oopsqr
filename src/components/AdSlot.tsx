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
  const [useFallback, setUseFallback] = useState(false);

  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME;
  const adsterraScript = process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT;
  const adsterraContainer = process.env.NEXT_PUBLIC_ADSTERRA_CONTAINER;
  const monetagZone = process.env.NEXT_PUBLIC_MONETAG_ZONE;

  // Surveillance de l'emplacement Adsterra : s'il reste vide, on bascule.
  useEffect(() => {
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
  }, [adsterraScript, adsterraContainer, monetagZone]);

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