/**
 * Sonde anti-cold-start.
 *
 * Contexte : l'hébergeur gratuit (Render Free) endort l'instance après
 * 15 minutes sans requête entrante. Le premier visiteur qui arrive après
 * cette période attend le démarrage complet du conteneur (≈ 3 à 4 s de
 * TTFB mesurés, jusqu'à plusieurs secondes en cas de redémarrage).
 *
 * Une requête régulière sur `/api/health` (endpoint sans base de données,
 * `Cache-Control: no-store`) maintient l'instance éveillée.
 *
 * Trois usages :
 *   1. `node scripts/keepalive.mjs` — un ping ponctuel, à appeler depuis
 *      n'importe quel cron externe (cron-job.org, UptimeRobot, cron local…) ;
 *   2. `import { startSelfPing } from "./keepalive.mjs"` — boucle interne
 *      (utilisée par `scripts/next.cjs` quand `SELF_PING=true`) ;
 *   3. `ops/keepalive-worker.js` — équivalent côté Cloudflare Workers.
 */
import { pathToFileURL } from "node:url";

export const DEFAULT_URL = "https://oopsqr.onrender.com/api/health";

/**
 * Un ping, avec délai d'attente maximal : une sonde qui bloque n'est pas
 * une sonde, elle doit échouer vite pour pouvoir réessayer.
 */
export async function ping(url = DEFAULT_URL, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "oopsqr-keepalive/1.0" },
    });
    return { ok: res.ok, status: res.status };
  } catch (error) {
    return { ok: false, status: 0, error: error?.message ?? String(error) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Boucle de ping interne à l'instance.
 *
 * ⚠️ Optionnelle : elle n'est activée que si `SELF_PING=true` est défini
 * dans l'environnement (à faire sur l'hébergeur). Elle maintient l'instance
 * éveillée en permanence — pratique, mais à utiliser en connaissance de
 * cause : l'hébergeur peut considérer que l'on court-circuite sa politique
 * d'hibernation, et l'instance consomme alors des heures de calcul en
 * continu. Un moniteur EXTERNE (Cloudflare Workers, UptimeRobot) est la
 * solution recommandée : il ne dépend pas de l'instance elle-même.
 */
export function startSelfPing({
  url = DEFAULT_URL,
  intervalMs = 4 * 60 * 1000,
  firstDelayMs = 20 * 1000,
} = {}) {
  let stopped = false;

  const loop = async () => {
    while (!stopped) {
      await new Promise((resolve) => setTimeout(resolve, firstDelayMs));
      if (stopped) return;
      const result = await ping(url);
      console.log(
        `[keepalive] ${url} -> ${result.ok ? `HTTP ${result.status}` : `échec (${result.error})`}`
      );
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  };

  const promise = loop();
  const stop = () => {
    stopped = true;
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);

  return { stop, done: promise };
}

// Exécution directe : un ping ponctuel, code de sortie 0 (ok) ou 1 (échec).
const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  const target = process.argv[2] ?? process.env.KEEPALIVE_URL ?? DEFAULT_URL;
  const result = await ping(target);
  console.log(
    result.ok
      ? `keepalive OK : ${target} -> HTTP ${result.status}`
      : `keepalive ÉCHEC : ${target} -> ${result.error ?? `HTTP ${result.status}`}`
  );
  process.exit(result.ok ? 0 : 1);
}
