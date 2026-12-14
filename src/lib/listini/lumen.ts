// Serramenti in PVC-alluminio LUMEN K (Ugo 10/12/2026: «caricalo come Fenix K, schede tecniche, vetri, colori»).
// Un solo prodotto «Lumen K», sottogruppo «PVC-Alluminio — Lumen K»: poi Finestre/Portefinestre e il tipo di anta, come Fenix.
// Le griglie larghezza × altezza (mm) in prisma/seed-data/lumen_prodotti.json sono GIÀ PREZZO AL CLIENTE (listino × 0,5 × 3,2), con vetro di
// serie, cover in alluminio (+10%), maniglia e cerniere argento compresi (scripts/listini/calcola_lumen.py, regola verificata sul configurator
// del fornitore il 10/12/2026). Colori a percentuale come nel configurator; altri vetri al m² di vetro sulla misura della riga (come gli alzanti).
// Modulo puro: lo usano il caricamento automatico (lumen-server.ts), la rotta api/admin/seed-lumen, la pagina dell'offerta e il selettore.
import { formeSpeciali } from "./serramenti-comuni";
import { accessoriPvc } from "./accessori-pvc";
import { UNITA_VETRO_ALZANTE } from "./alzanti";

export const PREFISSO_LUMEN = "LUMENK_";
export const SOTTOGRUPPO_LUMEN = "PVC-Alluminio — Lumen K";
export const VERSIONE_LUMEN = "2026-12-14";
const RICARICO = 0.5 * 3.2;

export const eLumen = (tipologia: string) => tipologia.startsWith(PREFISSO_LUMEN);

type Apertura = { label: string; foto: string; descrizione: string; portafinestra: boolean; ante: number; soglia: boolean };
// Disegni = il set unico di public/immagini/serramenti. La portafinestra fissa usa il disegno del fisso.
const APERTURE: Record<string, Apertura> = {
  F1A: { label: "Finestra 1 anta", foto: "f1a.webp", portafinestra: false, ante: 1, soglia: false, descrizione: "Finestra 1 anta (anta-ribalta)" },
  F2A: { label: "Finestra 2 ante", foto: "f2a.webp", portafinestra: false, ante: 2, soglia: false, descrizione: "Finestra 2 ante (anta-ribalta + anta)" },
  FF: { label: "Fisso (specchiatura fissa)", foto: "ff.webp", portafinestra: false, ante: 1, soglia: false, descrizione: "Specchiatura fissa" },
  W: { label: "Wasistas", foto: "w.webp", portafinestra: false, ante: 1, soglia: false, descrizione: "Specchiatura a wasistas" },
  PF1A: { label: "Portafinestra 1 anta", foto: "pf1a.webp", portafinestra: true, ante: 1, soglia: false, descrizione: "Portafinestra 1 anta, telaio su quattro lati" },
  PF1A_SOGLIA: { label: "Portafinestra 1 anta — soglia ribassata", foto: "pf1a-soglia.webp", portafinestra: true, ante: 1, soglia: true, descrizione: "Portafinestra 1 anta con soglia inferiore ribassata" },
  PF2A: { label: "Portafinestra 2 ante", foto: "pf2a.webp", portafinestra: true, ante: 2, soglia: false, descrizione: "Portafinestra 2 ante, telaio su quattro lati" },
  PF2A_SOGLIA: { label: "Portafinestra 2 ante — soglia ribassata", foto: "pf2a-soglia.webp", portafinestra: true, ante: 2, soglia: true, descrizione: "Portafinestra 2 ante con soglia inferiore ribassata" },
  PFF: { label: "Portafinestra fissa", foto: "ff.webp", portafinestra: true, ante: 1, soglia: false, descrizione: "Portafinestra a specchiatura fissa" },
};

export type TipologiaLumen = Apertura & { apertura: string };

/** Le 9 tipologie Lumen K. */
export const TIPOLOGIE_LUMEN: Record<string, TipologiaLumen> = Object.fromEntries(
  Object.entries(APERTURE).map(([k, a]) => [`${PREFISSO_LUMEN}${k}`, { ...a, apertura: k }]),
);

export const labelLumen = (tipologia: string) => {
  const t = TIPOLOGIE_LUMEN[tipologia];
  return t ? `Lumen K — ${t.label}` : null;
};

/** Listini degli optional per la tipologia: «LUMENK» comune + finestre o portefinestre (i vetri hanno prezzi diversi). */
export function listiniLumen(tipologia: string): string[] {
  const t = TIPOLOGIE_LUMEN[tipologia];
  if (!t) return [];
  return ["LUMENK", t.portafinestra ? "LUMENK_PF" : "LUMENK_F", ...(t.apertura === "W" ? ["LUMENK_WAS"] : [])];
}

export const GUIDA_LUMEN =
  "Prezzo al cliente dalla griglia Lumen K (misura uguale o subito superiore): vetro di serie, cover esterna in alluminio, maniglia e cerniere comprese. " +
  "Colori a percentuale: interno bianco in massa compreso, esterno in tinta o texture compreso, effetto legno e colori special in più. " +
  "Altri vetri (tendina Vetri): prezzo al m² di vetro, calcolato in automatico sulla misura e sui pezzi della riga. Misure fuori griglia: chiedere fattibilità tecnica.";

export function descrizioneLumen(tipologia: string): string {
  const t = TIPOLOGIE_LUMEN[tipologia];
  if (!t) return "";
  return `Serramento Lumen K in PVC-alluminio. ${t.descrizione}. Prezzo al cliente con vetro di serie basso emissivo e gas argon, cover esterna in alluminio, maniglia e cerniere compresi.`;
}

/**
 * m² di vetro di un Lumen K, dalle lastre lette sul configurator del fornitore: 1 anta (L − 158) × (H − 186); 2 ante 2 lastre (L − 268)/2 × (H − 186);
 * soglia ribassata H − 156. Ogni lastra conta almeno 0,5 m².
 */
export function areaVetroLumen(tipologia: string, larghezzaMm: number, altezzaMm: number): number | null {
  const t = TIPOLOGIE_LUMEN[tipologia];
  if (!t || !(larghezzaMm > 0) || !(altezzaMm > 0)) return null;
  const l = t.ante > 1 ? (larghezzaMm - 268) / t.ante : larghezzaMm - 158;
  const h = altezzaMm - (t.soglia ? 156 : 186);
  const a = t.ante * Math.max(0.5, (Math.max(0, l) * Math.max(0, h)) / 1e6);
  return Math.round(a * 1000) / 1000;
}

/** Prezzo al cliente del cambio vetro per UN Lumen K di quella misura. */
export function prezzoCambioVetroLumen(valoreMq: number, tipologia: string, larghezzaMm: number, altezzaMm: number): { prezzo: number; area: number } | null {
  const area = areaVetroLumen(tipologia, larghezzaMm, altezzaMm);
  if (area == null) return null;
  return { prezzo: Math.round(valoreMq * area * 100) / 100, area };
}

/**
 * Vetri: [nome P&C, listino €/m² del fornitore]. Di serie (compreso): finestre 4/18/33.1 basso emissivo argon (249,31 €/m²),
 * portefinestre 33.1/16/33.1 (286,35 €/m²). Cambio vetro = differenza di listino × 1,03 (gas argon) × 0,5 × 3,2, mai sotto zero.
 */
export const LISTINO_VETRO_SERIE_LUMEN = { F: 249.31, PF: 286.35 };
export const VETRI_LUMEN: [string, number][] = [
  ["Doppio stratificato 33.1/16/33.1 basso emissivo (sicurezza su entrambi i lati)", 286.35],
  ["Doppio stratificato 33.1/18/33.1 basso emissivo", 291.97],
  ["Alta selettività 4/18/33.1 (controllo solare)", 251.98],
  ["Controllo solare 33.1/16/33.1", 286.35],
  ["Controllo solare 4/18/33.1 satinato", 291.78],
  ["Satinato 33.1/18/33.1 basso emissivo", 365.97],
  ["Acustico 4/18/44.2 basso emissivo", 328.76],
  ["Acustico 33.1/18/33.1 basso emissivo (Rw 38 dB)", 343.44],
  ["Acustico 44.2/15/33.1 basso emissivo (Rw 43 dB)", 357.72],
  ["Acustico 33.1/18/44.2 basso emissivo", 368.13],
  ["Acustico maggiorato 44.2/12/44.2 basso emissivo (Rw 43 dB)", 444.06],
  ["Maggiorato 44.2/16/44.2 basso emissivo (antisfondamento)", 362.62],
  ["Riflettente 44.2/18/33.1 basso emissivo", 423.33],
  ["Antieffrazione 33.4/18/33.1 basso emissivo", 380.78],
  ["Antieffrazione 33.4/18/33.1 satinato", 418.82],
  ["Antieffrazione 44.6/15/33.1 basso emissivo", 440.94],
  ["Antieffrazione acustico 44.6/15/44.2 basso emissivo", 531.99],
  ["Triplo vetro 4/15/4/15/33.1 basso emissivo (Ug 0,7)", 373.55],
  ["Triplo vetro 4/15/4/12/33.1 basso emissivo (Ug 0,8)", 391.56],
  ["Triplo vetro 4/15/4/15/33.1 controllo solare (Ug 0,7)", 377.45],
  ["Triplo vetro 4/15/4/15/33.1 lastra centrale satinata (Ug 0,7)", 442.66],
  ["Triplo vetro 33.1/15/4/12/33.1 stratificato su entrambi i lati (Ug 0,8)", 442.29],
  ["Triplo vetro 44.2/12/4/10/44.2 maggiorato (Ug 0,9)", 572.02],
];
export const prezzoVetroLumenMq = (listino: number, portafinestra: boolean) =>
  Math.round(Math.max(0, listino - LISTINO_VETRO_SERIE_LUMEN[portafinestra ? "PF" : "F"]) * 1.03 * RICARICO * 100) / 100;

/** Colori interni (profilo PVC) e esterni (cover in alluminio): [nome, % sul prezzo], come nel configurator del fornitore. */
export const COLORI_INTERNI_LUMEN: [string, number][] = [
  ["Bianco in massa", 0], ["Avorio in massa", 3],
  ["Pellicola rovere gold", 10], ["Pellicola noce gold", 10], ["Pellicola bianco frassino", 10], ["Pellicola rovere sbiancato", 10],
  ["Pellicola bianco", 10], ["Pellicola ginger oak", 10], ["Pellicola miele oak", 10], ["Pellicola coriander oak", 10], ["Pellicola pepe oak", 10],
  ["Bianco 9016 spazzolato", 5], ["Bianco RAL 9010", 20], ["Grigio antracite RAL 7016", 25], ["Grigio chiaro RAL 7035", 25],
  ["Effetto legno white", 15], ["Effetto legno rovere golden spazzolato", 15], ["Effetto legno noce spazzolato", 15], ["Effetto legno rovere naturale spazzolato", 15],
];
export const COLORI_ESTERNI_LUMEN: [string, number][] = [
  ["Bianco opaco RAL 9010", 0], ["Bianco texture RAL 9010", 0], ["Avorio texture RAL 1013", 0], ["Grigio texture RAL 7001", 0],
  ["Grigio antracite texture RAL 7016", 0], ["Marrone texture RAL 8017", 0],
  ["Effetto legno noce venato", 5], ["Effetto legno ciliegio scuro", 5], ["Effetto legno rovere gold", 5], ["Effetto legno noce gold", 5],
  ["Grigio alluminio RAL 9006", 10], ["Grigio alluminio texture RAL 9006", 10], ["Grigio titanio marezzato", 10], ["Grigio antracite raggrinzato", 10],
  ["Bronzo chiaro", 10], ["Nero texture RAL 9005", 10], ["Marrone texture RAL 8014", 10], ["Verde texture RAL 6005", 10],
];

export type OptionalLumen = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };

export function optionalLumen(): OptionalLumen[] {
  const colore = (categoria: string, [nome, v]: [string, number]): OptionalLumen =>
    ({ categoria, nome, tipoPrezzo: v ? "PERCENTUALE" : "FISSO", valore: v, unita: null, listino: "LUMENK" });
  const vetri = (pf: boolean): OptionalLumen[] => [
    { categoria: "Vetri", nome: pf ? "Vetro di serie 33.1/16/33.1 basso emissivo argon (compreso)" : "Vetro di serie 4/18/33.1 basso emissivo argon (compreso)", tipoPrezzo: "FISSO", valore: 0, unita: null, listino: pf ? "LUMENK_PF" : "LUMENK_F" },
    ...VETRI_LUMEN
      .filter(([, l]) => l > LISTINO_VETRO_SERIE_LUMEN[pf ? "PF" : "F"])
      .map(([nome, l]): OptionalLumen => ({ categoria: "Vetri", nome, tipoPrezzo: "FISSO", valore: prezzoVetroLumenMq(l, pf), unita: UNITA_VETRO_ALZANTE, listino: pf ? "LUMENK_PF" : "LUMENK_F" })),
  ];
  return [
    ...COLORI_ESTERNI_LUMEN.map((c) => colore("Colore esterno", c)),
    ...COLORI_INTERNI_LUMEN.map((c) => colore("Colore interno", c)),
    ...vetri(false),
    ...vetri(true),
    ...formeSpeciali("LUMENK", false),
    { categoria: "Accessori", nome: "Maniglia passante con cilindro europeo", tipoPrezzo: "FISSO", valore: 500, unita: null, listino: "LUMENK" },
    { categoria: "Accessori", nome: "Antifurto con cavo da 3 m (non scontabile)", tipoPrezzo: "FISSO", valore: 45, unita: null, listino: "LUMENK" },
    ...accessoriPvc({ tutti: "LUMENK", f: "LUMENK_F", pf: "LUMENK_PF", was: "LUMENK_WAS" }),
    { categoria: "Servizi al contratto", nome: "Autoscala dal 3° piano in su", tipoPrezzo: "FISSO", valore: 700, unita: null, listino: "LUMENK" },
    { categoria: "Servizi al contratto", nome: "Autoscala dal 7° piano in su", tipoPrezzo: "FISSO", valore: 900, unita: null, listino: "LUMENK" },
    { categoria: "Servizi al contratto", nome: "Pratica ENEA (gestione e presentazione)", tipoPrezzo: "FISSO", valore: 350, unita: null, listino: "LUMENK" },
  ];
}

export const CATALOGHI_LUMEN = [{ nome: "Scheda tecnica Lumen K (PVC-alluminio)", url: "/cataloghi/lumen-k/Lumen-K-scheda-tecnica.pdf" }];

/** Descrizione tecnica breve per il cliente, stampata nell'offerta (dalla scheda tecnica P&C). */
export const DESCRIZIONE_CLIENTE_LUMEN =
  "Serramento Lumen K in PVC-alluminio: profilo in PVC a 6 camere con cartelline esterne in alluminio verniciato, rinforzi in acciaio zincato, " +
  "tre guarnizioni di battuta, telaio fisso 82 mm e anta 79 mm, vetro incollato all'anta. Trasmittanza telaio Uf 1,1 W/m²K, " +
  "permeabilità all'aria classe 4, tenuta all'acqua 9A, resistenza al vento C4. Vetrocamera basso emissivo con gas argon, ferramenta perimetrale antieffrazione con anta-ribalta e microaerazione.";
