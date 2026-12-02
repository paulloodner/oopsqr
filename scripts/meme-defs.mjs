/**
 * Définitions des mèmes : archétypes de dessin, palettes, légendes.
 *
 * Pourquoi un fichier de définitions plutôt que 30 SVG écrits à la main :
 * `generate_image` est indisponible (crédits épuisés sur tous les fournisseurs),
 * et 30 illustrations écrites à la main sont un chantier de plusieurs sessions.
 * Un archétype paramétré par une palette produit des variantes VISIBLEMENT
 * distinctes pour un coût de code constant — et le dessin reste plat, ce qui est
 * la condition pour tenir dans les 2 196 octets d'un QR unique.
 *
 * Chaque archétype est une fonction (palette) => fragments SVG, en coordonnées
 * 512×512. Aucun texte dans l'image : les légendes vivent dans le registre et
 * sont posées par l'éditeur.
 */

/** Palettes : fond, primaire, secondaire, accent, encre, papier. */
export const PALETTES = {
  violetLime: { bg: "#6A3BE0", primary: "#7B4DFF", secondary: "#4A1FA8", accent: "#C6F432", ink: "#2E0F6E", paper: "#FFFFFF" },
  lavande: { bg: "#E9E4FF", primary: "#6A3BE0", secondary: "#4A1FA8", accent: "#C6F432", ink: "#2E0F6E", paper: "#FFFFFF" },
  sunset: { bg: "#F97316", primary: "#EA580C", secondary: "#7C2D12", accent: "#FDE047", ink: "#431407", paper: "#FFF7ED" },
  ocean: { bg: "#0EA5E9", primary: "#0284C7", secondary: "#075985", accent: "#FDE047", ink: "#082F49", paper: "#F0F9FF" },
  forest: { bg: "#16A34A", primary: "#15803D", secondary: "#14532D", accent: "#BEF264", ink: "#052E16", paper: "#F0FDF4" },
  candy: { bg: "#EC4899", primary: "#DB2777", secondary: "#831843", accent: "#FDE047", ink: "#500724", paper: "#FDF2F8" },
  mono: { bg: "#525252", primary: "#737373", secondary: "#262626", accent: "#FACC15", ink: "#0A0A0A", paper: "#FAFAFA" },
  toxic: { bg: "#84CC16", primary: "#4D7C0F", secondary: "#1A2E05", accent: "#F472B6", ink: "#0A0A0A", paper: "#FEFCE8" },
};

/** Utilitaire : rectangle arrondi. */
const r = (x, y, w, h, fill, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ""} fill="${fill}"/>`;

/* ------------------------------------------------------------------ archétypes */

/** Créature ronde qui pleure de rire (gabarit d'origine). */
export const ARCHETYPES = {
  blob: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <circle cx="150" cy="330" r="132" fill="${p.primary}"/>
  ${r(98, 384, 20, 42, p.accent, 10)}${r(186, 384, 20, 42, p.accent, 10)}
  <ellipse cx="108" cy="424" rx="30" ry="14" fill="${p.accent}"/>
  <ellipse cx="196" cy="424" rx="30" ry="14" fill="${p.accent}"/>
  ${r(30, 248, 54, 18, p.accent, 9)}${r(216, 248, 54, 18, p.accent, 9)}
  <ellipse cx="152" cy="316" rx="96" ry="92" fill="${p.paper}"/>
  <circle cx="92" cy="238" r="24" fill="${p.paper}"/>
  <circle cx="212" cy="238" r="24" fill="${p.paper}"/>
  <path d="M116 298 Q136 280 156 298" stroke="${p.ink}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M186 298 Q206 280 226 298" stroke="${p.ink}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <ellipse cx="154" cy="352" rx="31" ry="27" fill="${p.ink}"/>
  <ellipse cx="154" cy="364" rx="19" ry="11" fill="${p.accent}"/>`,

  /** Crâne qui juge en silence. */
  skull: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <circle cx="256" cy="150" r="42" fill="${p.primary}"/>
  <path d="M150 260 Q150 150 256 150 Q362 150 362 260 L362 300 Q330 330 300 300 L212 300 Q182 330 150 300 Z" fill="${p.paper}"/>
  <ellipse cx="210" cy="230" rx="30" ry="36" fill="${p.ink}"/>
  <ellipse cx="302" cy="230" rx="30" ry="36" fill="${p.ink}"/>
  <path d="M236 290 L256 340 L276 290 Z" fill="${p.ink}"/>
  ${r(212, 300, 20, 40, p.ink, 4)}${r(242, 300, 20, 40, p.ink, 4)}${r(272, 300, 20, 40, p.ink, 4)}
  <path d="M120 380 Q256 460 392 380" stroke="${p.accent}" stroke-width="26" fill="none" stroke-linecap="round"/>`,

  /** Fantôme qui dépérit. */
  ghost: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M256 80 C 160 80, 110 160, 110 250 L110 420 L150 380 L196 420 L242 380 L288 420 L334 380 L380 420 L402 380 L402 250 C 402 160, 352 80, 256 80 Z" fill="${p.paper}"/>
  <circle cx="206" cy="210" r="26" fill="${p.ink}"/>
  <circle cx="306" cy="210" r="26" fill="${p.ink}"/>
  <ellipse cx="256" cy="290" rx="34" ry="26" fill="${p.ink}"/>
  <path d="M180 350 Q256 300 332 350" stroke="${p.accent}" stroke-width="18" fill="none" stroke-linecap="round"/>`,

  /** Roi couronné, très sûr de lui. */
  king: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M120 180 L160 300 L256 340 L352 300 L392 180 L360 240 L310 180 L256 230 L202 180 L152 240 Z" fill="${p.accent}"/>
  <ellipse cx="256" cy="340" rx="110" ry="100" fill="${p.paper}"/>
  <circle cx="216" cy="320" r="18" fill="${p.ink}"/>
  <circle cx="296" cy="320" r="18" fill="${p.ink}"/>
  <path d="M216 380 Q256 410 296 380" stroke="${p.ink}" stroke-width="14" fill="none" stroke-linecap="round"/>
  ${r(140, 430, 232, 20, p.secondary, 10)}`,

  /** Tasse de café qui juge votre productivité. */
  coffee: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M140 200 L372 200 L352 420 Q348 450 318 450 L194 450 Q164 450 160 420 Z" fill="${p.paper}"/>
  <path d="M372 250 Q440 250 440 310 Q440 370 372 370" stroke="${p.secondary}" stroke-width="26" fill="none"/>
  <path d="M170 180 Q200 120 240 150" stroke="${p.accent}" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M260 180 Q290 120 330 150" stroke="${p.accent}" stroke-width="14" fill="none" stroke-linecap="round"/>
  <circle cx="216" cy="290" r="20" fill="${p.ink}"/>
  <circle cx="296" cy="290" r="20" fill="${p.ink}"/>
  <path d="M226 350 Q256 320 286 350" stroke="${p.ink}" stroke-width="13" fill="none" stroke-linecap="round"/>`,

  /** Trophée de la défaite. */
  trophy: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M180 120 L332 120 L320 240 Q312 300 256 320 Q200 300 192 240 Z" fill="${p.accent}"/>
  <path d="M180 150 Q120 150 120 200 Q120 250 180 250" stroke="${accent2(p)}" stroke-width="20" fill="none"/>
  <path d="M332 150 Q392 150 392 200 Q392 250 332 250" stroke="${accent2(p)}" stroke-width="20" fill="none"/>
  ${r(236, 320, 40, 60, p.secondary)}
  ${r(170, 380, 172, 30, p.secondary, 8)}
  <circle cx="226" cy="190" r="16" fill="${p.ink}"/>
  <circle cx="286" cy="190" r="16" fill="${p.ink}"/>
  <path d="M226 240 Q256 210 286 240" stroke="${p.ink}" stroke-width="12" fill="none" stroke-linecap="round"/>`,

  /** Zombie du téléphone, yeux bleutés. */
  phone: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  ${r(176, 90, 160, 280, p.ink, 24)}
  ${r(196, 120, 120, 200, p.primary, 8)}
  ${r(216, 340, 80, 16, p.accent, 8)}
  <circle cx="196" cy="420" r="52" fill="${p.paper}"/>
  <circle cx="316" cy="420" r="52" fill="${p.paper}"/>
  <circle cx="180" cy="412" r="14" fill="${p.accent}"/>
  <circle cx="332" cy="412" r="14" fill="${p.accent}"/>
  <path d="M170 452 Q196 470 222 452" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M306 452 Q332 470 358 452" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>`,

  /** Chat qui a fait une bêtise et le assume. */
  cat: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M170 200 L150 90 L240 160 Z" fill="${p.paper}"/>
  <path d="M342 200 L362 90 L272 160 Z" fill="${p.paper}"/>
  <ellipse cx="256" cy="270" rx="130" ry="115" fill="${p.paper}"/>
  <ellipse cx="206" cy="250" rx="20" ry="26" fill="${p.ink}"/>
  <ellipse cx="306" cy="250" rx="20" ry="26" fill="${p.ink}"/>
  <path d="M236 320 L256 302 L276 320" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M256 302 Q256 340 226 344" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M256 302 Q256 340 286 344" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>
  ${r(150, 380, 16, 60, p.accent, 8)}${r(346, 380, 16, 60, p.accent, 8)}`,

  /** Robot sans âme, mais poli. */
  robot: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  ${r(186, 110, 140, 20, p.secondary, 10)}
  <circle cx="256" cy="86" r="16" fill="${p.accent}"/>
  ${r(156, 140, 200, 170, p.paper, 24)}
  <circle cx="212" cy="210" r="26" fill="${p.accent}"/>
  <circle cx="300" cy="210" r="26" fill="${p.accent}"/>
  ${r(216, 268, 80, 14, p.ink, 7)}
  ${r(120, 340, 60, 110, p.secondary, 16)}${r(332, 340, 60, 110, p.secondary, 16)}
  ${r(186, 330, 140, 90, p.primary, 16)}
  ${r(216, 360, 80, 30, p.paper, 8)}`,

  /** Pouce vers le bas, sans discussion. */
  thumb: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  ${r(120, 200, 190, 70, p.paper, 30)}
  <path d="M300 240 Q380 240 380 180 Q380 130 330 130 L300 130 Z" fill="${p.paper}"/>
  ${r(300, 130, 30, 110, p.paper, 14)}
  ${r(140, 270, 150, 60, p.primary, 20)}
  ${r(160, 330, 110, 50, p.secondary, 18)}
  <path d="M180 150 Q220 100 260 150" stroke="${p.accent}" stroke-width="16" fill="none" stroke-linecap="round"/>`,

  /** Œil unique qui vous fixe. */
  eye: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M60 256 Q256 100 452 256 Q256 412 60 256 Z" fill="${p.paper}"/>
  <circle cx="256" cy="256" r="96" fill="${p.primary}"/>
  <circle cx="256" cy="256" r="52" fill="${p.ink}"/>
  <circle cx="232" cy="230" r="20" fill="${p.paper}"/>
  <path d="M256 80 L256 432" stroke="${p.accent}" stroke-width="10"/>`,

  /** Caca cartoon, parce qu'il faut bien. */
  poop: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <path d="M180 420 L332 420 L316 300 L196 300 Z" fill="${accent2(p)}"/>
  <path d="M196 300 L316 300 L300 230 L212 230 Z" fill="${p.secondary}"/>
  <path d="M212 230 L300 230 L286 170 L226 170 Z" fill="${p.secondary}"/>
  <path d="M226 170 L286 170 L276 120 L236 120 Z" fill="${p.secondary}"/>
  <circle cx="226" cy="250" r="16" fill="${p.paper}"/>
  <circle cx="286" cy="250" r="16" fill="${p.paper}"/>
  <circle cx="226" cy="250" r="8" fill="${p.ink}"/>
  <circle cx="286" cy="250" r="8" fill="${p.ink}"/>
  <path d="M236 290 Q256 310 276 290" stroke="${p.ink}" stroke-width="10" fill="none" stroke-linecap="round"/>`,

  /** Bonhomme d'alerte (gabarit d'origine, paramétré). */
  alertman: (p) => `
  ${r(0, 0, 512, 512, p.bg)}
  <circle cx="256" cy="180" r="86" fill="${p.paper}"/>
  <circle cx="228" cy="166" r="14" fill="${p.ink}"/>
  <circle cx="284" cy="166" r="14" fill="${p.ink}"/>
  <path d="M228 208 Q256 190 284 208" stroke="${p.ink}" stroke-width="12" fill="none" stroke-linecap="round"/>
  ${r(196, 260, 120, 180, p.primary, 24)}
  ${r(150, 290, 60, 130, p.primary, 26)}${r(302, 290, 60, 130, p.primary, 26)}
  <path d="M256 60 L360 210 L152 210 Z" fill="${p.accent}"/>
  ${r(240, 120, 32, 60, p.ink, 6)}
  <circle cx="256" cy="192" r="14" fill="${p.ink}"/>`,
};

/** Accent secondaire (variante) pour les palettes qui n'en ont qu'un. */
function accent2(p) {
  return p.accent === p.secondary ? p.primary : p.accent;
}

/** Assemble un SVG complet. */
export function renderMemeSvg(archetype, paletteName) {
  const palette = PALETTES[paletteName];
  const draw = ARCHETYPES[archetype];
  if (!draw) throw new Error(`archétype inconnu : ${archetype}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${draw(palette).trim()}
</svg>
`;
}