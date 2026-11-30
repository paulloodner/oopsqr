"use client";

export function AdminLogout() {
  async function logout() {
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
    } finally {
      // Retour à l'accueil : on ne publie jamais le chemin secret de l'admin.
      window.location.assign("/");
    }
  }

  return (
    <button type="button" onClick={logout} className="text-xs font-semibold text-cream/50 hover:text-lime">
      Déconnexion
    </button>
  );
}
