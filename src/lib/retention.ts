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

/**
 * Durée de vie par défaut d'un contenu connecté, en jours.
 *
 * C'est la valeur qui était précédemment dans `types.ts` sous le nom
 * `RETENTION_DAYS` : elle vit ici pour que la purge SQL, les textes publics et
 * l'extension contre une pub partagent la même source de vérité.
 */
export const BASE_RETENTION_DAYS = 14;

/** Durée de vie maximale atteignable via l'extension. */
export const MAX_RETENTION_DAYS = 30;

/** Nombre d'extensions successives autorisées (14 + 16 = 30 jours). */
export const MAX_EXTENSIONS = 1;

/**
 * Durée d'affichage de la publicité exigée avant l'extension, en secondes.
 *
 * C'est le temps de vue minimal que la régie compte comme une impression. Le
 * compte à rebours est affiché AVANT l'appel réseau : l'utilisateur sait ce
 * qu'il échange, et l'extension n'est demandée qu'une fois la pub vue.
 */
export const AD_VIEW_SECONDS = 5;

/** Nombre de jours ajoutés par une extension. */
export const EXTENSION_DAYS = MAX_RETENTION_DAYS - BASE_RETENTION_DAYS;

/** Durée de vie après une extension. */
export function retentionAfterExtension(extensions: number): number {
  return Math.min(
    MAX_RETENTION_DAYS,
    BASE_RETENTION_DAYS + extensions * EXTENSION_DAYS
  );
}

/**
 * Nombre d'extensions déjà consommées, déduit de la durée de vie restante.
 *
 * On ne lit pas un compteur en base : la seule trace de l'extension est la
 * durée de vie elle-même. La déduction est donc idempotente — deux
 * requêtes simultanées voient la même valeur et ne prolongent qu'une fois,
 * grâce à la garde SQL de `db.extendCreation`.
 */
export function extensionsUsed(daysLeft: number): number {
  if (daysLeft <= BASE_RETENTION_DAYS) return 0;
  return Math.min(
    MAX_EXTENSIONS,
    Math.floor((daysLeft - BASE_RETENTION_DAYS) / EXTENSION_DAYS + 0.001)
  );
}

/** Vrai si une création peut encore être prolongée. */
export function canExtend(daysLeft: number): boolean {
  return extensionsUsed(daysLeft) < MAX_EXTENSIONS;
}

/** Durée totale pendant laquelle une trace existe en base. */
export function totalRetentionDays(): number {
  return MAX_RETENTION_DAYS + METADATA_RETENTION_DAYS;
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