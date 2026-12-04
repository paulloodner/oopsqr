import Link from "next/link";
import { ArrowRight, QrCode } from "lucide-react";
import { buildQrSvg } from "@/lib/qr-render";
import type { Guide } from "@/lib/guides";
import { AdSlot } from "@/components/AdSlot";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

/**
 * Rend un guide informationnel.
 *
 * La structure est délibérément rigide parce qu'elle sert deux lecteurs :
 * l'humain (réponse directe en tête, étapes, FAQ) et le moteur de réponse, qui
 * cite une page quand la réponse à sa question tient dans un bloc net et
 * autonome. Pas de remplissage, pas de détour.
 */
export function GuideBody({ guide, related }: { guide: Guide; related: Guide[] }) {
  const qr = buildQrSvg({
    data: guide.demoQr,
    fg: "#17151F",
    bg: "#F7F5F0",
    dotStyle: "rounded",
    cornerStyle: "rounded",
    labelTop: "SCANNE-MOI",
    labelBottom: "ESSAIE",
    labelScale: 0.9,
    preferredLevel: "M",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <nav className="text-xs font-semibold text-midnight/40" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-midnight">
          Accueil
        </Link>
        <span className="mx-2">/</span>
        <span className="text-midnight/70">{guide.title}</span>
      </nav>

      <article>
        <h1 className="mt-5 text-3xl md:text-4xl">{guide.title}</h1>

        {/* Réponse directe : ce bloc doit se suffire à lui-même, car c'est lui
            qui sera cité par un moteur de réponse. */}
        <p className="mt-4 border-l-4 border-lime bg-lime/10 px-4 py-3 text-base font-semibold leading-relaxed text-midnight md:text-lg">
          {guide.answer}
        </p>

        {guide.sections.map((section, index) => (
          <ScrollReveal key={section.heading} effect="up" className="mt-9 block">
            <section>
              <h2 className="text-2xl">{section.heading}</h2>
              {section.paragraphs.map((paragraph, p) => (
                <p key={p} className="mt-3 text-base leading-relaxed text-midnight/65">
                  {paragraph}
                </p>
              ))}
              {section.steps && (
                <ul className="mt-3 space-y-2">
                  {section.steps.map((step, s) => (
                    <li key={step} className="flex gap-3 text-sm text-midnight/70">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-violet-deep text-[0.7rem] font-bold text-cream">
                        {index === 0 ? s + 1 : "•"}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </ScrollReveal>
        ))}

        {/* Démonstration réelle : le QR fonctionne, on peut le scanner. */}
        {qr && (
          <section className="mt-10 rounded-3xl border border-midnight/10 bg-white p-6 text-center">
            <p className="text-[0.62rem] font-bold uppercase tracking-wider text-midnight/40">
              Démonstration — scannable
            </p>
            <div className="qr-svg mx-auto mt-3 max-w-[240px]" dangerouslySetInnerHTML={{ __html: qr.svg }} />
            <p className="mt-3 text-xs text-midnight/45">
              Un QR créé sur cette page, en quelques secondes.
            </p>
          </section>
        )}

        <section className="mt-10">
          <h2 className="text-2xl">Questions fréquentes</h2>
          <div className="mt-4 space-y-3">
            {guide.faq.map((item) => (
              <details key={item.q} className="faq-card">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 flex flex-col items-start gap-3 rounded-3xl bg-midnight p-6 text-cream md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl text-cream">Passe à la pratique</h2>
            <p className="mt-1 text-sm text-cream/60">
              Deux minutes, sans compte, dès maintenant.
            </p>
          </div>
          <Link href={guide.cta.href} className="btn btn-primary shrink-0">
            <QrCode size={17} />
            {guide.cta.label}
            <ArrowRight size={17} />
          </Link>
        </section>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl">À lire aussi</h2>
            <ul className="mt-3 space-y-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/${item.slug}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-midnight/10 bg-white px-4 py-3 text-sm font-semibold text-midnight transition hover:border-lime"
                  >
                    <span className="min-w-0 truncate">{item.title}</span>
                    <ArrowRight size={15} className="shrink-0 text-midnight/35" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10">
          <AdSlot variant="library" />
        </div>
      </article>
    </main>
  );
}