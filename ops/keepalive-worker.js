/**
 * Sonde anti-cold-start — Cloudflare Workers (plan gratuit, sans carte
 * bancaire), déclenchée par un Cron Trigger toutes les 5 minutes.
 *
 * Pourquoi un Worker plutôt que GitHub Actions : le planificateur de GitHub
 * étouffe les crons sur les dépôts à faible activité (13 exécutions en
 * 6 jours observées au lieu des ~860 attendues) ; les Cron Triggers de
 * Cloudflare sont fiables à la minute près.
 *
 * Déploiement (une seule fois) :
 *   1. créer un compte gratuit sur cloudflare.com ;
 *   2. à la racine du dépôt : `npx wrangler login` (ouvre le navigateur) ;
 *   3. `npx wrangler deploy` — le fichier `wrangler.toml` du même dossier
 *      déclare le cron et l'URL sondée ;
 *   4. vérifier sur le tableau de bord Cloudflare → Workers → oopsqr-keepalive
 *      → onglet « Cron Triggers » (dernière exécution + journaux).
 *
 * Aucun secret : l'URL sondée est un endpoint public sans effet de bord.
 */
const TARGET_URL = "https://oopsqr.onrender.com/api/health";

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      (async () => {
        const controller2 = new AbortController();
        const timer = setTimeout(() => controller2.abort(), 20000);
        try {
          const res = await fetch(TARGET_URL, {
            signal: controller2.signal,
            headers: { "user-agent": "oopsqr-keepalive/1.0" },
          });
          console.log(`keepalive ${TARGET_URL} -> HTTP ${res.status}`);
        } catch (error) {
          console.error(`keepalive ${TARGET_URL} -> échec : ${error}`);
        } finally {
          clearTimeout(timer);
        }
      })()
    );
  },
};
