/**
 * Aides au référencement — source unique des balises sociales.
 *
 * Pourquoi ce fichier existe : Next.js REMPLACE l'objet `openGraph` d'une page
 * dès qu'elle en définit un, au lieu de le fusionner avec celui du layout.
 * Résultat : `og:image` et `og:locale` disparaissaient de toutes les pages qui
 * surchargeaient `openGraph`. Passer par cette fabrique garantit que chaque
 * page porte le même jeu complet de balises.
 */

export const SITE_NAME = "OOPSQR";
export const OG_LOCALE = "fr_FR";

export const OG_IMAGE = {
  url: "/brand/logo.png",
  width: 800,
  height: 800,
  alt: "OOPSQR",
};

export interface OpenGraphInput {
  title: string;
  description: string;
  /** Chemin absolu depuis le domaine, ex. « /creer » ou « /bibliotheque/wifi-gratuit ». */
  url: string;
  type?: "website" | "article";
}

/** Jeu complet de balises Open Graph, identique sur toutes les pages. */
export function openGraph(input: OpenGraphInput) {
  return {
    type: input.type ?? "website",
    siteName: SITE_NAME,
    locale: OG_LOCALE,
    title: input.title,
    description: input.description,
    url: input.url,
    images: [OG_IMAGE],
  };
}

/** Jeu complet de balises Twitter, assorti aux Open Graph. */
export function twitterCard(input: { title: string; description: string }) {
  return {
    title: input.title,
    description: input.description,
    images: [OG_IMAGE.url],
  };
}