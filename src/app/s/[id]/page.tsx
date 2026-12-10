import Link from "next/link";
import { Ghost } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { ENCRYPTED_MIME } from "@/lib/types";
import { safeColor } from "@/lib/qr-render";
import { rateKey } from "@/lib/request";
import { METADATA_RETENTION_DAYS } from "@/lib/retention";
import { AdSlot } from "@/components/AdSlot";
import { EncryptedImage } from "@/components/EncryptedImage";
import { ReportButton } from "@/components/ReportButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const creation = await db.getCreationMeta(id);
  if (!creation || creation.status !== "active") {
    return { title: "Surprise", robots: { index: false, follow: false } };
  }
  return {
    title: "Une surprise t'attend",
    description: "Une surprise créée avec OOPSQR, à ouvrir dans le navigateur.",
    robots: { index: false, follow: false },
    // Le layout déclare un canonical « / » : sans cet annulation, la page de
    // révélation pointerait vers la page d'accueil, ce qui est faux. Elle est
    // noindex de toute façon, mais un canonical trompeur reste un piège.
    alternates: { canonical: null },
  };
}

export default async function RevealPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const creation = await db.getCreationMeta(id);
  if (!creation) notFound();

  const expired =
    creation.status !== "active" ||
    new Date(creation.expiresAt).getTime() <= Date.now();

  if (expired) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16 text-center">
        <Ghost size={56} className="text-midnight/30" aria-hidden />
        <h1 className="mt-4 text-4xl md:text-5xl">Cette surprise a disparu.</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-midnight/65">
          Le contenu de cette surprise a été physiquement effacé au bout de
          14 jours : le lien ne fonctionne plus. Ne restent que des compteurs de
          statistiques, supprimés {METADATA_RETENTION_DAYS} jours plus tard.
        </p>
        <Link href="/creer" className="btn btn-primary mt-6">
          Créer un nouveau QR code
        </Link>
        <Link href="/" className="mt-3 text-xs font-semibold text-midnight/65 hover:text-midnight">
          Retour à l&apos;accueil
        </Link>
      </main>
    );
  }

  // Compteur de vues borné par IP (300/heure) : c'était le seul chemin
  // d'écriture sans limite. Sans ce garde-fou, un seul lien martelé en boucle
  // gonflerait le compteur affiché et consommerait le quota de la base.
  // Le seuil reste largement au-dessus d'un usage réel (plusieurs personnes
  // peuvent scanner le même QR derrière une même adresse publique).
  const viewRequest = new Request("https://oopsqr.local/", {
    headers: new Headers(await headers()),
  });
  const counted = await db.checkRateLimit(rateKey(viewRequest, "view"), 300, 60 * 60 * 1000);
  if (counted.allowed) await db.incrementView(creation.id);

  const fg = safeColor(creation.fg, "#17151F");
  const bg = safeColor(creation.bg, "#F7F5F0");

  return (
    <main
      className="flex min-h-screen flex-col"
      style={{ background: bg, color: fg }}
    >
      <header className="flex items-center justify-between px-5 py-4">
        <Link
          href="/"
          className="brand text-xl"
          style={{ color: fg }}
          aria-label="OOPSQR"
        >
          <img src="/brand/icon-96.png" alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-md" />
          <span>
            OOPS<span style={{ color: "#5B21B6" }}>QR</span>
          </span>
        </Link>
        <span
          className="rounded-full border px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em]"
          style={{ borderColor: `${fg}33`, color: `${fg}99` }}
        >
          Surprise révélée
        </span>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div
            className="rounded-[2rem] bg-white p-6 text-center shadow-[0_28px_80px_-30px_rgba(23,21,31,0.55)] md:p-10"
            style={{ border: `4px solid ${fg}` }}
          >
            {creation.type === "text" ? (
              <>
                <div className="reveal-emoji" aria-hidden>
                  {creation.emoji || "🎁"}
                </div>
                {/* Le texte révélé EST le titre de la page : sans H1, la page
                    n'a aucun titre pour les lecteurs d'écran ni pour Google. */}
                <h1
                  className="mt-4 whitespace-pre-wrap break-words font-display text-2xl font-extrabold leading-snug md:text-4xl"
                  style={{ color: "#17151F" }}
                >
                  {creation.text}
                </h1>
              </>
            ) : (
              <>
                {creation.hasImage ? (
                  creation.imageMime === ENCRYPTED_MIME ? (
                    // Image chiffrée localement : le déchiffrement se fait sur
                    // l'appareil, avec la clé portée par le fragment de l'URL.
                    <EncryptedImage id={creation.id} />
                  ) : (
                    <img
                      src={`/api/media/${creation.id}`}
                      // Dimensions intrinsèques : le ratio 1:1 est réservé avant le
                      // chargement (pas de décalage de mise en page). Les images
                      // sont générées en 1200×1200 ; `sizes` limite le téléchargement
                      // à la largeur réellement affichée. Une seule déclinaison
                      // existe aujourd'hui, d'où un srcSet à un seul candidat.
                      srcSet={`/api/media/${creation.id} 1200w`}
                      sizes="(max-width: 640px) 90vw, 32rem"
                      width={1200}
                      height={1200}
                      decoding="async"
                      alt={creation.caption ?? "Surprise"}
                      className="mx-auto w-full rounded-2xl object-contain"
                    />
                  )
                ) : (
                  <p className="py-16 text-midnight/65">Image indisponible.</p>
                )}
                {creation.caption ? (
                  <h1
                    className="mt-4 font-display text-xl font-extrabold"
                    style={{ color: "#17151F" }}
                  >
                    {creation.caption}
                  </h1>
                ) : (
                  <h1 className="sr-only">Surprise révélée</h1>
                )}
              </>
            )}
          </div>

          <p className="mt-4 text-center text-xs" style={{ color: `${fg}80` }}>
            Scanné {counted.allowed ? creation.views + 1 : creation.views} fois · disparaît le{" "}
            {new Intl.DateTimeFormat("fr-FR", {
              day: "numeric",
              month: "long",
            }).format(new Date(creation.expiresAt))}
          </p>

          <div className="mt-6 flex flex-col items-center gap-3">
            <Link
              href="/creer"
              className="btn btn-primary w-full max-w-xs"
              style={{ boxShadow: "4px 4px 0 rgba(23,21,31,0.25)" }}
            >
              Créer le mien
            </Link>
            <ReportButton id={creation.id} color={fg} />
          </div>

          {/* Publicité après le contenu utile (la surprise) et après l'appel à
              l'action principal : elle ne précède jamais la valeur et n'est pas
              collée au bouton « Créer le mien ». */}
          <div className="mt-10">
            <AdSlot variant="reveal" />
          </div>

          <p className="mt-2 text-center text-[0.68rem]" style={{ color: `${fg}66` }}>
            OOPSQR · gratuit, sans compte · aucune publicité avant la surprise
          </p>
        </div>
      </div>
    </main>
  );
}
