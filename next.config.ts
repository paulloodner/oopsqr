import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  webpack(config) {
    // Contournement d'un bug Windows/Node de cette machine : webpack appelle
    // readlink() sur des fichiers normaux et reçoit EISDIR.
    config.resolve = config.resolve ?? {};
    config.resolve.symlinks = false;
    return config;
  },
  async headers() {
    // CSP appliquée (enforcement). Les sources autorisées couvrent Next.js
    // (scripts inline RSC), les polices auto-hébergées, et la régie Adsterra
    // (script bauval.org + frames publicitaires). Tout le reste est bloqué :
    // object-src 'none', frame-ancestors 'self', base-uri/form-action 'self'.
    // La bannière native est re-vérifiée après chaque déploiement.
    // 'unsafe-eval' n'est requis que par le mode dev de Next.js : il est
    // exclu de la CSP de production.
    const isDev = process.env.NODE_ENV !== "production";
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      "object-src 'none'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://bauval.org https://*.adsterra.com https://pagead2.googlesyndication.com https://*.highperformanceformat.com https://*.pubads.live https://dd133.com`,
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: blob: https:",
      // fonts.gstatic.com : uniquement pour les créatives publicitaires
      // (Roboto), qui sinon échouent en violation CSP dans leurs iframes.
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https:",
      "frame-src https://bauval.org https://*.adsterra.com https://*.highperformanceformat.com https://*.pubads.live https://googleads.g.doubleclick.net https://tpc.googlesyndication.com",
      "worker-src 'self' blob: https://5gvci.com",
      "report-uri /api/csp-report",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
      // Les fichiers de `public/` sont servis par Next.js avec `max-age=0` :
      // ils sont donc re-téléchargés (revalidés) à CHAQUE visite. Or la page
      // d'un mème charge 30 vignettes et un QR de 116 Ko. Un jour de cache
      // suffit : les noms de fichiers ne changent pas quand le contenu
      // change, donc une version périmée doit pouvoir expirer vite.
      {
        source: "/memes/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/brand/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
