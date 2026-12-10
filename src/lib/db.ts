import { neon } from "@neondatabase/serverless";

import { randomId } from "./validation";
import { SEED_SURPRISES } from "./seed-surprises";
import { BASE_RETENTION_DAYS, metadataPurgeCutoff } from "./retention";
import type {
  AdminStats,
  Creation,
  NewCreation,
  Surprise,
} from "./types";

/**
 * Persistance serverless : Postgres managé (Neon / Vercel Postgres).
 * Aucune écriture disque : les images sont stockées en base64 dans la table
 * `creations`, ce qui permet le déploiement sur Vercel (FS éphémère).
 */

const url = process.env.DATABASE_URL;
if (!url) {
  // eslint-disable-next-line no-console
  console.warn("[db] DATABASE_URL manquant : renseigner Neon/Vercel Postgres.");
}
const sql = neon(url ?? "postgres://invalid");

let schemaReady: Promise<void> | null = null;

/**
 * Postgres plie en minuscules les identifiants non quotés (`createdAt` ->
 * `createdat`). Les mappers lisent donc les deux écritures
 * (`row.createdAt ?? row.createdat`) : le code reste valide quel que soit le
 * pilote utilisé (HTTP, WebSocket ou `pg`).
 */

/** Intervalle minimal entre deux purges automatiques (24 h). */
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS surprises (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          emoji TEXT NOT NULL DEFAULT '',
          text TEXT NOT NULL,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          sort INTEGER NOT NULL DEFAULT 0,
          createdAt TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS creations (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          text TEXT,
          emoji TEXT,
          caption TEXT,
          imageB64 TEXT,
          imageMime TEXT,
          fg TEXT NOT NULL DEFAULT '#17151F',
          bg TEXT NOT NULL DEFAULT '#F7F5F0',
          createdAt TIMESTAMPTZ NOT NULL DEFAULT now(),
          expiresAt TIMESTAMPTZ NOT NULL,
          views INTEGER NOT NULL DEFAULT 0,
          downloads INTEGER NOT NULL DEFAULT 0,
          reportedAt TIMESTAMPTZ,
          reportReason TEXT,
          status TEXT NOT NULL DEFAULT 'active'
        )`;
      // Compteur d'extensions : la règle « une seule extension » est verrouillée
      // en base (`extensions < 1` dans le UPDATE) plutôt que déduite de la date
      // d'expiration — une déduction se rouvre avec le temps.
      await sql`ALTER TABLE creations ADD COLUMN IF NOT EXISTS extensions INTEGER NOT NULL DEFAULT 0`;
      // Rattrapage des extensions posées avant l'existence du compteur : une
      // expiration au-delà de la durée de base vient forcément d'une extension.
      await sql`
        UPDATE creations SET extensions = 1
        WHERE extensions = 0
          AND expiresAt > createdAt + ${BASE_RETENTION_DAYS} * INTERVAL '1 day' + INTERVAL '5 minutes'`;
      await sql`CREATE INDEX IF NOT EXISTS idx_creations_expires ON creations(expiresAt)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_creations_status ON creations(status)`;
      await sql`
        CREATE TABLE IF NOT EXISTS events (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          detail TEXT,
          createdAt TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          key TEXT PRIMARY KEY,
          count INTEGER NOT NULL DEFAULT 0,
          resetAt BIGINT NOT NULL
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS app_state (
          key TEXT PRIMARY KEY,
          val TEXT NOT NULL
        )`;

      const count = await sql`SELECT COUNT(*)::int AS n FROM surprises`;
      if ((count[0] as { n: number }).n === 0) {
        for (const row of SEED_SURPRISES) {
          await sql`
            INSERT INTO surprises (id, category, title, description, emoji, text, active, sort, createdAt)
            VALUES (${row.id}, ${row.category}, ${row.title}, ${row.description}, ${row.emoji}, ${row.text}, ${row.active}, ${row.sort}, ${row.createdAt})
            ON CONFLICT (id) DO NOTHING`;
        }
      }
    })();
    // Ne jamais figer l'instance sur une erreur transitoire (cold start, base
    // Neon suspendue) : la prochaine requête retentera l'initialisation.
    schemaReady.catch(() => {
      schemaReady = null;
    });
  }
  return schemaReady;
}

/**
 * Nombre de lignes affectées par un UPDATE/DELETE.
 * Le driver HTTP de Neon renvoie par défaut UN TABLEAU de lignes (vide sans
 * RETURNING), sans `rowCount` exploitable ; `pg` expose `rowCount`/`count`.
 * Les requêtes de mutation ajoutent donc `RETURNING id` et on compte les lignes.
 */
function affected(res: unknown): number {
  if (Array.isArray(res)) return res.length;
  const r = res as { rowCount?: number; count?: number } | null;
  return Number(r?.rowCount ?? r?.count ?? 0);
}

/** Conversion défensive vers un ISO : jamais de RangeError sur une page. */
function iso(value: unknown, fallback = new Date(0).toISOString()): string {
  if (value === null || value === undefined || value === "") return fallback;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function rowToSurprise(row: any): Surprise {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    description: row.description,
    emoji: row.emoji,
    text: row.text,
    active: Boolean(row.active),
    sort: row.sort,
    createdAt: iso(row.createdAt ?? row.createdat),
  };
}

function rowToCreation(row: any): Creation {
  return {
    id: row.id,
    type: row.type,
    text: row.text ?? null,
    emoji: row.emoji ?? null,
    caption: row.caption ?? null,
    imageB64: row.imageb64 ?? row.imageB64 ?? null,
    imageMime: row.imagemime ?? row.imageMime ?? null,
    fg: row.fg,
    bg: row.bg,
    createdAt: iso(row.createdAt ?? row.createdat),
    expiresAt: iso(row.expiresAt ?? row.expiresat),
    views: row.views,
    downloads: row.downloads,
    reportedAt: row.reportedat ?? row.reportedAt ? iso(row.reportedat ?? row.reportedAt) : null,
    reportReason: row.reportreason ?? row.reportReason ?? null,
    status: row.status,
    extensions: Number(row.extensions ?? 0),
  };
}

/* ------------------------------------------------------------------ service */

export const db = {
  /* surprises */
  async listSurprises(onlyActive = true): Promise<Surprise[]> {
    await ensureSchema();
    await this.cleanupIfDue();
    const rows = onlyActive
      ? await sql`SELECT * FROM surprises WHERE active = TRUE ORDER BY sort ASC, createdAt ASC`
      : await sql`SELECT * FROM surprises ORDER BY sort ASC, createdAt ASC`;
    return (rows as any[]).map(rowToSurprise);
  },
  async getSurprise(id: string): Promise<Surprise | null> {
    await ensureSchema();
    const rows = await sql`SELECT * FROM surprises WHERE id = ${id}`;
    return rows[0] ? rowToSurprise(rows[0]) : null;
  },
  async saveSurprise(input: {
    id: string;
    category: string;
    title: string;
    description: string;
    emoji: string;
    text: string;
    active: boolean;
    sort: number;
  }): Promise<Surprise> {
    await ensureSchema();
    await sql`
      INSERT INTO surprises (id, category, title, description, emoji, text, active, sort, createdAt)
      VALUES (${input.id}, ${input.category}, ${input.title}, ${input.description}, ${input.emoji}, ${input.text}, ${input.active}, ${input.sort}, now())
      ON CONFLICT (id) DO UPDATE SET
        category = EXCLUDED.category, title = EXCLUDED.title, description = EXCLUDED.description,
        emoji = EXCLUDED.emoji, text = EXCLUDED.text, active = EXCLUDED.active, sort = EXCLUDED.sort`;
    return (await this.getSurprise(input.id))!;
  },
  async deleteSurprise(id: string): Promise<boolean> {
    await ensureSchema();
    const res = await sql`DELETE FROM surprises WHERE id = ${id} RETURNING id`;
    return affected(res) > 0;
  },

  /* creations */
  async createCreation(input: NewCreation): Promise<Creation> {
    await ensureSchema();
    await this.cleanupIfDue();
    await sql`
      INSERT INTO creations (id, type, text, emoji, caption, imageB64, imageMime, fg, bg, createdAt, expiresAt, status)
      VALUES (${input.id}, ${input.type}, ${input.text}, ${input.emoji}, ${input.caption}, ${input.imageB64}, ${input.imageMime}, ${input.fg}, ${input.bg}, now(), ${input.expiresAt}, 'active')`;
    await this.recordEvent("creation", input.id);
    return (await this.getCreation(input.id))!;
  },
  async getCreation(id: string): Promise<Creation | null> {
    await ensureSchema();
    const rows = await sql`SELECT * FROM creations WHERE id = ${id}`;
    return rows[0] ? rowToCreation(rows[0]) : null;
  },
  /**
   * Lecture allégée : ne récupère PAS `imageB64` (jusqu'à ~5 Mo par ligne).
   * `hasImage` suffit pour l'affichage ; l'image n'est lue que par la route média.
   */
  async getCreationMeta(id: string): Promise<Creation | null> {
    await ensureSchema();
    const rows = await sql`
      SELECT id, type, text, emoji, caption, imageMime, fg, bg, createdAt, expiresAt,
             views, downloads, reportedAt, reportReason, status,
             (imageB64 IS NOT NULL) AS hasimage
      FROM creations WHERE id = ${id}`;
    return rows[0] ? { ...rowToCreation(rows[0]), imageB64: null, hasImage: Boolean(rows[0].hasimage) } : null;
  },
  async incrementView(id: string): Promise<void> {
    await ensureSchema();
    await sql`UPDATE creations SET views = views + 1 WHERE id = ${id}`;
  },
  async incrementDownloads(id: string): Promise<void> {
    await ensureSchema();
    await sql`UPDATE creations SET downloads = downloads + 1 WHERE id = ${id}`;
  },
  /**
   * Prolonge la durée de vie d'une création, contre une vue de publicité.
   *
   * La garde est faite en SQL et non en JavaScript : entre la lecture de
   * l'état courant et l'écriture, une autre requête aurait pu modifier la
   * ligne (double clic, deux onglets). La condition `expiresAt < $2` rend
   * l'opération idempotente — un second appel ne prolonge pas davantage.
   *
   * Renvoie la NOUVELLE échéance réellement enregistrée : l'API la
   * communique à l'interface, qui affiche cette date. La recalculer en
   * JavaScript donnerait un résultat différent de quelques minutes (l'âge de
   * la création), et l'écran mentirait sur la date d'expiration.
   */
  async extendCreation(id: string, days: number): Promise<string | null> {
    await ensureSchema();
    // Le verrou est le compteur `extensions` : une seule extension possible,
    // quel que soit le temps écoulé. La fenêtre sur expiresAt reste en second
    // rideau (une extension ne peut repousser l'échéance que de `days`).
    const res = await sql`
      UPDATE creations
      SET expiresAt = GREATEST(expiresAt, now()) + ${days} * INTERVAL '1 day',
          extensions = extensions + 1
      WHERE id = ${id} AND status = 'active' AND extensions < 1
        AND expiresAt <= ${new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()}
      RETURNING expiresAt`;
    if (!Array.isArray(res) || res.length === 0) return null;
    // Le driver peut renvoyer les colonnes en minuscules (`expiresat`) : les
    // deux écritures sont lues, comme partout ailleurs dans ce fichier.
    const row = res[0] as { expiresAt?: unknown; expiresat?: unknown };
    return iso(row.expiresAt ?? row.expiresat);
  },
  async reportCreation(id: string, reason: string): Promise<boolean> {
    await ensureSchema();
    const res = await sql`
      UPDATE creations SET reportedAt = now(), reportReason = ${reason}
      WHERE id = ${id} AND reportedAt IS NULL RETURNING id`;
    return affected(res) > 0;
  },
  async listCreations(status?: string): Promise<Creation[]> {
    await ensureSchema();
    const rows = status
      ? await sql`
        SELECT id, type, text, emoji, caption, imageMime, fg, bg, createdAt, expiresAt,
               views, downloads, reportedAt, reportReason, status,
               (imageB64 IS NOT NULL) AS hasimage
        FROM creations WHERE status = ${status} ORDER BY createdAt DESC`
      : await sql`
        SELECT id, type, text, emoji, caption, imageMime, fg, bg, createdAt, expiresAt,
               views, downloads, reportedAt, reportReason, status,
               (imageB64 IS NOT NULL) AS hasimage
        FROM creations ORDER BY createdAt DESC`;
    return (rows as any[]).map((row) => ({ ...rowToCreation(row), imageB64: null, hasImage: Boolean(row.hasimage) }));
  },
  async listReports(): Promise<Creation[]> {
    await ensureSchema();
    const rows = await sql`
      SELECT id, type, text, emoji, caption, imageMime, fg, bg, createdAt, expiresAt,
             views, downloads, reportedAt, reportReason, status,
             (imageB64 IS NOT NULL) AS hasimage
      FROM creations WHERE reportedAt IS NOT NULL ORDER BY reportedAt DESC`;
    return (rows as any[]).map((row) => ({ ...rowToCreation(row), imageB64: null, hasImage: Boolean(row.hasimage) }));
  },
  async clearReport(id: string): Promise<boolean> {
    await ensureSchema();
    const res = await sql`UPDATE creations SET reportedAt = NULL, reportReason = NULL WHERE id = ${id} RETURNING id`;
    return affected(res) > 0;
  },
  async deleteCreation(id: string): Promise<boolean> {
    await ensureSchema();
    const res = await sql`DELETE FROM creations WHERE id = ${id} RETURNING id`;
    return affected(res) > 0;
  },
  async newCreationId(): Promise<string> {
    for (let i = 0; i < 6; i += 1) {
      const id = randomId(8);
      if (!(await this.getCreation(id))) return id;
    }
    return randomId(12);
  },

  /* images (stockées en base64, pas de disque) */
  async readUploadedImage(id: string): Promise<{ bytes: Buffer; mime: string } | null> {
    const creation = await this.getCreation(id);
    if (!creation || !creation.imageB64 || !creation.imageMime) return null;
    return { bytes: Buffer.from(creation.imageB64, "base64"), mime: creation.imageMime };
  },
  async storageBytes(): Promise<number> {
    await ensureSchema();
    const rows = await sql`SELECT COALESCE(SUM(LENGTH(imageB64)), 0)::bigint AS n FROM creations`;
    return Math.round(Number((rows[0] as any).n) * 0.75);
  },

  /* cleanup */
  async cleanupExpired(): Promise<{ expired: number; removedFiles: number; purged: number }> {
    await ensureSchema();
    const expiring = (await sql`
      SELECT id FROM creations WHERE status = 'active' AND expiresAt <= now()`) as any[];
    for (const row of expiring) {
      // Suppression PHYSIQUE du contenu à J+14 (promesse publique) : texte,
      // emoji, légende et image sont effacés. Seules les métadonnées
      // techniques (id, dates, compteurs) subsistent jusqu'à la purge à J+14 + METADATA_RETENTION_DAYS (voir lib/retention.ts).
      await sql`
        UPDATE creations
        SET status = 'expired', imageB64 = NULL, imageMime = NULL,
            text = NULL, emoji = NULL, caption = NULL
        WHERE id = ${row.id}`;
    }
    // La conversion explicite évite de dépendre de l'inférence de type du
    // paramètre : le pilote sérialise les `Date` en horodatage, et la garde
    // `::timestamptz` couvre les deux cas.
    const purge = await sql`
      DELETE FROM creations WHERE status = 'expired' AND expiresAt <= (${metadataPurgeCutoff()})::timestamptz RETURNING id`;
    await sql`DELETE FROM rate_limits WHERE resetAt < ${Date.now() - 24 * 60 * 60 * 1000}`;
    if (expiring.length > 0) await this.recordEvent("cleanup", `${expiring.length} expiration(s)`);
    return { expired: expiring.length, removedFiles: expiring.length, purged: affected(purge) };
  },

  /**
   * Purge automatique quotidienne, déclenchée à la demande par l'activité du
   * site. Elle remplace un cron externe (hébergeur gratuit sans cron) :
   * au plus une purge toutes les 24 h, pilotée par `app_state`.
   */
  async cleanupIfDue(): Promise<void> {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT val FROM app_state WHERE key = 'last_cleanup'`) as any[];
      const last = Number(rows[0]?.val ?? 0);
      const now = Date.now();
      if (last && now - last < CLEANUP_INTERVAL_MS) return;
      await this.cleanupExpired();
      await sql`
        INSERT INTO app_state (key, val) VALUES ('last_cleanup', ${String(now)})
        ON CONFLICT (key) DO UPDATE SET val = EXCLUDED.val`;
    } catch {
      // la purge automatique ne doit jamais casser une page
    }
  },

  /* events */
  async recordEvent(name: string, detail?: string): Promise<void> {
    await ensureSchema();
    await sql`INSERT INTO events (name, detail, createdAt) VALUES (${name}, ${detail ?? null}, now())`;
  },

  /* stats */
  async getStats(): Promise<AdminStats> {
    await ensureSchema();
    const totals = (await sql`
      SELECT
        COUNT(*)::bigint AS total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END)::bigint AS active,
        COALESCE(SUM(views), 0)::bigint AS scans,
        COALESCE(SUM(downloads), 0)::bigint AS downloads,
        SUM(CASE WHEN reportedAt IS NOT NULL THEN 1 ELSE 0 END)::bigint AS reports
      FROM creations`) as any[];
    const t = totals[0];
    return {
      totalCreations: Number(t.total ?? 0),
      activeCreations: Number(t.active ?? 0),
      totalScans: Number(t.scans ?? 0),
      totalDownloads: Number(t.downloads ?? 0),
      reports: Number(t.reports ?? 0),
      storageBytes: await this.storageBytes(),
    };
  },

  /* rate limit */
  async checkRateLimit(key: string, max: number, windowMs: number): Promise<{ allowed: boolean; remaining: number }> {
    await ensureSchema();
    const now = Date.now();
    const reset = now + windowMs;
    // Un seul énoncé atomique : pas de fenêtre de course entre le test et
    // l'incrémentation (deux requêtes simultanées ne peuvent plus passer
    // toutes les deux). Fenêtre expirée → compteur remis à 1.
    const rows = (await sql`
      INSERT INTO rate_limits (key, count, resetAt) VALUES (${key}, 1, ${reset})
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN rate_limits.resetAt < ${now} THEN 1 ELSE rate_limits.count + 1 END,
        resetAt = CASE WHEN rate_limits.resetAt < ${now} THEN ${reset} ELSE rate_limits.resetAt END
      RETURNING count`) as any[];
    const count = Number(rows[0]?.count ?? 1);
    return { allowed: count <= max, remaining: Math.max(0, max - count) };
  },
};
