import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, QrCode, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { buildQrSvg } from "@/lib/qr-render";
import { categoryMeta } from "@/components/category-meta";
import { AdSlot } from "@/components/AdSlot";
import { jsonLd, openGraph, twitterCard } from "@/lib/seo";

/**
 * Page dédiée à chaque surprise de la bibliothèque.
 *
 * C'est le principal gisement SEO du site : 20 contenus qui n'existaient que
 * sous forme de cartes sur une seule page, sans URL propre, sans titre ni
 * description dédiés. Chaque page devient une entrée indexable, partageable,
 * et reliée au reste du site.
 *
 * ISR : les surprises changent peu, mais l'admin peut en ajouter. `revalidate`
 * rafraîchit les pages à l'heure, et une nouvelle surprise est générée à la
 * demande (premier visiteur) sans rebuild.
 */
export const revalidate = 3600;
// Les surprises créées après le build sont générées à la demande.
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const surprises = await db.listSurprises();
    return surprises.map((surprise) => ({ id: surprise.id }));
  } catch {
    // Base injoignable au build : aucune page pré-générée, tout sera rendu
    // à la demande (ou servi depuis le cache) plutôt que de faire échouer
    // le build entier.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const surprise = await db.getSurprise(id);
  if (!surprise || !surprise.active) {
    return { title: "Surprise introuvable", robots: { index: false, follow: false } };
  }
  const title = `${surprise.title} — blague à cacher dans un QR code`;
  return {
    title,
    description: surprise.description,
    alternates: { canonical: `/bibliotheque/${surprise.id}` },
    openGraph: openGraph({
      title,
      description: surprise.description,
      url: `/bibliotheque/${surprise.id}`,
      type: "article",
    }),
    twitter: twitterCard({ title, description: surprise.description }),
  };
}

export default async function SurprisePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const surprise = await db.getSurprise(id);
  if (!surprise || !surprise.active) notFound();

  const { Icon, bg, fg, tint } = categoryMeta(surprise.category);
  const related = (await db.listSurprises()).filter(
    (item) => item.id !== surprise.id && item.category === surprise.category
  );
  const others = related.length > 0 ? related : (await db.listSurprises()).filter((i) => i.id !== surprise.id);

  // Le QR réel de la blague, affiché sur la page : prévisualise exactement ce
  // que la personne obtiendra, et donne à la page un contenu visuel propre.
  const qr = buildQrSvg({
    data: surprise.text,
    fg: "#17151F",
    bg: "#F7F5F0",
    dotStyle: "rounded",
    cornerStyle: "rounded",
    labelTop: "SCANNE-MOI",
    labelBottom: surprise.title.slice(0, 28).toUpperCase(),
    labelScale: 0.9,
    preferredLevel: "M",
  });

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://oopsqr.onrender.com").replace(/\/$/, "");
  const pageUrl = `${siteUrl}/bibliotheque/${surprise.id}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: surprise.title,
    description: surprise.description,
    inLanguage: "fr",
    mainEntityOfPage: pageUrl,
    author: { "@type": "Organization", name: "OOPSQR", url: siteUrl },
    publisher: { "@type": "Organization", name: "OOPSQR", url: siteUrl },
    articleSection: surprise.category,
    keywords: `${surprise.category.toLowerCase()}, qr code, blage, surprise`.replace(
      "blage",
      "blague"
    ),
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Bibliothèque", item: `${siteUrl}/bibliotheque` },
      { "@type": "ListItem", position: 3, name: surprise.title, item: pageUrl },
    ],
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 md:py-14">
      <nav className="text-xs font-semibold text-midnight/40" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-midnight">
          Accueil
        </Link>
        <span className="mx-2">/</span>
        <Link href="/bibliotheque" className="hover:text-midnight">
          Bibliothèque
        </Link>
        <span className="mx-2">/</span>
        <span className="text-midnight/70">{surprise.title}</span>
      </nav>

      <article className="mt-6">
        <div className="flex items-center gap-3">
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl"
            style={{ background: bg, color: fg }}
          >
            <Icon size={24} strokeWidth={2.2} />
          </span>
          <div>
            <p
              className="text-[0.62rem] font-bold uppercase tracking-wider"
              style={{ color: fg }}
            >
              {surprise.category}
            </p>
            <h1 className="mt-0.5 text-3xl md:text-4xl">{surprise.title}</h1>
          </div>
        </div>

        <p className="mt-4 text-base leading-relaxed text-midnight/60 md:text-lg">
          {surprise.description}
        </p>

        <div
          className="mt-6 rounded-3xl border p-6 md:p-8"
          style={{ borderColor: `${fg}22`, background: tint }}
        >
          <p className="text-[0.62rem] font-bold uppercase tracking-wider text-midnight/40">
            {surprise.emoji || "🎁"} Le message caché
          </p>
          <p className="mt-3 whitespace-pre-line font-display text-xl font-extrabold leading-snug text-midnight md:text-2xl">
            {surprise.text}
          </p>
          <p className="mt-4 text-xs text-midnight/45">
            Voici exactement ce que la personne lira en scannant le QR code
            ci-contre. Aucune inscription, aucun compte.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
          <div className="mx-auto w-full max-w-[260px]">
            {qr ? (
              <div className="qr-svg" dangerouslySetInnerHTML={{ __html: qr.svg }} />
            ) : (
              <p className="text-xs text-midnight/40">QR indisponible.</p>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl">Utiliser cette blague</h2>
            <p className="text-sm leading-relaxed text-midnight/60">
              Ce texte est prêt à l&apos;emploi : ouvre l&apos;éditeur, il est
              déjà rempli. Tu changes les couleurs, le format et tu télécharges
              ton QR en PNG, SVG ou PDF.
            </p>
            <Link
              href={`/creer?surprise=${encodeURIComponent(surprise.id)}`}
              className="btn btn-violet"
            >
              <Sparkles size={17} />
              Personnaliser et créer mon QR
              <ArrowRight size={17} />
            </Link>
            <p className="flex items-center gap-2 text-xs text-midnight/45">
              <QrCode size={15} />
              Mode hors ligne disponible : le message est alors encodé
              directement dans le QR, sans serveur.
            </p>
          </div>
        </div>
      </article>

      <section className="mt-14">
        <h2 className="text-2xl">
          {related.length > 0
            ? `Autres surprises « ${surprise.category} »`
            : "Autres surprises"}
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {others.slice(0, 6).map((item) => (
            <li key={item.id}>
              <Link
                href={`/bibliotheque/${item.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-midnight/10 bg-white px-4 py-3 text-sm font-semibold text-midnight transition hover:border-lime"
              >
                <span className="min-w-0 truncate">
                  {item.emoji} {item.title}
                </span>
                <ArrowRight size={15} className="shrink-0 text-midnight/35" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-12">
        <AdSlot variant="library" />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/bibliotheque" className="btn btn-secondary btn-sm">
          Toute la bibliothèque
        </Link>
        <Link href="/creer" className="btn btn-secondary btn-sm">
          Créer mon propre QR
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }}
      />
    </main>
  );
}