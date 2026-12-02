/**
 * Guides informationnels — contenu et balisage, en logique PURE.
 *
 * Objectif : capter les requêtes informationnelles (« comment faire un QR
 * code », « QR code wifi »…) et surtout être CITABLE par les moteurs de
 * réponse (ChatGPT, Perplexity, AI Overviews). Pour ça, chaque guide suit une
 * structure stricte : question dès le titre, réponse directe dans les 100
 * premiers mots, étapes numérotées, puis une FAQ dont chaque réponse tient
 * debout seule.
 */

export interface GuideSection {
  heading: string;
  /** Paragraphes. Le premier doit répondre à la question du titre. */
  paragraphs: string[];
  /** Étapes numérotées, quand le guide est un mode d'emploi. */
  steps?: string[];
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface Guide {
  slug: string;
  /** Titre H1 : formulé comme la question que se posent les gens. */
  title: string;
  /** Title tag, orienté requête. */
  titleTag: string;
  metaDescription: string;
  /** Réponse en une phrase, affichée en tête (citeable telle quelle). */
  answer: string;
  sections: GuideSection[];
  faq: GuideFaq[];
  /** Texte du bouton vers l'éditeur, et source pré-sélectionnée. */
  cta: { label: string; href: string };
  /** Démonstration : le QR affiché en bas de page. */
  demoQr: string;
}

export const GUIDES: Guide[] = [
  {
    slug: "comment-faire-un-qr-code",
    title: "Comment faire un QR code ?",
    titleTag: "Comment faire un QR code gratuit en 4 étapes",
    metaDescription:
      "Choisis le contenu, personnalise, teste puis télécharge : faire un QR code prend 2 minutes et ne demande ni compte ni logiciel.",
    answer:
      "Pour faire un QR code, choisis ce qu'il doit contenir (un lien, un texte, un identifiant Wi-Fi ou une image), personnalise son apparence, vérifie le contraste, puis télécharge-le en PNG, SVG ou PDF. Aucun compte ni logiciel n'est nécessaire.",
    sections: [
      {
        heading: "Étape 1 — choisis ce que le QR doit faire",
        paragraphs: [
          "Un QR code ne transporte qu'une seule chose. Le plus courant est une adresse web : la personne scanne et le navigateur s'ouvre. Vient ensuite le texte libre, qui s'affiche directement sans aucune connexion, puis les identifiants Wi-Fi, que les appareils photo récents proposent de rejoindre automatiquement.",
        ],
        steps: [
          "Un lien vers une page ou une vidéo",
          "Un texte court (jusqu'à environ 1 200 caractères)",
          "Un identifiant Wi-Fi, que le téléphone rejoint en un geste",
          "Une image, si tu passes par le mode connecté",
        ],
      },
      {
        heading: "Étape 2 — personnalise l'apparence",
        paragraphs: [
          "Couleurs, forme des modules, texte au-dessus et en dessous, logo central. Une seule règle compte réellement : le contraste. Un module sombre sur fond clair, ou l'inverse, avec un écart de luminosité suffisant — sinon le QR se transforme en dessin décoratif que personne ne peut scanner.",
        ],
      },
      {
        heading: "Étape 3 — teste avant de diffuser",
        paragraphs: [
          "Scanne-le avec le téléphone que tes destinataires utilisent, à la distance et dans la lumière où il sera vu. Un QR qui marche sur un écran de bureau mais pas sur un écran de téléphone à 30 cm est un QR raté.",
        ],
      },
      {
        heading: "Étape 4 — choisis le bon format",
        paragraphs: [
          "PNG pour un écran ou un document, SVG pour une impression qui doit rester nette à n'importe quelle taille, PDF quand tu as un format d'affiche précis à respecter. Les trois sont générés à la demande.",
        ],
      },
    ],
    faq: [
      {
        q: "Faire un QR code est-il gratuit ?",
        a: "Oui. Le service est gratuit, sans compte et sans limite de création annoncée ; il est financé par des publicités discrètes affichées après le contenu utile.",
      },
      {
        q: "Faut-il installer un logiciel ?",
        a: "Non, tout se passe dans le navigateur. Rien à installer, rien à enregistrer, et le contenu de ton QR n'est pas conservé sur un serveur en mode hors ligne.",
      },
      {
        q: "Quelle taille fait un QR code imprimé ?",
        a: "Compte au moins 2 cm de côté pour une lecture de près, 5 cm sur une affiche. En dessous de 1 cm, seuls les téléphones récents y arrivent, et seulement de très près.",
      },
      {
        q: "Un QR code peut-il expirer ?",
        a: "Cela dépend du contenu. Un texte encodé directement dans le QR fonctionne indéfiniment. Un lien vers une page en ligne, lui, cesse de marcher quand la page disparaît — après 14 jours pour les contenus connectés.",
      },
    ],
    cta: { label: "Créer mon QR code", href: "/creer" },
    demoQr: "https://oopsqr.onrender.com/creer",
  },
  {
    slug: "qr-code-wifi",
    title: "Comment faire un QR code Wi-Fi ?",
    titleTag: "Créer un QR code Wi-Fi et le scanner sans mot de passe",
    metaDescription:
      "Un QR code Wi-Fi se scanne et le téléphone rejoint le réseau tout seul. Comment le créer, ce que les téléphones comprennent, et le piège du mot de passe en clair.",
    answer:
      "Un QR code Wi-Fi contient le nom du réseau et son mot de passe dans un format que les appareils photo iOS et Android reconnaissent nativement : la personne scanne, confirme, et rejoint le réseau sans rien taper.",
    sections: [
      {
        heading: "Ce que le téléphone comprend tout seul",
        paragraphs: [
          "Les appareils photo récents savent lire trois choses sans application supplémentaire : les adresses web, les identifiants Wi-Fi et les contacts. C'est la raison pour laquelle un QR Wi-Fi bien fait fonctionne sur un téléphone sorti de sa boîte, alors qu'un QR contenant une image exige une application capable de la reconstituer.",
        ],
      },
      {
        heading: "Le piège du mot de passe en clair",
        paragraphs: [
          "Le mot de passe est écrit en clair dans le QR. N'importe qui peut le photographier et le relire. Un QR Wi-Fi se colle donc dans un endroit privé — pas sur une vitrine donnant sur la rue. Pour un accès invité, change le mot de passe après l'événement.",
        ],
      },
      {
        heading: "Si tu veux faire une blague avec",
        paragraphs: [
          "La bibliothèque contient plusieurs vraies blagues de faux Wi-Fi, prêtes à transformer en QR. Le destinataire scanne, rejoint un réseau qui n'existe pas, et découvre le message.",
        ],
      },
    ],
    faq: [
      {
        q: "Quels téléphones lisent un QR Wi-Fi automatiquement ?",
        a: "L'application appareil photo d'iOS et celle de la plupart des Android récents. Sur les modèles plus anciens, il faut une application de scan, mais le format reste le même.",
      },
      {
        q: "Le mot de passe est-il caché ?",
        a: "Non, il est en clair dans le QR. C'est le format standard : le téléphone doit pouvoir le lire pour rejoindre le réseau. Ne partage pas un QR Wi-Fi publiquement.",
      },
      {
        q: "Peut-on faire un QR Wi-Fi qui marche hors ligne ?",
        a: "Oui, et c'est même le cas le plus adapté : tout est encodé dans le QR, aucune connexion internet n'est nécessaire pour le scanner.",
      },
    ],
    cta: { label: "Créer mon QR Wi-Fi", href: "/creer?mode=offline&source=text" },
    demoQr: "WIFI:T:WPA;S:oopsqr-demo;P:scanne-moi;;",
  },
  {
    slug: "qr-code-image",
    title: "Comment mettre une image dans un QR code ?",
    titleTag: "Image dans un QR code : ce qui est possible",
    metaDescription:
      "Une image ne tient pas dans un QR unique. Deux voies réelles : le QR connecté qui ouvre une page, ou un seul QR standard contenant une vignette compressée.",
    answer:
      "Une photo ne tient pas dans un QR code : un symbole unique transporte au maximum 2 953 octets, soit environ 2 Ko d'image. Il existe deux voies honnêtes : un QR qui ouvre une page affichant l'image (il faut une connexion), ou un QR unique contenant une vignette fortement compressée.",
    sections: [
      {
        heading: "La limite, en chiffres",
        paragraphs: [
          "Un QR code version 40 porte 2 953 octets. Une photo de téléphone en pèse plusieurs millions. Aucune compression ne transforme l'une en l'autre sans perte visible : le rapport est de un à mille.",
        ],
      },
      {
        heading: "Voie 1 — le QR connecté (qualité complète)",
        paragraphs: [
          "L'image est compressée puis chiffrée sur ton appareil, et seul un bloc opaque est envoyé au serveur — la clé reste dans le lien. La personne scanne, la page s'ouvre, l'image se déchiffre sur son téléphone. Elle voit la photo entière, mais il lui faut une connexion internet.",
        ],
      },
      {
        heading: "Voie 2 — un seul QR standard (hors ligne)",
        paragraphs: [
          "La compression vise alors le budget du QR : environ 2 Ko. Une image simple atteint 250 × 250 pixels avec une qualité correcte ; une photo détaillée descend vers 70 × 70 et devient une vignette. C'est le prix du sans-connexion, pas un défaut de compression.",
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on mettre une image dans un QR hors ligne ?",
        a: "Oui, mais sous forme de vignette. 2 Ko de données ne permettent pas plus d'environ 250 pixels de côté sur une image simple, et moins sur une photo détaillée.",
      },
      {
        q: "Pourquoi l'image n'apparaît-elle pas quand je scanne ?",
        a: "Parce que la plupart des applications de scan affichent le texte contenu dans le QR. Pour une image, il faut une application capable de la reconstituer — ou passer par la voie connectée, que tout le monde sait ouvrir.",
      },
      {
        q: "L'image est-elle privée en mode connecté ?",
        a: "Le contenu stocké est chiffré et le serveur ne détient pas la clé : il ne peut pas lire l'image. La confidentialité repose sur le fait de ne partager le lien qu'avec qui tu veux.",
      },
    ],
    cta: { label: "Importer une image", href: "/creer?source=image" },
    demoQr: "https://oopsqr.onrender.com/creer?source=image",
  },
  {
    slug: "qr-code-qui-expire",
    title: "Un QR code peut-il expirer ?",
    titleTag: "QR code qui expire : comment le rendre permanent",
    metaDescription:
      "Un QR code n'expire pas en soi : c'est la page vers laquelle il pointe qui disparaît. Voici comment obtenir un QR qui fonctionne sans limite de durée.",
    answer:
      "Le dessin du QR code n'expire jamais. Ce qui cesse de fonctionner, c'est la page web vers laquelle il pointe. Pour un QR sans limite de durée, encode le contenu directement dedans : il restera lisible tant que quelqu'un pourra scanner l'image.",
    sections: [
      {
        heading: "Ce qui expire, et ce qui n'expire pas",
        paragraphs: [
          "Un QR contenant une adresse web dépend de cette page. Les contenus connectés sont conservés 14 jours puis effacés : passé ce délai, le QR mène à une page qui n'existe plus. Un QR contenant directement le texte, lui, n'a besoin de rien ni de personne — il fonctionnera encore dans dix ans.",
        ],
        steps: [
          "QR avec un lien → il vit autant que la page (14 jours ici)",
          "QR avec le texte encodé dedans → aucune limite de durée",
          "QR imprimé sur du papier → il vit autant que le support",
        ],
      },
      {
        heading: "Changer la destination sans réimprimer",
        paragraphs: [
          "C'est l'intérêt d'un QR dynamique : l'adresse reste la même, seule la page derrière change. Un QR statique, lui, est figé à la création — mais il est aussi le seul à ne dépendre d'aucun service, y compris du nôtre.",
        ],
      },
    ],
    faq: [
      {
        q: "Comment faire un QR code permanent ?",
        a: "En mode hors ligne : le contenu est encodé dans le QR lui-même. Il n'y a alors aucun serveur, aucun abonnement et aucune date d'expiration.",
      },
      {
        q: "Que devient le lien après 14 jours ?",
        a: "Le contenu est effacé de la base et le lien cesse de fonctionner. Seules des métadonnées techniques subsistent 30 jours de plus, puis sont purgées.",
      },
      {
        q: "Un QR déjà imprimé peut-il être mis à jour ?",
        a: "Non, un QR statique est figé. Pour changer le contenu d'un QR déjà collé quelque part, il faut le recréer et le remplacer.",
      },
    ],
    cta: { label: "Créer un QR hors ligne", href: "/creer?mode=offline&source=text" },
    demoQr: "https://oopsqr.onrender.com/creer?mode=offline&source=text",
  },
];

/** Balisage HowTo pour les pages qui sont un mode d'emploi. */
export function howToJsonLd(guide: Guide, siteUrl: string) {
  const steps = guide.sections
    .flatMap((section) => section.steps ?? [])
    .map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text,
    }));

  return {
    "@context": "https://schema.org",
    "@type": steps.length > 0 ? "HowTo" : "Article",
    name: guide.title,
    description: guide.metaDescription,
    inLanguage: "fr",
    step: steps.length > 0 ? steps : undefined,
  };
}

/** Balisage FAQ : chaque réponse est autonome, donc citable telle quelle. */
export function faqJsonLd(guide: Guide) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** Fil d'Ariane sur trois niveaux, comme les pages surprises. */
export function breadcrumbJsonLd(guide: Guide, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
      { "@type": "ListItem", position: 2, name: guide.title, item: `${siteUrl}/${guide.slug}` },
    ],
  };
}

export function guideBySlug(slug: string): Guide | null {
  return GUIDES.find((guide) => guide.slug === slug) ?? null;
}