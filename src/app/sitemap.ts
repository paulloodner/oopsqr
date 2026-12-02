import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { MEMES } from "@/lib/memes";

// Le sitemap lit la base : il est donc revalidé plutôt que figé au build, pour
// qu'une surprise ajoutée depuis l'administration apparaisse sans rebuild.
export const revalidate = 3600;

/**
 * Date de dernière modification RÉDACTIONNELLE des pages fixes.
 *
 * Elle remplace l'ancien `new Date()` qui régénérait un horodatage identique
 *pour toutes les URL à chaque requête : un sitemap qui déclare « tout modifié
 * maintenant », en permanence, perd sa crédibilité auprès des crawlers.
 * À mettre à jour quand le contenu de ces pages change réellement.
 */
const STATIC_PAGES_UPDATED = new Date("2026-12-02T00:00:00.000Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );

  const fixed = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/creer", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/bibliotheque", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/mentions-legales", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/confidentialite", priority: 0.3, changeFrequency: "yearly" as const },
  ].map((page) => ({
    url: `${base}${page.path}`,
    lastModified: STATIC_PAGES_UPDATED,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  // Une page par surprise : c'est la surface indexable principale du site.
  let perSurprise: MetadataRoute.Sitemap = [];
  try {
    const surprises = await db.listSurprises();
    perSurprise = surprises.map((surprise) => ({
      url: `${base}/bibliotheque/${surprise.id}`,
      lastModified: new Date(surprise.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));
  } catch {
    // Une base injoignable ne doit pas casser le sitemap : les pages fixes
    // restent déclarées.
  }

  // Guides informationnels : ils capent les requêtes « comment faire… » et
  // alimentent la citation par les moteurs de réponse.
  const guides: MetadataRoute.Sitemap = GUIDES.map((guide) => ({
    url: `${base}/${guide.slug}`,
    lastModified: STATIC_PAGES_UPDATED,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // Pages mème : une URL par illustration. Elles sont indexables et portent
  // un Article + BreadcrumbList, donc elles doivent être déclarées ici —
  // sans cela, Google les découvre au hasard, via les liens, ou jamais.
  const memes: MetadataRoute.Sitemap = MEMES.map((meme) => ({
    url: `${base}/bibliotheque/m/${meme.id}`,
    lastModified: STATIC_PAGES_UPDATED,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...fixed, ...perSurprise, ...guides, ...memes];
}