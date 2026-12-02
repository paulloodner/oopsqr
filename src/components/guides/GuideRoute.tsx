import type { Metadata } from "next";
import { GuideBody } from "@/components/GuideBody";
import {
  GUIDES,
  breadcrumbJsonLd,
  faqJsonLd,
  guideBySlug,
  howToJsonLd,
  type Guide,
} from "@/lib/guides";
import { openGraph, twitterCard } from "@/lib/seo";

/**
 * Modèle commun aux pages de guide. Chaque guide a son fichier de route, mais
 * métadonnées, balisage et rendu vivent ici : ajouter un guide = une entrée
 * dans `lib/guides.ts` plus un fichier de route de trois lignes.
 */
export function guideMetadata(guide: Guide): Metadata {
  const title = guide.titleTag;
  return {
    title,
    description: guide.metaDescription,
    alternates: { canonical: `/${guide.slug}` },
    openGraph: openGraph({
      title,
      description: guide.metaDescription,
      url: `/${guide.slug}`,
    }),
    twitter: twitterCard({ title, description: guide.metaDescription }),
  };
}

export function GuideRoute({ slug }: { slug: string }) {
  const guide = guideBySlug(slug);
  if (!guide) return null;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://oopsqr.onrender.com").replace(/\/$/, "");
  const related = GUIDES.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <>
      <GuideBody guide={guide} related={related} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd(guide, siteUrl)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(guide)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(guide, siteUrl)) }}
      />
    </>
  );
}