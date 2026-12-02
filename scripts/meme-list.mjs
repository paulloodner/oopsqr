/**
 * Les 30 mèmes : archétype × palette × légendes.
 *
 * Règles de rédaction des légendes (vérifiées par tests/memes.test.ts) :
 * - courtes (≤ 40 caractères) pour rester lisibles sous un QR ;
 * - humoristiques et humiliantes pour celui qui scanne, jamais vulgaires ;
 * - aucune insulte dirigée vers un groupe réel ;
 * - le ton est soit autodérisoire (le service se moque de lui-même), soit
 *   provocateur envers le scanner (ce qui est le ressort du service).
 */

export const MEME_DEFS = [
  /* Les 3 gabarits d'origine, conservés à l'identique. */
  { id: "rigolade", arch: "blob", palette: "violetLime", title: "Il pleure de rire",
    description: "Une créature ronde rit aux larmes à côté d'un QR dont le centre ricane.",
    top: "OOPSQR, officiellement diplômé", bottom: "404 : sérieux introuvable", ton: "autodérision" },
  { id: "juge", arch: "blob", palette: "lavande", title: "Il a vu mieux",
    description: "Un perroquet vous juge avec une déception professionnelle. Provocateur, jamais vulgaire.",
    top: "Ce QR était déjà nul", bottom: "Mais celui-là... moins", ton: "provocation" },
  { id: "alerte", arch: "alertman", palette: "sunset", title: "Avertissement officiel",
    description: "Un bonhomme brandit un panneau d'alerte avec un demi-sourire agacé.",
    top: "Avertissement officiel", bottom: "Tu vas scanner. Tu vas le regretter.", ton: "sarcasme" },

  /* Vagues suivantes : mêmes archétypes, palettes et légendes différentes. */
  { id: "crane-silence", arch: "skull", palette: "mono", title: "Le silence du crâne",
    description: "Un crâne vous juge en silence. Il a vu ton historique de scan.",
    top: "Même le crâne est déçu", bottom: "Et il est mort, c'est dire", ton: "humour noir" },
  { id: "fantome-deprime", arch: "ghost", palette: "ocean", title: "Fantôme en burn-out",
    description: "Un fantôme qui dépérit doucement, comme un lundi matin.",
    top: "Moi non plus je n'ai pas envie", bottom: "Et pourtant je flotte encore", ton: "autodérision" },
  { id: "roi-sur-de-lui", arch: "king", palette: "sunset", title: "Roi de rien du tout",
    description: "Un roi couronné très sûr de lui, alors qu'il n'a aucun royaume.",
    top: "Roi de rien du tout", bottom: "Mais couronné, nuance", ton: "provocation" },
  { id: "cafe-productif", arch: "coffee", palette: "forest", title: "Café zéro productif",
    description: "Une tasse qui juge votre productivité du jour.",
    top: "Trois cafés, zéro ligne", bottom: "Le dossier avance... douleur", ton: "autodérision" },
  { id: "trophee-defaite", arch: "trophy", palette: "candy", title: "Trophée de la défaite",
    description: "Un trophée remporté sans avoir fait le moindre effort.",
    top: "Premier de la défaite", bottom: "Bravo, tu l'as bien raté", ton: "provocation" },
  { id: "zombie-portable", arch: "phone", palette: "toxic", title: "Zombie du portable",
    description: "Deux yeux bleut plantés dans un téléphone, bras ballants.",
    top: "Tu scans encore à 3 h ?", bottom: "Le lit te supplie", ton: "provocation" },
  { id: "chat-coupable", arch: "cat", palette: "candy", title: "Chat qui assume",
    description: "Un chat ayant fait une bêtise et qui l'assume totalement.",
    top: "J'ai cassé le vase", bottom: "Et je le referais", ton: "autodérision" },
  { id: "robot-poli", arch: "robot", palette: "ocean", title: "Robot sans âme",
    description: "Un robot poli, vide, et Effectivement très serviable.",
    top: "Je suis un robot", bottom: "Mais je juge en silence", ton: "sarcasme" },
  { id: "pouce-bas", arch: "thumb", palette: "mono", title: "Pouce vers le bas",
    description: "Un pouce vers le bas, sans discussion et sans appel.",
    top: "Non.", bottom: "Mais alors non.", ton: "provocation" },
  { id: "oeil-fixe", arch: "eye", palette: "lavande", title: "Il te fixe",
    description: "Un œil unique qui vous fixe sans jamais ciller.",
    top: "Je te vois.", bottom: "Je vois tout.", ton: "humour noir" },
  { id: "caca-honnete", arch: "poop", palette: "sunset", title: "Caca honnête",
    description: "Un caca cartoon qui assume sa nature avec le sourire.",
    top: "Je suis ce que je suis", bottom: "Et toi tu m'as scanné", ton: "humour noir" },

  /* Deuxième vague : les mêmes archétypes, autres palettes et légendes. */
  { id: "crane-weekend", arch: "skull", palette: "toxic", title: "Le crâne du vendredi",
    description: "Un crâne épuisé qui compte les heures avant le week-end.",
    top: "Vendredi 16 h 59", bottom: "Tiens bon, squelette", ton: "autodérision" },
  { id: "fantome-faim", arch: "ghost", palette: "forest", title: "Fantôme qui a faim",
    description: "Un fantôme qui traverse les murs mais pas son appétit.",
    top: "J'ai faim à travers les murs", bottom: "Un frigo ? Non, un frigo fantôme", ton: "autodérision" },
  { id: "roi-des-cailloux", arch: "king", palette: "mono", title: "Roi des cailloux",
    description: "Un roi couronné qui ne règne que sur des cailloux.",
    top: "Mon royaume : trois cailloux", bottom: "Sujets fidèles, muets", ton: "absurde" },
  { id: "cafe-lendemain", arch: "coffee", palette: "sunset", title: "Café du lendemain",
    description: "La tasse qui te regarde après ta troisième mauvaise décision.",
    top: "Encore toi ?", bottom: "Assieds-toi, on va parler", ton: "provocation" },
  { id: "trophee-consolation", arch: "trophy", palette: "lavande", title: "Trophée de consolation",
    description: "Un trophée offert pour une participation sans succès.",
    top: "Trophée de consolation", bottom: "Tu as participé, c'est beau", ton: "autodérision" },
  { id: "zombie-notif", arch: "phone", palette: "candy", title: "Zombie des notifications",
    description: "Un zombie qui sursaute à chaque notification fantôme.",
    top: "Une notif ?", bottom: "C'est pas pour moi", ton: "autodérision" },
  { id: "cat-3h", arch: "cat", palette: "ocean", title: "Chat à 3 h du matin",
    description: "Un chat réveillé à 3 h, comme toi, sans raison.",
    top: "Pourquoi tu es réveillé ?", bottom: "Moi non plus je sais pas", ton: "absurde" },
  { id: "robot-diagnostic", arch: "robot", palette: "mono", title: "Robot diagnostic",
    description: "Un robot qui a fini son diagnostic et qui est sévère.",
    top: "Diagnostic terminé", bottom: "C'est pas jojo", ton: "absurde" },
  { id: "pouce-approximatif", arch: "thumb", palette: "ocean", title: "Pouce approximatif",
    description: "Un pouce vers le bas, mais pas tout à fait droit.",
    top: "Bof.", bottom: "Franchement bof.", ton: "provocation" },
  { id: "oeil-historique", arch: "eye", palette: "forest", title: "Il a vu l'historique",
    description: "Un œil qui a vu ton historique et qui préfère ne rien dire.",
    top: "J'ai vu ton historique", bottom: "On n'en parlera pas", ton: "humour noir" },
  { id: "caca-mature", arch: "poop", palette: "lavande", title: "Caca mature",
    description: "Un caca qui a mûri et qui en est fier.",
    top: "J'ai mûri", bottom: "Pas dans le bon sens", ton: "autodérision" },

  /* Troisième vague. */
  { id: "blob-lundi", arch: "blob", palette: "mono", title: "Blob du lundi",
    description: "Une créature ronde aussi motivée qu'un lundi matin.",
    top: "Aujourd'hui je tente", bottom: "Non en fait non", ton: "autodérision" },
  { id: "blob-vendredi", arch: "blob", palette: "candy", title: "Blob du vendredi",
    description: "La même créature, mais le vendredi. Ça change tout.",
    top: "Vendredi !", bottom: "Je tente un départ à 15 h", ton: "autodérision" },
  { id: "alertman-reunion", arch: "alertman", palette: "forest", title: "Alerte réunion",
    description: "Un panneau d'alerte pour une réunion qui pouvait être un mail.",
    top: "Alerte : réunion inutile", bottom: "Un mail suffisait", ton: "sarcasme" },
  { id: "alertman-cafe-froid", arch: "alertman", palette: "ocean", title: "Alerte café froid",
    description: "Le niveau d'alerte est maximal, la cause est minable.",
    top: "Alerte rouge : café froid", bottom: "Priorité absolue", ton: "sarcasme" },
  { id: "juge-relance", arch: "blob", palette: "toxic", title: "Il juge ta relance",
    description: "Un perroquet qui juge ta troisième relance restée sans réponse.",
    top: "Trois relances, zéro réponse", bottom: "Il te bloque, crois-moi", ton: "provocation" },
];

/** Vérifie la cohérence de la liste. Retourne les erreurs trouvées. */
export function validateDefs() {
  const errors = [];
  const ids = new Set();
  for (const def of MEME_DEFS) {
    if (ids.has(def.id)) errors.push(`id dupliqué : ${def.id}`);
    ids.add(def.id);
    if (!def.top || !def.bottom) errors.push(`${def.id} : légende manquante`);
    if (def.top.length > 40) errors.push(`${def.id} : légende haute trop longue (${def.top.length})`);
    if (def.bottom.length > 40) errors.push(`${def.id} : légende basse trop longue (${def.bottom.length})`);
    if (!def.title || !def.description) errors.push(`${def.id} : titre ou description manquante`);
  }
  return errors;
}