"use client";

import { useEffect, useState } from "react";
import { decryptBytes } from "@/lib/crypto-payload";
import { bytesToObjectUrl, sniffImageMime } from "@/lib/image-bytes";

interface EncryptedImageProps {
  id: string;
}

type State =
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "error"; message: string };

/**
 * Affiche une image stockée chiffrée. Le déchiffrement a lieu ICI, sur
 * l'appareil de la personne qui scanne : la clé est lue dans le fragment de
 * l'URL (#k=...), jamais transmise au serveur.
 */
export function EncryptedImage({ id }: EncryptedImageProps) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    (async () => {
      try {
        const key = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("k");
        if (!key) {
          setState({
            status: "error",
            message:
              "La clé de déchiffrement manque : elle se trouvait à la fin du lien, après le signe #.",
          });
          return;
        }
        const res = await fetch(`/api/media/${id}`);
        if (!res.ok) throw new Error("image introuvable");
        const bytes = new Uint8Array(await res.arrayBuffer());
        const plain = await decryptBytes(bytes, key);
        const mime = sniffImageMime(plain) ?? "image/webp";
        const url = bytesToObjectUrl(plain, mime);
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setState({ status: "ready", url });
      } catch {
        if (active) {
          setState({
            status: "error",
            message:
              "Déchiffrement impossible : le lien est incomplet, tronqué, ou l'image a expiré.",
          });
        }
      }
    })();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <div className="py-16 text-midnight/40" role="status">
        Déchiffrement de l’image…
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <p className="py-16 text-sm text-midnight/40" role="alert">
        {state.message}
      </p>
    );
  }

  return (
    <img
      src={state.url}
      width={1200}
      height={1200}
      decoding="async"
      alt="Surprise"
      className="mx-auto w-full rounded-2xl object-contain"
    />
  );
}