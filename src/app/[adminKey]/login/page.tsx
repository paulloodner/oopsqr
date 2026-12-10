import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { isAdmin } from "@/lib/admin-auth";
import { LoginForm } from "@/components/admin/LoginForm";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/** Même précaution que la page parente : pas de titre « Espace privé » sur
 * les 404 publiques capturées par le segment dynamique. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ adminKey: string }>;
}): Promise<Metadata> {
  const { adminKey } = await params;
  const isRealKey =
    !!process.env.ADMIN_SECRET_PATH && adminKey === process.env.ADMIN_SECRET_PATH;
  return {
    title: isRealKey ? "Espace privé" : "Page introuvable",
    robots: { index: false, follow: false },
  };
}

/**
 * Connexion, accessible UNIQUEMENT via le chemin secret (ADMIN_SECRET_PATH).
 * Toute autre valeur du segment renvoie une 404 : /admin/login n'existe plus.
 */
export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ adminKey: string }>;
}) {
  const { adminKey } = await params;
  if (adminKey !== process.env.ADMIN_SECRET_PATH) notFound();
  if (await isAdmin()) redirect(`/${adminKey}`);

  return (
    <main className="flex min-h-screen items-center justify-center bg-midnight px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rounded-3xl border border-white/10 bg-midnight-2 p-7 shadow-2xl">
          <div className="mb-6 text-center">
            <Link href="/" className="brand text-2xl text-cream">
              OOPS<em className="not-italic text-lime">QR</em>
            </Link>
            <h1 className="mt-4 text-2xl text-cream">Espace admin</h1>
            <p className="mt-1 text-xs text-cream/55">
              Accès privé. Gestion des surprises et des signalements.
            </p>
          </div>
          <LoginForm redirectTo={`/${adminKey}`} />
        </div>
        <Link
          href="/"
          className="mt-4 block text-center text-xs text-cream/55 hover:text-lime"
        >
          ← Retour au site
        </Link>
      </div>
    </main>
  );
}
