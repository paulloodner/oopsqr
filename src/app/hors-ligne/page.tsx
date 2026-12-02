import type { Metadata } from "next";
import Link from "next/link";
import { OfflineDecoder } from "@/components/OfflineDecoder";

export const metadata: Metadata = {
  // Le gabarit du layout ajoute déjà « · OOPSQR » : l'écrire ici produirait
  // « Relire une séquence de QR hors ligne · OOPSQR · OOPSQR ».
  title: "Relire une séquence de QR hors ligne",
  description:
    "Colle les trames scannées, l'image est déchiffrée sur ton appareil. Rien n'est envoyé.",
  robots: { index: false, follow: false },
};

export default function OfflineDecoderPage() {
  return (
    <main className="min-h-screen bg-cream px-4 py-12 text-midnight">
      <div className="mx-auto w-full max-w-2xl">
        <Link href="/" className="brand text-xl" aria-label="OOPSQR">
          <img
            src="/brand/icon-192.png"
            alt=""
            width={30}
            height={30}
            className="h-[30px] w-[30px] rounded-md"
          />
          <span>
            OOPS<span style={{ color: "#5B21B6" }}>QR</span>
          </span>
        </Link>

        <h1 className="mt-6 font-display text-3xl font-extrabold">
          Relire une séquence hors ligne
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-midnight/60">
          Une image ne tient pas dans un QR unique : OOPSQR la découpe en
          plusieurs trames. Colle ici les textes scannés, dans n’importe quel
          ordre — l’image est reconstituée et déchiffrée sur cet appareil.
        </p>

        <div className="mt-6 rounded-3xl border border-midnight/10 bg-white p-5">
          <OfflineDecoder />
        </div>

        <Link href="/creer" className="btn btn-primary mt-6">
          Créer un QR code
        </Link>
      </div>
    </main>
  );
}