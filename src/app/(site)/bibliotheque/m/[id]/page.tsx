import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ArrowRight, QrCode } from "lucide-react";
import { buildQrSvg } from "@/lib/qr-render";
import { MEMES, memeById } from "@/lib/memes";
import { openGraph, twitterCard } from "@/lib/seo";
import { AdSlot } from "@/components/AdSlot";

/**
 * Page dédiée à un mème illustré.
 *
 * Le point technique : l'image est transportée dans UN SEUL QR standard, en
 * `data:` URL. Le fichier est déjà réglé par `scripts/tune-memes.mjs` pour
 * tenir dans le budget du QR (2 196 octets d'image) — la page ÉCHOUE
 * explicitement si ce n'est plus le cas, plutôt que de produire un QR illisible.
 */

const QR_BUDGET = 2953;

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
  if (!meme) return { title: "Mème introuvable", robots: { index: false, follow: false } };
  const title = `${meme.title} — mème QR code à scanner`;
  return {
    title,
    description: meme.description,
    alternates: { canonical: `/bibliotheque/m/${meme.id}` },
    openGraph: openGraph({
      title,
      description: meme.description,
      url: `/bibliotheque/m/${meme.id}`,
      type: "article",
    }),
    twitter: twitterCard({ title, description: meme.description }),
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
  const file = path.join(process.cwd(), "public", meme.image.replace(/^\//, ""));
  const bytes = await readFile(file);
  const mime = meme.image.endsWith(".webp") ? "image/webp" : "image/png";
  const payload = `data:${mime};base64,${bytes.toString("base64")}`;

  const qr =
    payload.length <= QR_BUDGET
      ? buildQrSvg({
          data: payload,
          fg: "#17151F",
          bg: "#F7F5F0",
          dotStyle: "square",
          cornerStyle: "square",
          labelTop: meme.topCaption.slice(0, 40).toUpperCase(),
          labelBottom: meme.bottomCaption.slice(0, 40).toUpperCase(),
          labelScale: 0.85,
          preferredLevel: "L",
        })
      : null;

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
        <p className="text-[0.62rem] font-bold uppercase tracking-wider text-violet-deep">
          Mème · {meme.ton}
        </p>
        <h1 className="mt-1 text-3xl md:text-4xl">{meme.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-midnight/60">{meme.description}</p>

        {/* L'image, affichée en grand : c'est elle qui part dans le QR. */}
        <div className="mt-6 overflow-hidden rounded-3xl border-4 border-midnight/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meme.image}
            alt={meme.description}
            width={bytes.length > 0 ? 256 : 256}
            height={256}
            className="w-full bg-white"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-midnight px-4 py-3 text-center">
            <p className="text-[0.6rem] uppercase tracking-wider text-cream/45">Haut</p>
            <p className="font-display text-sm font-extrabold text-cream">{meme.topCaption}</p>
          </div>
          <div className="rounded-2xl bg-midnight px-4 py-3 text-center">
            <p className="text-[0.6rem] uppercase tracking-wider text-cream/45">Bas</p>
            <p className="font-display text-sm font-extrabold text-cream">{meme.bottomCaption}</p>
          </div>
        </div>

        <section className="mt-8 rounded-3xl border border-midnight/10 bg-white p-6">
          <h2 className="text-xl">Le QR de ce mème</h2>
          {qr ? (
            <>
              <div className="qr-svg mx-auto mt-4 max-w-[260px]" dangerouslySetInnerHTML={{ __html: qr.svg }} />
              <p className="mt-3 text-xs text-midnight/50">
                Un seul QR standard · {bytes.length} octets d&apos;image ·{" "}
                {payload.length} / {QR_BUDGET} caractères. Scannable hors ligne avec
                une application qui affiche les images.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-rose" role="alert">
              Cette image dépasse le budget d&apos;un QR unique ({payload.length} /
              {QR_BUDGET}). Relance <code>node scripts/tune-memes.mjs</code>.
            </p>
          )}
        </section>

        <section className="mt-8 flex flex-col items-start gap-3 rounded-3xl bg-midnight p-6 text-cream md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl text-cream">Utiliser ce mème</h2>
            <p className="mt-1 text-sm text-cream/60">
              Change les légendes, les couleurs, ajoute un logo.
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
            <h2 className="text-xl">Autres mèmes</h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {others.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/bibliotheque/m/${item.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-midnight/10 bg-white p-3 transition hover:border-lime"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
                    <span className="min-w-0">
                      <strong className="block truncate text-sm">{item.title}</strong>
                      <small className="text-xs text-midnight/45">{item.ton}</small>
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
            Toute la bibliothèque
          </Link>
        </div>
      </article>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: meme.title,
            description: meme.description,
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