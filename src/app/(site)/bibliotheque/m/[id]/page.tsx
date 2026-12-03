import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ArrowRight, Download, QrCode } from "lucide-react";
import { MEMES, memeById } from "@/lib/memes";
import { openGraph, twitterCard } from "@/lib/seo";
import { AdSlot } from "@/components/AdSlot";
import {
  QR_PAYLOAD_BUDGET,
  qrMinPrintWidthCm,
  qrVersionFromModules,
} from "@/lib/qr-image";

/**
 * Page d'une photo du catalogue.
 *
 * Le catalogue ne fournit plus de légende : chaque image est BRUTE, et c'est
 * l'utilisateur qui écrit ce qu'il veut dessus dans le créateur. La page ne
 * montre donc que la photo, son crédit, et son QR.
 *
 * Deux fichiers pour deux usages distincts :
 *  - l'image d'affichage (1080 px) est celle qu'on regarde, partage et
 *    télécharge ;
 *  - l'image du QR (≤ 2 196 octets) est ce qui voyage dans un QR standard
 *    UNIQUE, scannable hors ligne. À ce poids, une photo complète deviendrait
 *    illisible : c'est un recadrage serré sur le sujet. C'est une contrainte
 *    physique (la version 40 d'un QR porte 2 953 octets), pas un choix.
 *
 * Le QR est un FICHIER STATIQUE (`public/memes/qr-<id>.svg`) : un QR qui
 * porte une image atteint la version 40, dont le rendu inline pèserait plus
 * de 200 Ko de HTML par page.
 */

const QR_BUDGET = QR_PAYLOAD_BUDGET;

/**
 * Phrase unique dérivée du sujet. Elle alimente la balise description, le texte
 * alternatif et le JSON-LD — pas un paragraphe affiché à l'utilisateur, le
 * catalogue n'en fournit plus.
 */
function resume(meme: { title: string }): string {
  return `Photo de « ${meme.title} » à légender et à transformer en QR code.`;
}

export async function generateStaticParams() {
  return MEMES.map((meme) => ({ id: meme.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const meme = memeById(id);
  if (!meme) return { title: "Photo introuvable", robots: { index: false, follow: false } };
  const title = `${meme.title} — photo à légender`;
  // L'aperçu social montre la photo, pas le logo : partager une page sans son
  // image, c'est partager une coquille vide.
  const image = {
    url: meme.thumb,
    width: meme.thumbWidth,
    height: meme.thumbHeight,
    alt: meme.title,
  };
  return {
    title,
    description: resume(meme),
    alternates: { canonical: `/bibliotheque/m/${meme.id}` },
    openGraph: openGraph({
      title,
      description: resume(meme),
      url: `/bibliotheque/m/${meme.id}`,
      type: "article",
      image,
    }),
    twitter: twitterCard({ title, description: resume(meme), image: meme.thumb }),
  };
}

export default async function MemePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meme = memeById(id);
  if (!meme) notFound();

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://oopsqr.onrender.com").replace(/\/$/, "");

  // Lecture du fichier réel : c'est lui qui part dans le QR, pas une estimation.
  const qrImage = meme.qrImage ?? meme.image;
  const file = path.join(process.cwd(), "public", qrImage.replace(/^\//, ""));
  const bytes = await readFile(file);
  const mime = qrImage.endsWith(".webp") ? "image/webp" : "image/jpeg";
  const payload = `data:${mime};base64,${bytes.toString("base64")}`;

  // Le QR statique existe si `scripts/generate-meme-qrs.mjs` a été lancé. La
  // page ÉCHOUE plutôt que d'afficher un QR absent ou hors budget.
  const qrFile = `/memes/qr-${meme.id}.svg`;
  const qrPath = path.join(process.cwd(), "public", qrFile.replace(/^\//, ""));
  const qrSvg = await readFile(qrPath, "utf8").catch(() => null);

  // Version et largeur minimale d'impression : lues sur le QR RÉELLEMENT
  // produit (son viewBox), jamais devinées — l'encodeur peut découper le
  // payload en segments et le nombre de modules varie alors d'un cran.
  const viewBox = qrSvg?.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  // 4 modules de zone de silence de chaque côté + 6 modules de marge.
  const modules = viewBox ? Math.round(Number(viewBox[1])) - 14 : 0;
  const version = qrVersionFromModules(modules);
  const minWidthCm = qrMinPrintWidthCm(modules);

  const others = MEMES.filter((item) => item.id !== meme.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <nav className="text-xs font-semibold text-midnight/40" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-midnight">Accueil</Link>
        <span className="mx-2">/</span>
        <Link href="/bibliotheque" className="hover:text-midnight">Bibliothèque</Link>
        <span className="mx-2">/</span>
        <span className="text-midnight/70">{meme.title}</span>
      </nav>

      <article className="mt-6">
        <p className="font-display text-[0.62rem] font-bold uppercase tracking-wider text-violet-deep">
          Photo libre de droits
        </p>
        <h1 className="mt-1 text-3xl md:text-4xl">{meme.title}</h1>

        {/* La photo, affichée en grand : brute, sans aucun texte imposé. */}
        <div className="mt-6 overflow-hidden rounded-3xl border-4 border-midnight/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meme.image}
            alt={meme.title}
            width={meme.width}
            height={meme.height}
            className="w-full bg-white"
          />
        </div>

        <p className="mt-3 text-xs leading-relaxed text-midnight/45">
          Image libre de droits ({meme.license}) — {meme.credit},{" "}
          <a
            href={meme.source}
            rel="noopener nofollow"
            target="_blank"
            className="underline hover:text-midnight"
          >
            source
          </a>
          .
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href={meme.image}
            download={`meme-${meme.id}.webp`}
            className="btn btn-secondary btn-sm"
          >
            <Download size={14} />
            Télécharger la photo
          </a>
          <Link href={`/creer?meme=${meme.id}`} className="btn btn-primary btn-sm">
            <QrCode size={14} />
            Écrire ma légende
          </Link>
        </div>

        <section className="mt-8 rounded-3xl border border-midnight/10 bg-white p-6">
          <h2 className="text-xl">Le QR de cette photo</h2>
          {qrSvg && payload.length <= QR_BUDGET ? (
            <>
              <div className="qr-svg mx-auto mt-4 max-w-[320px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrFile}
                  alt={`QR code contenant la photo « ${meme.title} »`}
                  width={viewBox ? Math.round(Number(viewBox[1])) : 191}
                  height={viewBox ? Math.round(Number(viewBox[2])) : 204}
                  className="h-auto w-full"
                />
              </div>
              <p className="mt-3 text-xs text-midnight/50">
                Un seul QR standard · {bytes.length} octets d&apos;image ·{" "}
                {payload.length} / {QR_BUDGET} caractères. Version {version} (
                {modules} modules) : pour être scanné, il faut l&apos;imprimer ou
                l&apos;afficher sur au moins <strong>{minWidthCm} cm</strong> de large.
                Un téléphone ne peut pas le lire dans un aperçu à l&apos;écran.
                L&apos;image du QR est un recadrage serré — la version nette est
                celle du haut de page.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href={qrFile} download={`qr-meme-${meme.id}.svg`} className="btn btn-secondary btn-sm">
                  <Download size={14} />
                  Télécharger le QR (SVG)
                </a>
                <a href={qrImage} download={`qr-meme-${meme.id}.jpg`} className="btn btn-secondary btn-sm">
                  <Download size={14} />
                  L&apos;image du QR ({(bytes.length / 1024).toFixed(1)} Ko)
                </a>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-rose" role="alert">
              {payload.length > QR_BUDGET
                ? `Cette image dépasse le budget d'un QR unique (${payload.length} / ${QR_BUDGET}). Relance npm run memes.`
                : "Le QR de cette photo n'est pas encore généré. Relance npm run memes."}
            </p>
          )}
        </section>

        <section className="mt-8 flex flex-col items-start gap-3 rounded-3xl bg-midnight p-6 text-cream md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl text-cream">Écris ta légende</h2>
            <p className="mt-1 text-sm text-cream/60">
              Ajoute ton texte, tes couleurs, ton logo, puis télécharge.
            </p>
          </div>
          <Link href={`/creer?meme=${meme.id}`} className="btn btn-primary shrink-0">
            <QrCode size={17} />
            Personnaliser
            <ArrowRight size={17} />
          </Link>
        </section>

        {others.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl">Autres photos</h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {others.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/bibliotheque/m/${item.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-midnight/10 bg-white p-3 transition hover:border-lime"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumb ?? item.image}
                      alt=""
                      width={item.thumbWidth ?? 48}
                      height={item.thumbHeight ?? 48}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-12 rounded-xl"
                    />
                    <span className="min-w-0">
                      <strong className="block truncate text-sm">{item.title}</strong>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10">
          <AdSlot variant="library" />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/bibliotheque" className="btn btn-secondary btn-sm">
            Tout le catalogue
          </Link>
        </div>
      </article>      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: meme.title,
            // Le catalogue n'a plus de description : le champ reprend celle des
            // métadonnées, dérivée du sujet, pour rester valide côté schema.org.
            description: resume(meme),
            inLanguage: "fr",
            mainEntityOfPage: `${siteUrl}/bibliotheque/m/${meme.id}`,
            image: `${siteUrl}${meme.image}`,
            author: { "@type": "Organization", name: "OOPSQR", url: siteUrl },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
              { "@type": "ListItem", position: 2, name: "Bibliothèque", item: `${siteUrl}/bibliotheque` },
              { "@type": "ListItem", position: 3, name: meme.title, item: `${siteUrl}/bibliotheque/m/${meme.id}` },
            ],
          }),
        }}
      />
    </main>
  );
}