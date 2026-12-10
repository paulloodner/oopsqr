"use client";

import { useEffect } from "react";

/**
 * Bloc AdSense (utilisé uniquement si les variables AdSense sont définies).
 * Le script est chargé à l'affichage de l'emplacement, comme pour Adsterra.
 */
export function AdSenseSlot({
  client,
  slot,
  variant = "footer",
  className = "",
  minHeight = 120,
}: {
  client: string;
  slot: string;
  variant?: "home" | "library" | "editor" | "reveal" | "footer";
  className?: string;
  minHeight?: number;
}) {
  useEffect(() => {
    if (document.querySelector("script[data-oopsqr-ads]")) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    script.crossOrigin = "anonymous";
    script.dataset.oopsqrAds = "true";
    script.onload = () => {
      try {
        const w = window as unknown as { adsbygoogle?: unknown[] };
        (w.adsbygoogle = w.adsbygoogle || []).push({});
      } catch {
        // bloqueur de pub ou API indisponible
      }
    };
    document.head.appendChild(script);
  }, [client]);

  return (
    <aside
      className={`ad-slot ad-slot--filled ${className}`}
      data-variant={variant}
      aria-label="Publicité"
      style={{ minHeight }}
    >
      <span className="ad-slot__tag">Publicité</span>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}