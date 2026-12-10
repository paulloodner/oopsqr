"use client";

import Link from "next/link";
import { ArrowRight, Image as ImageIcon } from "lucide-react";
import { MEMES } from "@/lib/memes";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

/**
 * Mise en avant des photos en tête de bibliothèque.
 *
 * Pourquoi en tête : ce sont les seuls contenus de la bibliothèque qui
 * contiennent une image. Tout le reste est du texte — et la promesse du service
 * (« une blague, un message ou une IMAGE ») n'était tenue que pour le mode
 * connecté.
 *
 * Aucune légende n'est proposée : la photo est brute, c'est l'utilisateur qui
 * écrit ce qu'il veut dans le créateur.
 */
export function MemeShowcase() {
  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-violet-deep">
            <ImageIcon size={13} className="mr-1 inline" />
            Photos à légender
          </p>
          <h2 className="mt-1 text-2xl md:text-3xl">
            Des images qui tiennent dans un seul QR
          </h2>
        </div>
        <span className="text-xs font-semibold text-midnight/45">
          {MEMES.length} photos · hors ligne
        </span>
      </div>

      <ScrollReveal effect="up" stagger={0.06}>
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {MEMES.map((meme) => (
            <li key={meme.id}>
              <Link
                href={`/bibliotheque/m/${meme.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-midnight/10 bg-white transition hover:border-lime"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={meme.thumb ?? meme.image}
                  alt={meme.title}
                  width={meme.thumbWidth ?? meme.width}
                  height={meme.thumbHeight ?? meme.height}
                  loading="lazy"
                  fetchPriority="low"
                  decoding="async"
                  className="aspect-square w-full bg-white object-cover"
                />
                <span className="flex flex-1 flex-col p-4">
                  <strong className="text-base leading-tight">{meme.title}</strong>
                  <span className="mt-3 inline-flex items-center gap-1 text-[0.7rem] font-bold text-violet-deep">
                    Voir le QR <ArrowRight size={13} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>

      <p className="mt-3 text-xs leading-relaxed text-midnight/45">
        Chaque photo existe en deux versions : l&apos;image nette que tu regardes
        et partages ici, et une version compressée à 2 196 octets qui tient dans
        un QR unique — scannable hors ligne avec un téléphone ordinaire.
      </p>
    </section>
  );
}