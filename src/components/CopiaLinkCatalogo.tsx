"use client";
import { useState } from "react";

/** Copia il link pubblico del catalogo (da incollare in chat o in un'email al cliente). */
export default function CopiaLinkCatalogo({ percorso }: { percorso: string }) {
  const [fatto, setFatto] = useState(false);
  return (
    <button
      type="button"
      className="btn-3d btn-3d-outline text-xs"
      onClick={async () => {
        const url = new URL(percorso, window.location.origin).toString();
        try { await navigator.clipboard.writeText(url); setFatto(true); setTimeout(() => setFatto(false), 2500); } catch { window.prompt("Copia il link:", url); }
      }}
    >
      {fatto ? "✓ Link copiato" : "🔗 Copia il link"}
    </button>
  );
}
