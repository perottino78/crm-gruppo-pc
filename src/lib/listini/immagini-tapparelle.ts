// Render 3D delle tapparelle, uno per tipologia (Ugo 9/12/2026, come serramenti e persiane).
// Puro: nessun accesso a database o file. File in public/immagini/tapparelle/<nome>.webp.
export const VERSIONE_IMMAGINI_TAPPARELLE = "2026-12-09";

/** nome del render (senza estensione) di una tipologia di tapparella, o null se non ne ha */
export function nomeImmagineTapparella(tipologia: string): string | null {
  if (!tipologia.startsWith("TAPPARELLE_") || tipologia === "TAPPARELLE_PVC_PLACEHOLDER") return null;
  const t = tipologia.slice("TAPPARELLE_".length);
  let m = /^(L14)_(ALTA|MEDIA)_(FINTOLEGNO|RAFFAELLO|TINTAUNITA)$/.exec(t);
  if (m) return `l14-${m[2].toLowerCase()}-${m[3].toLowerCase()}`;
  m = /^(LUPIN|OBLIQUA)_(FINTOLEGNO|RAFFAELLO|TINTAUNITA)$/.exec(t);
  if (m) return `${m[1].toLowerCase()}-${m[2].toLowerCase()}`;
  // Minibox 205/250 hanno doghe in più: usano il render della doga più simile
  const doga: Record<string, string> = { ORIENTA: "miniorienta", SEKURLINE: "sekurmidi", M03: "i05", M10: "f09", S14: "sp14" };
  m = /^MINIBOX\d+_(OR|OZ)_(LITELOOK|MINIORIENTA|SEKURCLIM|SEKURLOOK|SEKURMIDI|SEKURSTOP|ORIENTA|SEKURLINE)(?:_(?:ARGANO|MOTORE))?$/.exec(t);
  if (m) return `minibox-${m[1].toLowerCase()}-${doga[m[2]] ?? m[2].toLowerCase()}`;
  m = /^MINIBOX\d+_(TA|TZ)_(F09|I05|P08|S11|SF19|SP14|M03|M10|S14)(?:_(?:ARGANO|MOTORE))?$/.exec(t);
  if (m) return `minibox-${m[1].toLowerCase()}-${doga[m[2]] ?? m[2].toLowerCase()}`;
  if (/^MINIBOX\d+_ST$/.test(t)) return "minibox-st";
  if (/^GUIDA_A\d+_/.test(t)) return "guida-alluminio";
  if (t === "GUIDA_FERRO_ZINCATO") return "guida-ferro-zincato";
  if (t === "ACCESSORIO_INVITO_GUIDA") return "accessorio-invito-guida";
  if (t.startsWith("ACCESSORIO_SPAZZOLINO_")) return "accessorio-spazzolino";
  if (t === "ACCESSORIO_GUARNIZIONE_E13") return "accessorio-guarnizione";
  if (t === "KIT_CINGHIA") return "kit-cinghia";
  if (t === "KIT_MOTORIZZATO") return "kit-motorizzato";
  return null;
}

export const urlImmagineTapparella = (tipologia: string): string | null => {
  const n = nomeImmagineTapparella(tipologia);
  return n ? `/immagini/tapparelle/${n}.webp` : null;
};
