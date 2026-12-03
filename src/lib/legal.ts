/**
 * Identité légale du service — source unique de vérité.
 *
 * Cadre : loi n° 2004-575 du 21 juin 2004 (LCEN), art. 1-1 et 1-2,
 * dans sa rédaction issue de la loi SREN n° 2024-449 du 21 mai 2024.
 *
 * - Éditeur : personne physique NOMMÉE, non anonyme (art. 1-1 LCEN). Le service
 *   est GRATUIT pour les utilisateurs et financé par la publicité (régie
 *   Monetag, bannières natives affichées après le contenu). Nom, email,
 *   WhatsApp et pays de résidence sont publiés ; directeur de publication =
 *   éditeur.
 * - Hébergeur : OBLIGATOIREMENT publié (nom/dénomination + adresse, art. 1-1).
 *   Renseigner `host` avant toute mise en ligne publique. Tant qu'il est null,
 *   la page affiche un avis honnête.
 *
 * ⚠️ Le service étant financé par des publicités rémunérées, les coordonnées
 *   de l'éditeur sont publiées (email + téléphone + pays). Si l'activité
 *   devient une véritable activité PROFESSIONNELLE, compléter avec l'adresse
 *   postale du domicile et l'immatriculation le cas échéant (art. 1-1, I).
 */

export interface LegalHost {
  name: string;
  address: string;
  phone?: string;
  website?: string;
}

export const LEGAL = {
  contactEmail: "paulloodner@gmail.com",
  lastUpdated: "novembre 2026",

  editor: {
    /** Personne physique, identité publique (service gratuit financé par la pub). */
    kind: "particulier" as const,
    anonymous: false,
    name: "Paul Paulin",
    email: "paulloodner@gmail.com",
    /** Téléphone / WhatsApp publié pour les notifications (art. 1-1, I, LCEN). */
    phone: "+229 01 65 24 06 54",
    /** Pays de résidence (domicile) — art. 1-1, I, LCEN. */
    domicile: "Bénin",
  },

  /**
   * Hébergeur effectif du service (art. 1-1, II, LCEN).
   * Render Services, Inc. — identité et adresse vérifiées dans les Conditions
   * générales de Render (version du 10 juillet 2026) et le Data Privacy
   * Framework (US Department of Commerce).
   */
  host: {
    name: "Render Services, Inc.",
    address: "525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis",
    website: "https://render.com/",
  } as LegalHost,

  /**
   * Sous-traitants et partenaires techniques (à publier dans la politique de
   * confidentialité : hébergement, base de données, régie publicitaire).
   */
  partners: [
    {
      id: "render",
      role: "Hébergement de l'application (serveurs, déploiement, TLS)",
      name: "Render Services, Inc.",
      address: "525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis",
      website: "https://render.com/",
    },
    {
      id: "neon",
      role: "Base de données (contenus des QR codes effacés à 14 jours, métadonnées purgées à 30 jours)",
      name: "Neon Inc.",
      address: "2088 University Avenue, Palo Alto, CA 94301, États-Unis",
      website: "https://neon.tech/",
    },
    {
      id: "google-fonts",
      role: "Polices de caractères (Google Fonts, chargées au premier affichage des pages)",
      name: "Google LLC",
      address: "1600 Amphitheatre Parkway, Mountain View, CA 94043, États-Unis",
      website: "https://fonts.google.com/",
    },
    {
      id: "monetag",
      role:
        "Régie publicitaire (bannières natives, financement du service gratuit). " +
        "Domaines réellement contactés : nap5k.com (script), bauval.org et " +
        "cdn.storageimagedisplay.com (créations).",
      name: "Monetag",
      address:
        "Entité non publiée sur le site de la régie ; cookies déposés par elle-même dans le navigateur",
      website: "https://monetag.com/",
    },
  ] as Array<{
    id: string;
    role: string;
    name: string;
    address: string;
    website: string;
  }>,
};
