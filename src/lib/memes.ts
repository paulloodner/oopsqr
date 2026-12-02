/**
 * Registre des mèmes illustrés — GÉNÉRÉ, ne pas éditer à la main.
 *
 * Source : scripts/meme-list.mjs (légendes) + scripts/meme-defs.mjs (dessin).
 * Régénérer : npm run memes
 * (generate-memes → tune-memes → generate-meme-qrs → registre)
 *
 * Pourquoi un registre statique et pas des lignes en base : les images vivent
 * déjà dans `public/memes/` (fichiers versionnés, servis directement), et un
 * mème n'est pas un contenu utilisateur. Le garder en code évite une colonne
 * supplémentaire et une migration pour des champs qui ne changent jamais.
 *
 * Chaque image est réglée par `scripts/tune-memes.mjs` pour tenir dans UN SEUL
 * QR (budget de 2 196 octets d'image, miroir de `qr-image.ts`). Le QR
 * correspondant est produit par `scripts/generate-meme-qrs.mjs` sous forme de
 * fichier statique `public/memes/qr-<id>.svg`.
 */

export interface Meme {
  /** Identifiant stable, utilisé dans l'URL. */
  id: string;
  title: string;
  description: string;
  /** Chemin sous /public. */
  image: string;
  /**
   * Dimensions réelles du fichier, produites par `scripts/tune-memes.mjs`.
   * Les déclarer évite deux défauts : le décalage de mise en page (CLS) et le
   * suréchantillonnage, qui rendrait une image de 128 px floue à l'affichage.
   */
  width: number;
  height: number;
  /** Légendes proposées, courtes pour rester lisibles. */
  topCaption: string;
  bottomCaption: string;
  ton: string;
}

export const MEMES: Meme[] = [
  {
    id: "rigolade",
    title: "Il pleure de rire",
    description: "Une créature ronde rit aux larmes à côté d'un QR dont le centre ricane.",
    image: "/memes/meme-rigolade.webp",
    width: 192,
    height: 192,
    topCaption: "OOPSQR, officiellement diplômé",
    bottomCaption: "404 : sérieux introuvable",
    ton: "autodérision",
  },
  {
    id: "juge",
    title: "Il a vu mieux",
    description: "Un perroquet vous juge avec une déception professionnelle. Provocateur, jamais vulgaire.",
    image: "/memes/meme-juge.webp",
    width: 144,
    height: 144,
    topCaption: "Ce QR était déjà nul",
    bottomCaption: "Mais celui-là... moins",
    ton: "provocation",
  },
  {
    id: "alerte",
    title: "Avertissement officiel",
    description: "Un bonhomme brandit un panneau d'alerte avec un demi-sourire agacé.",
    image: "/memes/meme-alerte.webp",
    width: 256,
    height: 256,
    topCaption: "Avertissement officiel",
    bottomCaption: "Tu vas scanner. Tu vas le regretter.",
    ton: "sarcasme",
  },
  {
    id: "crane-silence",
    title: "Le silence du crâne",
    description: "Un crâne vous juge en silence. Il a vu ton historique de scan.",
    image: "/memes/meme-crane-silence.webp",
    width: 224,
    height: 224,
    topCaption: "Même le crâne est déçu",
    bottomCaption: "Et il est mort, c'est dire",
    ton: "humour noir",
  },
  {
    id: "fantome-deprime",
    title: "Fantôme en burn-out",
    description: "Un fantôme qui dépérit doucement, comme un lundi matin.",
    image: "/memes/meme-fantome-deprime.webp",
    width: 168,
    height: 168,
    topCaption: "Moi non plus je n'ai pas envie",
    bottomCaption: "Et pourtant je flotte encore",
    ton: "autodérision",
  },
  {
    id: "roi-sur-de-lui",
    title: "Roi de rien du tout",
    description: "Un roi couronné très sûr de lui, alors qu'il n'a aucun royaume.",
    image: "/memes/meme-roi-sur-de-lui.webp",
    width: 192,
    height: 192,
    topCaption: "Roi de rien du tout",
    bottomCaption: "Mais couronné, nuance",
    ton: "provocation",
  },
  {
    id: "cafe-productif",
    title: "Café zéro productif",
    description: "Une tasse qui juge votre productivité du jour.",
    image: "/memes/meme-cafe-productif.webp",
    width: 192,
    height: 192,
    topCaption: "Trois cafés, zéro ligne",
    bottomCaption: "Le dossier avance... douleur",
    ton: "autodérision",
  },
  {
    id: "trophee-defaite",
    title: "Trophée de la défaite",
    description: "Un trophée remporté sans avoir fait le moindre effort.",
    image: "/memes/meme-trophee-defaite.webp",
    width: 192,
    height: 192,
    topCaption: "Premier de la défaite",
    bottomCaption: "Bravo, tu l'as bien raté",
    ton: "provocation",
  },
  {
    id: "zombie-portable",
    title: "Zombie du portable",
    description: "Deux yeux bleut plantés dans un téléphone, bras ballants.",
    image: "/memes/meme-zombie-portable.webp",
    width: 256,
    height: 256,
    topCaption: "Tu scans encore à 3 h ?",
    bottomCaption: "Le lit te supplie",
    ton: "provocation",
  },
  {
    id: "chat-coupable",
    title: "Chat qui assume",
    description: "Un chat ayant fait une bêtise et qui l'assume totalement.",
    image: "/memes/meme-chat-coupable.webp",
    width: 192,
    height: 192,
    topCaption: "J'ai cassé le vase",
    bottomCaption: "Et je le referais",
    ton: "autodérision",
  },
  {
    id: "robot-poli",
    title: "Robot sans âme",
    description: "Un robot poli, vide, et Effectivement très serviable.",
    image: "/memes/meme-robot-poli.png",
    width: 256,
    height: 256,
    topCaption: "Je suis un robot",
    bottomCaption: "Mais je juge en silence",
    ton: "sarcasme",
  },
  {
    id: "pouce-bas",
    title: "Pouce vers le bas",
    description: "Un pouce vers le bas, sans discussion et sans appel.",
    image: "/memes/meme-pouce-bas.webp",
    width: 384,
    height: 384,
    topCaption: "Non.",
    bottomCaption: "Mais alors non.",
    ton: "provocation",
  },
  {
    id: "oeil-fixe",
    title: "Il te fixe",
    description: "Un œil unique qui vous fixe sans jamais ciller.",
    image: "/memes/meme-oeil-fixe.webp",
    width: 256,
    height: 256,
    topCaption: "Je te vois.",
    bottomCaption: "Je vois tout.",
    ton: "humour noir",
  },
  {
    id: "caca-honnete",
    title: "Caca honnête",
    description: "Un caca cartoon qui assume sa nature avec le sourire.",
    image: "/memes/meme-caca-honnete.webp",
    width: 320,
    height: 320,
    topCaption: "Je suis ce que je suis",
    bottomCaption: "Et toi tu m'as scanné",
    ton: "humour noir",
  },
  {
    id: "crane-weekend",
    title: "Le crâne du vendredi",
    description: "Un crâne épuisé qui compte les heures avant le week-end.",
    image: "/memes/meme-crane-weekend.webp",
    width: 192,
    height: 192,
    topCaption: "Vendredi 16 h 59",
    bottomCaption: "Tiens bon, squelette",
    ton: "autodérision",
  },
  {
    id: "fantome-faim",
    title: "Fantôme qui a faim",
    description: "Un fantôme qui traverse les murs mais pas son appétit.",
    image: "/memes/meme-fantome-faim.webp",
    width: 192,
    height: 192,
    topCaption: "J'ai faim à travers les murs",
    bottomCaption: "Un frigo ? Non, un frigo fantôme",
    ton: "autodérision",
  },
  {
    id: "roi-des-cailloux",
    title: "Roi des cailloux",
    description: "Un roi couronné qui ne règne que sur des cailloux.",
    image: "/memes/meme-roi-des-cailloux.webp",
    width: 192,
    height: 192,
    topCaption: "Mon royaume : trois cailloux",
    bottomCaption: "Sujets fidèles, muets",
    ton: "absurde",
  },
  {
    id: "cafe-lendemain",
    title: "Café du lendemain",
    description: "La tasse qui te regarde après ta troisième mauvaise décision.",
    image: "/memes/meme-cafe-lendemain.webp",
    width: 192,
    height: 192,
    topCaption: "Encore toi ?",
    bottomCaption: "Assieds-toi, on va parler",
    ton: "provocation",
  },
  {
    id: "trophee-consolation",
    title: "Trophée de consolation",
    description: "Un trophée offert pour une participation sans succès.",
    image: "/memes/meme-trophee-consolation.webp",
    width: 224,
    height: 224,
    topCaption: "Trophée de consolation",
    bottomCaption: "Tu as participé, c'est beau",
    ton: "autodérision",
  },
  {
    id: "zombie-notif",
    title: "Zombie des notifications",
    description: "Un zombie qui sursaute à chaque notification fantôme.",
    image: "/memes/meme-zombie-notif.webp",
    width: 256,
    height: 256,
    topCaption: "Une notif ?",
    bottomCaption: "C'est pas pour moi",
    ton: "autodérision",
  },
  {
    id: "cat-3h",
    title: "Chat à 3 h du matin",
    description: "Un chat réveillé à 3 h, comme toi, sans raison.",
    image: "/memes/meme-cat-3h.webp",
    width: 168,
    height: 168,
    topCaption: "Pourquoi tu es réveillé ?",
    bottomCaption: "Moi non plus je sais pas",
    ton: "absurde",
  },
  {
    id: "robot-diagnostic",
    title: "Robot diagnostic",
    description: "Un robot qui a fini son diagnostic et qui est sévère.",
    image: "/memes/meme-robot-diagnostic.webp",
    width: 384,
    height: 384,
    topCaption: "Diagnostic terminé",
    bottomCaption: "C'est pas jojo",
    ton: "absurde",
  },
  {
    id: "pouce-approximatif",
    title: "Pouce approximatif",
    description: "Un pouce vers le bas, mais pas tout à fait droit.",
    image: "/memes/meme-pouce-approximatif.webp",
    width: 320,
    height: 320,
    topCaption: "Bof.",
    bottomCaption: "Franchement bof.",
    ton: "provocation",
  },
  {
    id: "oeil-historique",
    title: "Il a vu l'historique",
    description: "Un œil qui a vu ton historique et qui préfère ne rien dire.",
    image: "/memes/meme-oeil-historique.webp",
    width: 224,
    height: 224,
    topCaption: "J'ai vu ton historique",
    bottomCaption: "On n'en parlera pas",
    ton: "humour noir",
  },
  {
    id: "caca-mature",
    title: "Caca mature",
    description: "Un caca qui a mûri et qui en est fier.",
    image: "/memes/meme-caca-mature.webp",
    width: 320,
    height: 320,
    topCaption: "J'ai mûri",
    bottomCaption: "Pas dans le bon sens",
    ton: "autodérision",
  },
  {
    id: "blob-lundi",
    title: "Blob du lundi",
    description: "Une créature ronde aussi motivée qu'un lundi matin.",
    image: "/memes/meme-blob-lundi.webp",
    width: 192,
    height: 192,
    topCaption: "Aujourd'hui je tente",
    bottomCaption: "Non en fait non",
    ton: "autodérision",
  },
  {
    id: "blob-vendredi",
    title: "Blob du vendredi",
    description: "La même créature, mais le vendredi. Ça change tout.",
    image: "/memes/meme-blob-vendredi.webp",
    width: 168,
    height: 168,
    topCaption: "Vendredi !",
    bottomCaption: "Je tente un départ à 15 h",
    ton: "autodérision",
  },
  {
    id: "alertman-reunion",
    title: "Alerte réunion",
    description: "Un panneau d'alerte pour une réunion qui pouvait être un mail.",
    image: "/memes/meme-alertman-reunion.webp",
    width: 256,
    height: 256,
    topCaption: "Alerte : réunion inutile",
    bottomCaption: "Un mail suffisait",
    ton: "sarcasme",
  },
  {
    id: "alertman-cafe-froid",
    title: "Alerte café froid",
    description: "Le niveau d'alerte est maximal, la cause est minable.",
    image: "/memes/meme-alertman-cafe-froid.webp",
    width: 256,
    height: 256,
    topCaption: "Alerte rouge : café froid",
    bottomCaption: "Priorité absolue",
    ton: "sarcasme",
  },
  {
    id: "juge-relance",
    title: "Il juge ta relance",
    description: "Un perroquet qui juge ta troisième relance restée sans réponse.",
    image: "/memes/meme-juge-relance.webp",
    width: 168,
    height: 168,
    topCaption: "Trois relances, zéro réponse",
    bottomCaption: "Il te bloque, crois-moi",
    ton: "provocation",
  },
];

export function memeById(id: string): Meme | null {
  return MEMES.find((meme) => meme.id === id) ?? null;
}

/** Charge utile du QR pour un mème : l'image encodée en data: URL. */
export function memeQrData(meme: Meme): string {
  // Le navigateur lira ce data: URL et affichera l'image, hors ligne.
  return `${meme.image}`;
}

/**
 * Texte du QR en mode hors ligne : l'image est transportée telle quelle, pas
 * en lien. C'est le format que `compressForSingleQr` produit déjà côté
 * éditeur pour une image importée.
 */
export const MEME_QR_PREFIX = "data:image/";
