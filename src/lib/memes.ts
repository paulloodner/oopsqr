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