import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /admin n'existe plus (chemin secret) : l'interdire dans un fichier
        // public publierait justement le chemin. Seules les zones sans valeur
        // sont écartées.
        disallow: ["/api/", "/s/"],
      },
    ],
    sitemap: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/sitemap.xml`,
  };
}
