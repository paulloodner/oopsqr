import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { db } from "./db";

/**
 * Liste des surprises actives, partagée par les pages publiques.
 *
 * Pourquoi ce cache : `/bibliotheque` et `/creer` sont rendues à la demande
 * (filtre d'URL, en-têtes), donc chaque visite ouvrait une connexion Neon.
 * Le contenu change rarement : la requête est mise en cache 60 secondes, ce
 * qui divise fortement le trafic base sur ces deux pages.
 *
 * Pourquoi `unstable_cache` et pas la directive `use cache` : `use cache`
 * appartient à Cache Components (`cacheComponents: true`), non activé ici, et
 * ses entrées sont indexées par build ID — elles disparaîtraient à chaque
 * déploiement. `unstable_cache` persiste d'un déploiement à l'autre, ce qui
 * convient à une donnée non-`fetch` (base Neon).
 *
 * Les mutations admin invalident le tag `surprises` : une modification reste
 * visible immédiatement malgré le cache.
 */
export const getCachedSurprises = unstable_cache(
  async () => db.listSurprises(),
  ["surprises-list"],
  { revalidate: 60, tags: ["surprises"] }
);

/**
 * Invalide le cache des surprises ET les pages qui l'affichent.
 *
 * - `revalidateTag("surprises", { expire: 0 })` : la prochaine lecture est
 *   bloquante et relit la base (le back-office montre ce qu'il vient de
 *   modifier, sans attendre).
 * - `revalidatePath` : l'accueil et la bibliothèque sont des pages mises en
 *   cache (ISR) ; sans cela, une surprise publiée mettrait jusqu'à 5 minutes
 *   à apparaître sur le site public.
 */
export async function invalidateSurprises() {
  revalidateTag("surprises", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/bibliotheque");
}
