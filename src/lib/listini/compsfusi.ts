// Componenti struttura MV Living (profili, piantoni, agganci, piastre: tipologie COMPSFUSI_…): colori standard del fornitore.
// Dalla scheda del profilo L: «9010/1013 lucido, 9010/1013/7016/8017 soft, Corten». Di serie sullo stesso prezzo a misura del listino
// (Ugo 21/11/2026: «mancano i colori a tendina come sulle staffe a ragno»); se un colore avesse un sovrapprezzo si corregge a mano nel listino.
export const PREFISSO_COMPSFUSI = "COMPSFUSI_";

export const COLORI_COMPSFUSI = [
  "Bianco 9010 lucido",
  "Avorio 1013 lucido",
  "Bianco 9010 soft",
  "Avorio 1013 soft",
  "Grigio antracite 7016 soft",
  "Marrone 8017 soft",
  "Corten",
] as const;

// Telai fissi (TELAIFISSI_…, Ugo 1/12/2026: «colorazioni std e fuori std anche sui telai come negli angolari»): i colori del listino
// MV Living della struttura (optional COLORE_TELAIFISSI): standard e su ordinazione, tutti senza maggiorazione per il listino.
export const PREFISSO_TELAIFISSI = "TELAIFISSI_";
export const COLORI_TELAIFISSI = [
  "Bianco 9010 (standard)",
  "Avorio 1013 (standard)",
  "Grigio 7035 (standard)",
  "Bianco 9010 soft (standard)",
  "Avorio 1013 soft (standard)",
  "Grigio 7035 soft (standard)",
  "Antracite 7016 soft (standard)",
  "Marrone 8017 soft (fuori standard, su ordinazione)",
  "Verde 6005 soft (fuori standard, su ordinazione)",
  "Nero 9005 opaco (fuori standard, su ordinazione)",
  "Bianco 9010 opaco (fuori standard, su ordinazione)",
  "Bronzo chiaro verniciato (fuori standard, su ordinazione)",
  "Corten (fuori standard, su ordinazione)",
  "DB 703 (fuori standard, su ordinazione)",
  "RAL fuori standard (a richiesta)",
] as const;

/** Telaio in policarbonato (Ugo 1/12/2026): anche il tipo di lastra, combinato con il colore della struttura. */
export const LASTRE_POLICARBONATO = ["trasparente", "fumé", "satinato"] as const;
export const COLORI_POLICARBONATO = COLORI_TELAIFISSI.flatMap((c) => LASTRE_POLICARBONATO.map((l) => `${c} · policarbonato ${l}`));

/** I colori da proporre per una tipologia (null = nessun colore aggiunto). */
export function coloriDi(tipologia: string): readonly string[] | null {
  if (tipologia.startsWith(PREFISSO_COMPSFUSI)) return COLORI_COMPSFUSI;
  if (tipologia.startsWith(`${PREFISSO_TELAIFISSI}POLICARBONATO`)) return COLORI_POLICARBONATO;
  if (tipologia.startsWith(PREFISSO_TELAIFISSI)) return COLORI_TELAIFISSI;
  return null;
}

/** Colore che c'era prima (unico): resta, così le offerte e le pratiche già fatte continuano a funzionare. */
export const COLORE_VECCHIO_COMPSFUSI = "STANDARD";

type Riga = { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number; prezzoBase: number; coefficienteRicarico: number | null };
const chiave = (r: Pick<Riga, "tipologia" | "colore" | "altezzaMm" | "larghezzaMm">) => `${r.tipologia}|${r.colore}|${r.altezzaMm}|${r.larghezzaMm}`;

/** Le righe di colore che mancano: per ogni misura «STANDARD» una riga per colore, con lo stesso prezzo. */
export function righeColoriMancanti(esistenti: Riga[]): Riga[] {
  const gia = new Set(esistenti.map(chiave));
  const nuove: Riga[] = [];
  for (const r of esistenti) {
    const colori = coloriDi(r.tipologia);
    if (r.colore !== COLORE_VECCHIO_COMPSFUSI || !colori) continue;
    for (const colore of colori) {
      const n = { ...r, colore };
      if (gia.has(chiave(n))) continue;
      gia.add(chiave(n));
      nuove.push(n);
    }
  }
  return nuove;
}
