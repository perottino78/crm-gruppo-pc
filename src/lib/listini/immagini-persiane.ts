// Render 3D delle persiane, uno per tipologia e numero di ante (Ugo 9/12/2026, come i serramenti).
// Puro: nessun accesso a database o file. File in public/immagini/persiane/<nome>.webp.
export const VERSIONE_IMMAGINI_PERSIANE = "2026-12-09";

/** nome del render (senza estensione) di una tipologia di persiana, o null se non è una persiana */
export function nomeImmaginePersiana(tipologia: string): string | null {
  const ante = /(\d)(?:ANTA|ANTE|A)$/.exec(tipologia)?.[1];
  if (!ante) return null;
  if (tipologia.startsWith("PERSIANEBLINDATE_")) {
    const t = tipologia.slice("PERSIANEBLINDATE_".length);
    const base = t.startsWith("STECCA_APERTA") ? "stecca-aperta" : t.startsWith("DOGATA_VERT") ? "dogata-vert" : t.startsWith("DOGATA_ORIZZ") ? "dogata-orizz" : t.startsWith("ANTONE_MONOLAMIERA") ? "antone-mono" : t.startsWith("ANTONE_DOPPIALAMIERA") ? "antone-doppia" : null;
    return base ? `${base}-${ante}` : null;
  }
  if (tipologia.startsWith("PERSIANEGOCCIA_")) {
    const t = tipologia.slice("PERSIANEGOCCIA_".length);
    const serie = t.startsWith("DOGHEVERTICALI_") ? "doghe-vert" : "orientabile";
    const tipo = t.includes("PORTAPERSIANA") ? "portapersiana" : t.includes("PERSIANA") ? "persiana" : null;
    return tipo ? `${serie}-${tipo}-${ante}` : null;
  }
  return null;
}

export const urlImmaginePersiana = (tipologia: string): string | null => {
  const n = nomeImmaginePersiana(tipologia);
  return n ? `/immagini/persiane/${n}.webp` : null;
};
