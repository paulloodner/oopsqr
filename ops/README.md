# Anti cold-start (garder l'instance éveillée)

L'instance gratuite de l'hébergeur s'endort après **15 minutes sans requête
entrante**. Le premier visiteur d'une période d'inactivité attend alors le
démarrage complet du conteneur : **≈ 3,6 s de TTFB à froid mesurés** (contre
≈ 0,5 s à chaud).

La solution : une requête régulière sur `GET /api/health` — un endpoint
public, **sans accès base de données**, `Cache-Control: no-store`. Une seule
requête toutes les 5 minutes suffit largement.

## ⚠️ GitHub Actions ne suffit PAS

Le workflow `.github/workflows/keepalive.yml` (`*/10 * * * *`) est volontairement
conservé comme **filet de secours**, mais le planificateur de GitHub étouffe les
crons sur les dépôts à faible activité : **13 exécutions en 6 jours observées**
au lieu des ~860 attendues. GitHub ne garantit ni la régularité ni l'exécution
des déclenchements planifiés sur les dépôts publics peu actifs.

## Option recommandée : Cloudflare Workers (gratuit, fiable, 5 min)

1. Créer un compte gratuit sur [cloudflare.com](https://www.cloudflare.com/) —
   aucune carte bancaire demandée.
2. À la racine du dépôt :
   ```bash
   npx wrangler login   # ouvre le navigateur pour s'authentifier
   npx wrangler deploy  # déploie ops/keepalive-worker.js + ops/wrangler.toml
   ```
3. Vérifier dans le tableau de bord Cloudflare → **Workers & Pages** →
   `oopsqr-keepalive` → **Cron Triggers** : dernière exécution + journaux.

Le fichier `ops/wrangler.toml` déclare déjà le cron `*/5 * * * *` et l'URL
sondée. Consommation : 288 requêtes/jour, très loin du quota gratuit
(100 000 requêtes/jour).

## Alternative : UptimeRobot ou cron-job.org (compte gratuit)

- [UptimeRobot](https://uptimerobot.com/) : créer un moniteur **HTTP(s)** sur
  `https://oopsqr.onrender.com/api/health`, intervalle **5 minutes** (plan
  gratuit : 50 moniteurs). Bonus : tu reçois une alerte email si le site tombe.
- [cron-job.org](https://cron-job.org/) : créer une tâche toutes les
  **5 minutes** sur la même URL.

## Alternative : ping interne (sans compte tiers)

L'instance peut se pinger elle-même : définir la variable d'environnement
`SELF_PING=true` sur l'hébergeur (et `SELF_PING_URL` pour changer l'URL).
`scripts/next.cjs` démarre alors une boucle de ping toutes les 4 minutes
(`scripts/keepalive.mjs`).

**Inconvénients à connaître** : l'instance ne s'endort jamais — elle consomme
donc des heures de calcul en continu, et l'hébergeur peut considérer qu'on
court-circuite sa politique d'hibernation. C'est pourquoi cette option est
désactivée par défaut.

## Vérifier que ça marche

```bash
# la sonde doit répondre 200 en < 1 s quand l'instance est éveillée
curl -w "\nTTFB %{time_starttransfer}s\n" https://oopsqr.onrender.com/api/health
```

Mesurer l'efficacité : refaire un test à froid
(`curl -o NUL -w "%{time_starttransfer}" "https://oopsqr.onrender.com/?x=$(date +%s)")`
après plusieurs heures sans visite : le TTFB doit être ≈ 0,5–1 s au lieu de 3,6 s.
