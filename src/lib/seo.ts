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

/**
 * Image de partage sociale.
 *
 * Format 1200×630 : le standard des aperçus de liens (Open Graph). Le logo
 * carré 800×800 est replaced par une bannière dédiée (logo + promesse),
 * bien plus lisible dans un fil de discussion et 10× plus légère à
 * télécharger. Générée par `scripts/build-og-image.mjs`.
 */
export const OG_IMAGE = {
  url: "/brand/og.jpg",
  width: 1200,
  height: 630,
  alt: "OOPSQR — Le QR code qui cache une surprise",
};

export interface OpenGraphInput {
  title: string;
  description: string;
  /** Chemin absolu depuis le domaine, ex. « /creer » ou « /bibliotheque/wifi-gratuit ». */
  url: string;
  type?: "website" | "article";
  /**
   * Image d'aperçu propre à la page. Par défaut le logo — qui donne le même
   * partage pour 60 URL et n'invite personne à cliquer. Une page mème passe
   * sa vignette : c'est là que l'aperçu doit vendre le contenu.
   */
  image?: { url: string; width: number; height: number; alt: string };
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
    images: [input.image ?? OG_IMAGE],
  };
}

/** Jeu complet de balises Twitter, assorti aux Open Graph. */
export function twitterCard(input: { title: string; description: string; image?: string }) {
  return {
    title: input.title,
    description: input.description,
    images: [input.image ?? OG_IMAGE.url],
  };
}

/**
 * Sérialise un objet en JSON-LD sûr pour l'intérieur d'une balise `<script>`.
 *
 * `JSON.stringify` n'échappe pas `<` : un titre contenant `</script>` referme
 * la balise et le reste devient du HTML exécutable (XSS stocké). Les séquences
 * `\u003c` / `\u003e` sont des équivalents JSON exacts de `<` / `>` : le
 * parseur JSON du moteur de recherche retrouve la valeur d'origine.
 */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");
}