"use client";

import { useEffect } from "react";

/**
 * Bannière native Adsterra (format discret, pas de popunder ni de push).
 * Le script est chargé à l'affichage de l'emplacement : la régie fait partie du
 * service gratuit, elle n'est plus conditionnée par un choix préalable.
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
  useEffect(() => {
    if (document.querySelector(`script[data-oopsqr-adsterra="${container}"]`)) return;
    const s = document.createElement("script");
    s.async = true;
    s.setAttribute("data-cfasync", "false");
    s.src = script;
    s.dataset.oopsqrAdsterra = container;
    document.head.appendChild(s);
  }, [script, container]);

  return (
    <aside
      className={`ad-slot ${className}`}
      aria-label="Publicité"
      style={{ minHeight }}
    >
      <span className="ad-slot__tag">Publicité</span>
      <div id={container} />
    </aside>
  );
}