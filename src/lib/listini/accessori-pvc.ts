// Accessori, vetri al m² e minimi fatturabili dei serramenti in PVC Fenix e Zenith e in PVC-alluminio Lumen K (Ugo 12/12/2026:
// «tranne l'Optima che è il serramento base aggiungi pure tutto sugli altri»). Prezzi dal listino del fornitore dei serramenti:
// al cliente = listino − 50% × 3,2 (= × 1,6), come Lumen K. Modulo puro.
import { UNITA_VETRO_ALZANTE } from "./alzanti";
import { VETRI_LUMEN } from "./lumen";
import type { VoceOptional } from "./serramenti-comuni";

export const RICARICO_ACCESSORI_PVC = 0.5 * 3.2;
const r2 = (x: number) => Math.round(x * 100) / 100;
export const prezzoAccessorioPvc = (listino: number) => r2(listino * RICARICO_ACCESSORI_PVC);

/** Dove vale la voce: tutti i serramenti, solo finestre, solo portefinestre, solo wasistas. */
type Ambito = "TUTTI" | "F" | "PF" | "WAS";
/** [nome P&C, listino del fornitore, ambito] */
export const ACCESSORI_PVC: [string, number, Ambito][] = [
  ["Maniglia con pulsante di sicurezza", 24.27, "TUTTI"],
  ["Maniglia con chiave", 88.54, "TUTTI"],
  ["Maniglia in ottone", 77.93, "TUTTI"],
  ["Maniglia design Toulon", 5.02, "TUTTI"],
  ["Maniglia design Toulon con pulsante", 39.76, "TUTTI"],
  ["Maniglia design Toulon con chiave", 115.26, "TUTTI"],
  ["Maniglia maggiorata per portafinestra scorrevole", 63.64, "PF"],
  ["Cilindro a chiave cifrata", 11.77, "TUTTI"],
  ["Copricilindro antistrappo (acciaio o ottone)", 331.74, "PF"],
  ["Maniglia a 900 mm da terra (1 anta)", 60, "PF"],
  ["Maniglia a 900 mm da terra (2 ante)", 80, "PF"],
  ["Wasistas con maniglia laterale (invece che in alto)", 77.28, "WAS"],
  ["Ferramenta comfort (chiusure supplementari)", 255, "TUTTI"],
  ["Cerniere a scomparsa", 55.69, "TUTTI"],
  ["Cerniere a scomparsa con apertura 180°", 112, "TUTTI"],
  ["Cerniere colorate (oro, argento, nero, crema)", 6.13, "TUTTI"],
  ["Blocco ante (fermo anta)", 125, "TUTTI"],
  ["Paletto sull'anta secondaria", 26.25, "TUTTI"],
  ["Apertura supplementare", 195, "TUTTI"],
  ["Serratura automatica", 505.81, "PF"],
  ["Serratura automatica con fermo a giorno", 650.54, "PF"],
  ["Serratura automatica con apertura elettrica", 1429.88, "PF"],
  ["Rinforzo aggiuntivo in acciaio", 21.12, "TUTTI"],
  ["Inglesina bianca (all'interno del vetro)", 183.9, "TUTTI"],
  ["Inglesina oro (all'interno del vetro)", 250.82, "TUTTI"],
  ["Foro nel vetro (condizionatore / passagatto)", 170.2, "TUTTI"],
  ["Canalina del vetro grigia", 25, "F"],
  ["Canalina del vetro grigia", 37.5, "PF"],
  ["Valvola di compensazione (posa oltre 800 m di quota)", 16.29, "TUTTI"],
  ["Fori di scarico acqua alti", 7.97, "TUTTI"],
];

/** Voci «Accessori» per un listino: `base` comune, `<base>_F`, `<base>_PF`, `<base>_WAS` (passare null per non creare quelle per wasistas). */
export function accessoriPvc(listini: { tutti: string; f: string; pf: string; was: string | null }): VoceOptional[] {
  return ACCESSORI_PVC.flatMap(([nome, l, ambito]): VoceOptional[] => {
    const listino = ambito === "TUTTI" ? listini.tutti : ambito === "F" ? listini.f : ambito === "PF" ? listini.pf : listini.was;
    return listino ? [{ categoria: "Accessori", nome, tipoPrezzo: "FISSO", valore: prezzoAccessorioPvc(l), unita: null, listino }] : [];
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Vetri al m² (stessi vetri e prezzi di listino di Lumen K): al cliente = (listino − listino del vetro di serie) × 1,03 (argon) × 1,6.
export const SERIE_VETRO_PVC = {
  DOPPIO_F: { nome: "4/18/33.1 basso emissivo argon", listino: 249.31 },
  DOPPIO_PF: { nome: "33.1/16/33.1 basso emissivo argon", listino: 286.35 },
  ZENITH_DOPPIO: { nome: "stratificato 3+3 / 18 argon / 3+3 basso emissivo", listino: 291.97 },
  TRIPLO: { nome: "triplo 4/15/4/15/33.1 basso emissivo argon", listino: 373.55 },
} as const;
export type SerieVetroPvc = keyof typeof SERIE_VETRO_PVC;

export const prezzoVetroPvcMq = (listino: number, serie: SerieVetroPvc) =>
  r2(Math.max(0, listino - SERIE_VETRO_PVC[serie].listino) * 1.03 * RICARICO_ACCESSORI_PVC);

/** Voce «di serie» (compresa) + i vetri più cari del vetro di serie, al m² di vetro, per un listino. */
export function vetriPvc(listino: string, serie: SerieVetroPvc, conDiSerie = true): VoceOptional[] {
  const s = SERIE_VETRO_PVC[serie];
  return [
    ...(conDiSerie ? [{ categoria: "Vetri", nome: `Vetro di serie ${s.nome} (compreso)`, tipoPrezzo: "FISSO" as const, valore: 0, unita: null, listino }] : []),
    ...VETRI_LUMEN.filter(([, l]) => l > s.listino).map(([nome, l]): VoceOptional => ({ categoria: "Vetri", nome, tipoPrezzo: "FISSO", valore: prezzoVetroPvcMq(l, serie), unita: UNITA_VETRO_ALZANTE, listino })),
  ];
}

/** Voci tolte il 14/12/2026 (Ugo: si tengono «Maniglia passante con cilindro europeo» 500 € e «Antifurto con cavo da 3 m» 45 €). */
export const ACCESSORI_PVC_TOLTI = [
  "Maniglia passante interna + esterna",
  "Contatto antifurto con cavo 3 m — 1 anta",
  "Contatto antifurto con cavo 3 m — 2 ante",
  "Contatto antifurto con cavo 10 m — 1 anta",
  "Contatto antifurto con cavo 10 m — 2 ante",
];

/** Vecchie voci dei vetri «stimati» (ad anta / a vetro) di Fenix e Zenith, sostituite dai vetri al m². */
export const VETRI_STIMATI_VECCHI = [
  "Vetro STC (a vetro)",
  "Vetro STC a controllo solare (a vetro)",
  "Vetro satinato (ad anta)",
  "Vetro antisfondamento 4+4 esterno + 3+3 interno (classe P2A) (ad anta)",
  "Vetro insonorizzante acustico 3+3 / 5 (PVB acustico, fino a 42 dB) (ad anta)",
  "Vetro decorativo stampato (es. Master Carré, Cincillà) (ad anta)",
  "Vetro stratificato di sicurezza 3+3 (di serie)",
];

/** Apertura di una tipologia Fenix (FENIX_/FENIXTV_<apertura>) o Zenith (ZENITH_<modello>_UKW1x). */
export function aperturaPvc(tipologia: string): string | null {
  const f = tipologia.match(/^FENIX(?:TV)?_(.+)$/);
  if (f) return f[1];
  const z = tipologia.match(/^ZENITH_(.+)_UKW1[03]$/);
  return z ? z[1].replace(/^WASISTAS$/, "W") : null;
}

/**
 * m² di vetro di un Fenix o Zenith: lastre stimate come per Lumen K (stesso ingombro di telaio e anta): 1 anta (L − 158) × (H − 186),
 * più ante (L − 268 per 2, − 378 per 3) / ante; fisso (L − 110) × (H − 110); soglia ribassata H − 156. Ogni lastra conta almeno 0,5 m².
 */
export function areaVetroPvc(tipologia: string, larghezzaMm: number, altezzaMm: number): number | null {
  const ap = aperturaPvc(tipologia);
  if (!ap || !(larghezzaMm > 0) || !(altezzaMm > 0)) return null;
  const fisso = ap === "FF";
  const ante = /3A/.test(ap) ? 3 : /2A|TRASLANTE/.test(ap) ? 2 : 1;
  const l = fisso ? larghezzaMm - 110 : ante === 1 ? larghezzaMm - 158 : (larghezzaMm - (ante === 2 ? 268 : 378)) / ante;
  const h = altezzaMm - (fisso ? 110 : ap.includes("SOGLIA") ? 156 : 186);
  return Math.round(ante * Math.max(0.5, (Math.max(0, l) * Math.max(0, h)) / 1e6) * 1000) / 1000;
}

export function prezzoCambioVetroPvc(valoreMq: number, tipologia: string, larghezzaMm: number, altezzaMm: number): { prezzo: number; area: number } | null {
  const area = areaVetroPvc(tipologia, larghezzaMm, altezzaMm);
  return area == null ? null : { prezzo: r2(valoreMq * area), area };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Minimi fatturabili: sotto la prima misura di listino si accetta fino al minimo producibile e si paga la prima misura di listino.
const CON_MINIMO_FATTURABILE = /^(FENIX_|FENIXTV_|ZENITH_|LUMENK_|PLASMASLIMK?_)/;
export const MINIMO_PRODUCIBILE = { larghezza: 400, altezzaFinestra: 400, altezzaPortafinestra: 1200 };

/** Misura minima accettata (mm) per la tipologia, o null se si resta alla prima misura di listino. */
export function minimoProducibile(tipologia: string): { larghezza: number; altezza: number } | null {
  if (!CON_MINIMO_FATTURABILE.test(tipologia)) return null;
  const pf = /_PF|TRASLANTE/.test(tipologia);
  return { larghezza: MINIMO_PRODUCIBILE.larghezza, altezza: pf ? MINIMO_PRODUCIBILE.altezzaPortafinestra : MINIMO_PRODUCIBILE.altezzaFinestra };
}
