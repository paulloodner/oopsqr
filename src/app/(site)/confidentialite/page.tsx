import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";
import { METADATA_RETENTION_DAYS } from "@/lib/retention";
import { openGraph, twitterCard } from "@/lib/seo";

const TITLE = "Confidentialité";
const DESCRIPTION =
  "Comment OOPSQR limite la collecte de données : pas de compte, contenus effacés à 14 jours, publicité chargée au premier affichage.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/confidentialite" },
  openGraph: openGraph({ title: TITLE, description: DESCRIPTION, url: "/confidentialite" }),
  twitter: twitterCard({ title: TITLE, description: DESCRIPTION }),
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-violet-deep">
        Vie privée
      </p>
      <h1 className="mt-2 text-4xl md:text-5xl">Confidentialité</h1>
      <p className="mt-3 text-sm text-midnight/45">Dernière mise à jour : novembre 2026</p>

      <div className="mt-8 space-y-7 text-sm leading-relaxed text-midnight/70">
        <section>
          <h2 className="text-xl text-midnight">Le principe : collecter le minimum</h2>
          <p className="mt-2">
            Créer un QR code ne demande ni compte, ni email, ni numéro de téléphone.
            Nous ne cherchons pas à identifier les personnes qui scannent. Les
            statistiques affichées sont anonymisées (nombre de scans, téléchargements
            et créations).
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Contenus et conservation</h2>
          <p className="mt-2">
            Les contenus connectés (texte, emoji, légende, image) sont stockés sur
            notre infrastructure cloud pendant <strong>14 jours</strong>. À l&apos;expiration,
            le contenu (texte, emoji, légende, image) est <strong>physiquement effacé
            de la base de données</strong> et le lien de révélation devient invalide.
            Seules les métadonnées techniques nécessaires à la gestion (identifiant,
            dates, compteurs) peuvent être conservées jusqu&apos;à{" "}
            {METADATA_RETENTION_DAYS} jours après expiration, puis purgées. La purge est déclenchée par l&apos;activité du
            site (au moins une fois par 24 h) et peut aussi être lancée manuellement
            depuis l&apos;espace d&apos;administration.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Données techniques</h2>
          <p className="mt-2">
            Pour lutter contre les abus, un identifiant technique dérivé de
            l&apos;adresse IP (haché et tronqué) peut être utilisé de façon temporaire
            pour limiter le nombre de créations. Aucune adresse IP brute n&apos;est
            enregistrée dans la base de contenus. Aucune donnée n&apos;est revendue.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Publicité</h2>
          <p className="mt-2">
            OOPSQR est gratuit et financé par la publicité. Les emplacements sont
            discrets, placés <strong>après le contenu utile</strong> (la surprise
            reste le cœur de la page) et clairement identifiés « Publicité ». Ils
            ne demandent aucune donnée de ta part : pas de compte, pas d&apos;email,
            et OOPSQR ne transmet aucune information personnelle à la régie.
          </p>
          <p className="mt-2">
            <strong>Le script publicitaire est chargé dès l&apos;affichage de la
            page</strong>, sans écran de consentement préalable. Le fournisseur
            publicitaire (Monetag) peut donc déposer ses propres cookies ou
            identifiants pour mesurer et cibler les annonces, comme tout réseau
            publicitaire. Ces données sont sous sa responsabilité : tu peux les
            limiter depuis les réglages de confidentialité de ton navigateur ou un
            bloqueur de publicités. Aucune pub n&apos;apparaît avant la révélation
            et aucune fenêtre intrusive n&apos;est utilisée.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Cookies et stockage local : la liste exacte</h2>
          <p className="mt-2">
            Aucun cookie n&apos;est nécessaire pour utiliser OOPSQR : créer un QR
            code, l&apos;exporter ou le partager ne demande aucune connexion. Voici
            néanmoins l&apos;inventaire complet de ce qui est déposé dans votre
            navigateur.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-midnight/15 text-[0.68rem] uppercase tracking-[0.12em] text-midnight/45">
                  <th className="py-2 pr-3 font-semibold">Nom</th>
                  <th className="py-2 pr-3 font-semibold">Déposé par</th>
                  <th className="py-2 pr-3 font-semibold">Durée</th>
                  <th className="py-2 font-semibold">Finalité</th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b border-midnight/8">
                  <td className="py-2 pr-3 font-mono text-[0.7rem] text-midnight">oopsqr_admin</td>
                  <td className="py-2 pr-3">OOPSQR</td>
                  <td className="py-2 pr-3">12 heures</td>
                  <td className="py-2">
                    Session du back-office. <code>httpOnly</code>,{" "}
                    <code>SameSite=Lax</code>, <code>Secure</code> : inaccessible
                    au JavaScript de la page. Les visiteurs du site public n&apos;ont
                    jamais ce cookie.
                  </td>
                </tr>
                <tr className="border-b border-midnight/8">
                  <td className="py-2 pr-3 font-mono text-[0.7rem] text-midnight">
                    oopsqr-ad-notice
                    <br />
                    <span className="text-midnight/45">(stockage local)</span>
                  </td>
                  <td className="py-2 pr-3">OOPSQR</td>
                  <td className="py-2 pr-3">Jusqu&apos;au vidage du navigateur</td>
                  <td className="py-2">
                    Mémorise la fermeture du bandeau d&apos;information sur la
                    publicité. Aucun identifiant, aucune donnée personnelle.
                  </td>
                </tr>
                <tr className="border-b border-midnight/8">
                  <td className="py-2 pr-3 font-mono text-[0.7rem] text-midnight">
                    oopsqr-consent
                    <br />
                    <span className="text-midnight/45">(stockage local)</span>
                  </td>
                  <td className="py-2 pr-3">Régie (Monetag)</td>
                  <td className="py-2 pr-3">Jusqu&apos;au vidage du navigateur</td>
                  <td className="py-2">
                    Mémorisation de l&apos;information publicitaire servie par la
                    régie, afin de ne pas la renvoyer à chaque visite.
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-mono text-[0.7rem] text-midnight">
                    identifiants aléatoires
                    <br />
                    <span className="text-midnight/45">(ex. vrk…, dom3…)</span>
                  </td>
                  <td className="py-2 pr-3">Régie (Monetag)</td>
                  <td className="py-2 pr-3">Variable (quelques jours à semaines)</td>
                  <td className="py-2">
                    Limitation de fréquence des annonces, mesure des impressions et
                    attribution des clics. Ils ne permettent pas de te reconnaître
                    personally et sont gérés par la régie.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3">
            Tu peux supprimer ces cookies à tout moment depuis les réglages de
            confidentialité de ton navigateur (ou avec un bloqueur de
            publicités). Le site reste pleinement utilisable ; seuls les
            emplacements publicitaires resteront vides.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Sécurité et signalements</h2>
          <p className="mt-2">
            Les fichiers importés sont contrôlés (format, type réel, taille) et les
            textes assainis. Les contenus manifestement abusifs peuvent être retirés
            après signalement. Un lien de signalement est présent sur chaque page de
            révélation.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Hébergement, base de données et régie</h2>
          <p className="mt-2">
            Le service s&apos;appuie sur des prestataires techniques situés hors
            de l&apos;Union européenne (États-Unis, et la régie publicitaire dont
            l&apos;entité n&apos;est pas publiée), ce qui peut impliquer un
            transfert de données hors UE. Le script publicitaire est contacté
            dès le premier affichage de la page, sans consentement préalable :
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {LEGAL.partners.map((partner) => (
              <li key={partner.id}>
                <strong>{partner.name}</strong> — {partner.role}.{" "}
                <a className="underline" href={partner.website} rel="noreferrer">
                  {partner.website.replace(/^https?:\/\//, "")}
                </a>{" "}
                — {partner.address}.
              </li>
            ))}
          </ul>
          <p className="mt-2">
            OOPSQR ne transmet aucune donnée personnelle à la régie publicitaire :
            le partenaire dépose lui-même ses propres cookies dans votre
            navigateur, au chargement de la page. Les contenus connectés ne sont
            visibles que par les personnes disposant du lien correspondant.
          </p>
        </section>

        <section>
          <h2 className="text-xl text-midnight">Tes droits</h2>
          <p className="mt-2">
            Les contenus n&apos;étant liés à aucune identité, nous ne pouvons pas
            retrouver une création à partir d&apos;une personne. Pour toute question
            relative aux données personnelles :{" "}
            <a className="underline" href={`mailto:${LEGAL.contactEmail}`}>
              {LEGAL.contactEmail}
            </a>
            .
          </p>
        </section>
      </div>

      <div className="mt-10 flex gap-3">
        <Link href="/mentions-legales" className="btn btn-secondary btn-sm">
          Mentions légales
        </Link>
        <Link href="/creer" className="btn btn-primary btn-sm">
          Créer un QR
        </Link>
      </div>
    </main>
  );
}
