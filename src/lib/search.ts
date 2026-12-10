/**
 * Recherche tolérante pour la bibliothèque et le sélecteur de surprises.
 *
 * Audit live : « wifi » ne trouvait rien alors que « Wi-Fi » trouvait 3
 * résultats, et le nom d'une catégorie (« Mèmes ») ne trouvait rien du tout.
 * Les utilisateurs tapent sans accents, sans traits d'union et souvent le
 * nom du thème : la comparaison supprime donc accents, casse et toute
 * ponctuation des deux côtés, et cherche aussi dans la catégorie.
 */

/** Minuscules, sans accents ni aucun caractère non alphanumérique. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Vrai si chaque mot de la requête apparaît (une fois normalisés) dans l'un
 * des champs. Requête vide ou blanche : tout correspond.
 */
export function matchesSearch(query: string, ...fields: string[]): boolean {
  const haystack = fields.map(normalizeSearchText).join("");
  const words = query
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return words.every((word) => haystack.includes(word));
}
