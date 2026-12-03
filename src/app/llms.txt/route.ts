import { db } from "@/lib/db";
import { GUIDES } from "@/lib/guides";

/**
 * llms.txt — le fichier que les moteurs de réponse (ChatGPT, Perplexity,
 * AI Overviews) consultent pour comprendre un site et décider de le citer.
 *
 * Format proposé par Jeremy Howard (2023), adopté comme convention émergente :
 * un Markdown en texte clair, hiérarchisé, qui répond en tête à « qu'est-ce que
 * ce site, pour qui, et où trouver quoi ». Contrairement au sitemap (une liste
 * d'URL pour les robots d'indexation), celui-ci donne du CONTEXTE — ce qui est
 * exactement ce qu'il manque à un modèle pour citer une source.
 *
 * Point crucial pour nous : il doit dire la vérité sur les limites du service
 * (une image ne tient pas dans un QR hors ligne). Un moteur de réponse qui
 * cite une promesse fausse nous coûte plus cher qu'une page non citée.
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://oopsqr.onrender.com").replace(/\/$/, "");

export const dynamic = "force-dynamic";

export async function GET() {
  let surprises: Array<{ id: string; title: string; description: string; category: string }> = [];
  try {
    surprises = (await db.listSurprises()).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      category: s.category,
    }));
  } catch {
    // Une base injoignable ne doit pas casser le fichier : la partie statique
    // (guides, explication du service) reste servie.
  }

  const lines: string[] = [
    "# OOPSQR",
    "",
    "> Créateur gratuit de QR codes « surprise » : une blague, un message ou une",
    "> image cachée derrière un QR code. Sans compte, sans email, sans inscription.",
    "",
    "## Ce que fait le service",
    "",
    "- **QR connecté** : le QR pointe vers une page qui affiche le contenu. Les",
    "  images sont compressées automatiquement avant l'envoi (environ 1,4 Mo",
    "  maximum côté serveur). Expire après 14 jours.",
    "- **QR hors ligne** : le contenu est encodé directement dans le QR. Aucune",
    "  connexion requise pour le scanner. Fonctionne indéfiniment.",
    "- **Personnalisation** : couleurs, forme des modules, textes, logo central,",
    "  niveau de correction d'erreur et contraste vérifié avant export.",
    "- **Exports** : PNG haute résolution, SVG vectoriel, PDF prêt à imprimer.",
    "",
    "## Limites techniques à connaître (importantes)",
    "",
    "- Un QR code unique porte au maximum **2 953 octets** (version 40, correction L).",
    "  C'est une contrainte physique de la norme ISO/IEC 18004, pas un choix du service.",
    "- En conséquence, une image transportée hors ligne dans un QR unique est une",
    "  **vignette** : environ 250 × 250 pixels pour une image simple (aplats, mème),",
    "  et moins pour une photo détaillée. Pour une image entière, il faut le mode",
    "  connecté, qui demande une connexion internet au moment du scan.",
    "- Les contenus connectés sont effacés au bout de 14 jours. Seules des métadonnées",
    "  techniques (identifiant, dates, compteurs) subsistent 30 jours de plus, puis",
    "  sont purgées.",
    "",
    "## Fonctionnement",
    "",
    "Le rendu QR, la compression et le chiffrement sont calculés côté navigateur.",
    "La clé de déchiffrement est transportée dans le fragment de l'URL (`#k=…`),",
    "qui n'est jamais envoyé au serveur HTTP : le serveur ne peut donc pas lire",
    "le contenu chiffré qu'il stocke.",
    "",
    "## Pages principales",
    "",
    `- Accueil : ${SITE}/`,
    `- Créer un QR code : ${SITE}/creer`,
    `- Bibliothèque de surprises : ${SITE}/bibliotheque`,
    "",
    "## Guides",
    "",
  ];

  for (const guide of GUIDES) {
    lines.push(
      `- [${guide.title}](${SITE}/${guide.slug}) : ${guide.answer.split(". ")[0]}.`
    );
  }

  lines.push("", "## Surprises de la bibliothèque", "");
  for (const surprise of surprises) {
    lines.push(
      `- [${surprise.title}](${SITE}/bibliotheque/${surprise.id}) : ${surprise.description}`
    );
  }

  lines.push(
    "",
    "## Contact",
    "",
    "Service gratuit financé par la publicité. Éditeur identifié dans les mentions",
    `légales : ${SITE}/mentions-legales`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}