// Celini in PVC (pannello di chiusura del cassonetto, Ugo 3/12/2026, listino «CELINO» in Excel): INDOOR › SERRAMENTI · PVC › Celini.
// Prezzi già al pubblico (coefficiente 1). Griglia lunghezza L × profondità P in mm: la cella più piccola è il minimo fatturabile,
// oltre la griglia non si fa; P 300 parte da L 1500. Colore: bianco di serie, noce/ciliegio +20%, altre colorazioni (non standard) +40%.
// Modulo puro: tipologie, 2 tendine (celino → colore), griglia e scheda tecnica.

export const PREFISSO_CELINI = "CELINOPVC_";
export const SOTTOGRUPPO_CELINI = "PVC — Celini";
export const eCelino = (t: string) => t.startsWith(PREFISSO_CELINI);

export const COLORI_CELINO = [
  { codice: "BIANCO", label: "Bianco (standard)", coeff: 1 },
  { codice: "NOCE", label: "Noce (standard, +20%)", coeff: 1.2 },
  { codice: "CILIEGIO", label: "Ciliegio (standard, +20%)", coeff: 1.2 },
  { codice: "NONSTANDARD", label: "Colore non standard (+40%)", coeff: 1.4 },
] as const;

export const TIPOLOGIE_CELINI = COLORI_CELINO.map((c) => `${PREFISSO_CELINI}${c.codice}`);
const colore = (t: string) => COLORI_CELINO.find((c) => `${PREFISSO_CELINI}${c.codice}` === t) ?? null;

/** Listino in bianco: [profondità P, lunghezza L, prezzo €]. */
const LUNGHEZZE = [1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900];
const RIGHE: [number, (number | null)[]][] = [
  [300, [null, null, null, 200, 211, 225, 238, 252, 264, 277, 291, 304, 318, 330, 344, 357, 371, 384]],
  [350, [172, 186, 200, 214, 228, 242, 257, 270, 285, 299, 314, 328, 342, 356, 371, 384, 399, 413]],
  [400, [188, 204, 219, 235, 252, 267, 283, 298, 314, 329, 344, 360, 377, 391, 408, 422, 439, 454]],
  [500, [211, 229, 246, 264, 283, 299, 318, 333, 352, 370, 387, 405, 422, 440, 458, 475, 494, 509]],
];

/** Celle della griglia per tutte le tipologie (larghezza = L, altezza = P, mm). */
export function prodottiCelini() {
  return COLORI_CELINO.flatMap((c) =>
    RIGHE.flatMap(([p, prezzi]) =>
      prezzi.flatMap((prezzo, i) => (prezzo == null ? [] : [{ tipologia: `${PREFISSO_CELINI}${c.codice}`, colore: "STANDARD", larghezzaMm: LUNGHEZZE[i], altezzaMm: p, prezzoBase: Math.round(prezzo * c.coeff * 100) / 100 }])),
    ),
  );
}

export function assiSelezioneCelini(t: string) {
  const c = colore(t);
  return c ? { modello: { valore: "CELINOPVC", label: "Celino in PVC" }, apertura: { valore: c.codice, label: c.label } } : null;
}
export const labelCelino = (t: string) => { const c = colore(t); return c ? `Celino in PVC — ${c.label}` : null; };
export const sottogruppoCelino = (t: string) => (colore(t) ? SOTTOGRUPPO_CELINI : null);

export function descrizioneCelino(t: string): string {
  const c = colore(t);
  const nota = c?.codice === "NONSTANDARD" ? " Indicare il colore richiesto nelle note." : "";
  return `Celino in PVC per la chiusura del cassonetto, colore ${c?.label.toLowerCase() ?? ""}. Misure: lunghezza da 1200 a 2900 mm, profondità da 300 a 500 mm (profondità 300 da 1500 mm di lunghezza); si fattura la misura di listino uguale o superiore.${nota}`;
}

export const DESCRIZIONE_CLIENTE_CELINI =
  "Celino in PVC per la chiusura inferiore del cassonetto: pannello rigido, liscio e facile da pulire, apribile per l'ispezione dell'avvolgibile. " +
  "Bianco di serie, noce e ciliegio, oppure in un colore a richiesta. Lunghezza da 120 a 290 cm, profondità da 30 a 50 cm.";
export const CATALOGHI_CELINI = [{ nome: "Scheda tecnica Celino in PVC", url: "/cataloghi/celini/Celino-PVC-scheda-tecnica.pdf" }];
