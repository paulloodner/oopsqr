/**
 * Durées de conservation — source unique, utilisée par la purge SQL ET par la
 * rédaction publique (politique de confidentialité, mentions légales, textes
 * de l'interface). Si l'une change, l'autre suit : la promesse ne peut pas
 * diverger silencieusement du code.
 *
 * Déroulé réel :
 * - J+0 → J+14 : le contenu (texte, emoji, légende, image) est servie normalement.
 * - À J+14 : le contenu est PHYSIQUEMENT effacé, le lien de révélation cesse de
 *   fonctionner. C'est ce que voit l'utilisateur.
 * - J+14 → J+44 : ne subsistent que des métadonnées techniques (identifiant,
 *   dates, compteurs de vues et de téléchargements) pour les statistiques.
 * - À J+44 (14 + 30) : la ligne est purgée, il ne reste plus rien.
 */

/** Jours de conservation des métadonnées techniques APRÈS effacement du contenu. */
export const METADATA_RETENTION_DAYS = 30;

/** Durée totale pendant laquelle une trace existe en base. */
export function totalRetentionDays(): number {
  return 14 + METADATA_RETENTION_DAYS;
}

/**
 * Date limite de purge : toute création expirée dont `expiresAt` est antérieur
 * à ce cutoff peut être supprimée définitivement. Renvoie un `Date` (et non une
 * chaîne) : le pilote de base sérialise les `Date` en horodatage typé, ce qui
 * garde la comparaison `timestamptz <= $1` valide côté Postgres.
 */
export function metadataPurgeCutoff(now: number = Date.now()): Date {
  return new Date(now - METADATA_RETENTION_DAYS * 24 * 60 * 60 * 1000);
}