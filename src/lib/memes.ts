/**
 * Registre des mèmes illustrés.
 *
 * Pourquoi un registre statique et pas des lignes en base : les images vivent
 * déjà dans `public/memes/` (fichiers versionnés, servis directement), et un
 * mème n'est pas un contenu utilisateur. Le garder en code évite une colonne
 * supplémentaire et une migration pour trois champs qui ne changent jamais.
 *
 * Chaque mème est réglé par `scripts/tune-memes.mjs` pour tenir dans UN SEUL
 * QR (budget de 2 196 octets d'image, miroir de `qr-image.ts`).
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
    description:
      "Une créature ronde rit aux larmes à côté d'un QR dont le centre ricane. LeQR se moque de lui-même.",
    image: "/memes/meme-rigolade.webp",
    width: 128,
    height: 128,
    topCaption: "OOPSQR, officiellement diplômé",
    bottomCaption: "404 : sérieux introuvable",
    ton: "autodérision",
  },
  {
    id: "juge",
    title: "Il a vu mieux",
    description:
      "Un perroquet vous juge avec une déception professionnelle. Provocateur, mais jamais vulgaire.",
    image: "/memes/meme-juge.webp",
    width: 128,
    height: 128,
    topCaption: "Ce QR était déjà nul",
    bottomCaption: "Mais celui-là... moins",
    ton: "provocation",
  },
  {
    id: "alerte",
    title: "Avertissement officiel",
    description:
      "Un bonhomme brandit un panneau d'alerte avec un demi-sourire agacé. Le drame pour un prétexte qui ne le mérite pas.",
    image: "/memes/meme-alerte.webp",
    width: 144,
    height: 144,
    topCaption: "Avertissement officiel",
    bottomCaption: "Tu vas scanner. Tu vas le regretter.",
    ton: "sarcasme",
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