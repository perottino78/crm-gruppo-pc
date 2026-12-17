// Schede tecniche dei listini per il cliente (richiesta di Ugo, nov 2026): descrizione tecnica breve e link nell'offerta stampata,
// riquadro nel configuratore per il commerciale, spunta «allega» su ogni prodotto dell'offerta che stampa le pagine della scheda in fondo all'offerta e manda il PDF
// con l'email. Modulo puro (anche nel browser): per aggiungere un listino basta una voce in SCHEDE, con il PDF in public/cataloghi/<listino>/
// e le pagine come immagini in public/cataloghi/<listino>/pagine/p-<n>.jpg (pdftoppm -jpeg -jpegopt quality=80 -r 110 <pdf> <cartella>/p).
import { PREFISSO_OPTIMA, DESCRIZIONE_CLIENTE_OPTIMA, CATALOGHI_OPTIMA } from "../listini/optima";
import { SCHEDE_CHIRENTI } from "../listini/chirenti";
import { PREFISSO_ALZ_PVC, PREFISSO_ALZ_PVCALU, PREFISSO_ALZ_ALU, PREFISSO_ALZ_LEGNO, CATALOGHI_ALZANTI, DESCRIZIONE_SCHEDA_ALZANTI } from "../listini/alzanti";
import { SCHEDE_VETRATE } from "../listini/schede-vetrate";
import { PREFISSO_ZENITH, DESCRIZIONE_CLIENTE_ZENITH, CATALOGHI_ZENITH } from "../listini/zenith";
import { PREFISSO_FIDRA, DESCRIZIONE_CLIENTE_FIDRA, CATALOGHI_FIDRA } from "../listini/fidra";
import { PREFISSO_LUCILLA, DESCRIZIONE_CLIENTE_LUCILLA, CATALOGHI_LUCILLA } from "../listini/lucilla";
import { PREFISSO_KOPEN, DESCRIZIONE_CLIENTE_KOPEN, CATALOGHI_KOPEN } from "../listini/kopen";
import { PREFISSO_NUVOLA, DESCRIZIONE_CLIENTE_NUVOLA, CATALOGHI_NUVOLA } from "../listini/nuvola";
import { PREFISSO_PANAREA, DESCRIZIONE_CLIENTE_PANAREA, CATALOGHI_PANAREA } from "../listini/panarea";
import { PREFISSO_VERANDA, DESCRIZIONE_CLIENTE_VERANDA, CATALOGHI_VERANDA } from "../listini/veranda";
import { PREFISSO_TEMPRA, DESCRIZIONE_CLIENTE_TEMPRA, CATALOGHI_TEMPRA } from "../listini/tempra";
import { PREFISSO_PAVGAL, DESCRIZIONE_CLIENTE_PAVGAL, CATALOGHI_PAVGAL } from "../listini/pavimenti-galleggianti";
import { PREFISSO_RETRA, DESCRIZIONE_CLIENTE_RETRA, CATALOGHI_RETRA } from "../listini/retra";
import { PREFISSO_CELINI, DESCRIZIONE_CLIENTE_CELINI, CATALOGHI_CELINI } from "../listini/celini";
import { PREFISSO_PORTE_ECO, DESCRIZIONE_CLIENTE_PORTE_ECO, CATALOGHI_PORTE_ECO } from "../listini/porte-eco";
import { PREFISSO_ECLYPSER, PREFISSO_FOXGARDEN, DESCRIZIONE_CLIENTE_ECLYPSER, DESCRIZIONE_CLIENTE_FOXGARDEN, CATALOGHI_ECLYPSER, CATALOGHI_FOXGARDEN } from "../listini/eclypser-foxgarden";
import { PREFISSO_FENIX, PREFISSO_FENIX_TV, DESCRIZIONE_CLIENTE_FENIX, DESCRIZIONE_CLIENTE_FENIX_TV, CATALOGHI_FENIX, CATALOGHI_FENIX_TV } from "../listini/fenix";
import { PREFISSO_LUMEN, DESCRIZIONE_CLIENTE_LUMEN, CATALOGHI_LUMEN } from "../listini/lumen";
import { PREFISSO_PLASMA30WOOD, DESCRIZIONE_CLIENTE_PLASMA30WOOD, CATALOGHI_PLASMA30WOOD } from "../listini/plasma30wood";
import { PREFISSO_SLIM_PVC, PREFISSO_SLIM_ALU, DESCRIZIONE_CLIENTE_PLASMA30SLIM, CATALOGHI_PLASMA30SLIM } from "../listini/plasma30slim";
import { SCHEDE_TAPPARELLE, CATALOGHI_TAPPARELLE } from "../listini/tapparelle-schede";
import { PREFISSO_PLASMA30, PREFISSO_PLASMA30_TV, DESCRIZIONE_CLIENTE_PLASMA30, DESCRIZIONE_CLIENTE_PLASMA30_TV, CATALOGHI_PLASMA30 } from "../listini/plasma30";

export type SchedaCliente = {
  /** chiave del listino (una scheda per listino) */
  chiave: string;
  nome: string;
  descrizione: string;
  /** PDF pubblico (cartella public) */
  pdf: string;
  /** pagine del PDF come immagini, per stamparle in fondo all'offerta */
  pagine: string[];
};

const pagine = (cartella: string, n: number) => Array.from({ length: n }, (_, i) => `${cartella}/pagine/p-${i + 1}.jpg`);

const SCHEDE: { prefisso: string; scheda: SchedaCliente }[] = [
  // Alzanti scorrevoli: una scheda P&C per materiale (PVC, PVC-alluminio, alluminio)
  ...([["PVC", PREFISSO_ALZ_PVC, "alzante-pvc"], ["PVCALU", PREFISSO_ALZ_PVCALU, "alzante-pvcalu"], ["ALU", PREFISSO_ALZ_ALU, "alzante-alu"], ["LEGNO", PREFISSO_ALZ_LEGNO, "alzante-legno"]] as const).map(([m, prefisso, cartella]) => ({
    prefisso,
    scheda: { chiave: `ALZANTE_${m}`, nome: CATALOGHI_ALZANTI[m][0].nome, descrizione: DESCRIZIONE_SCHEDA_ALZANTI[m], pdf: CATALOGHI_ALZANTI[m][0].url, pagine: pagine(`/cataloghi/${cartella}`, 1) },
  })),
  {
    prefisso: PREFISSO_CELINI,
    scheda: { chiave: "CELINI", nome: CATALOGHI_CELINI[0].nome, descrizione: DESCRIZIONE_CLIENTE_CELINI, pdf: CATALOGHI_CELINI[0].url, pagine: pagine("/cataloghi/celini", 1) },
  },
  {
    prefisso: PREFISSO_PORTE_ECO,
    scheda: { chiave: "PORTEECO", nome: CATALOGHI_PORTE_ECO[0].nome, descrizione: DESCRIZIONE_CLIENTE_PORTE_ECO, pdf: CATALOGHI_PORTE_ECO[0].url, pagine: pagine("/cataloghi/porte-eco", 2) },
  },
  {
    prefisso: PREFISSO_ECLYPSER,
    scheda: { chiave: "ECLYPSER", nome: CATALOGHI_ECLYPSER[0].nome, descrizione: DESCRIZIONE_CLIENTE_ECLYPSER, pdf: CATALOGHI_ECLYPSER[0].url, pagine: pagine("/cataloghi/eclypser", 2) },
  },
  {
    prefisso: PREFISSO_FOXGARDEN,
    scheda: { chiave: "FOXGARDEN", nome: CATALOGHI_FOXGARDEN[0].nome, descrizione: DESCRIZIONE_CLIENTE_FOXGARDEN, pdf: CATALOGHI_FOXGARDEN[0].url, pagine: pagine("/cataloghi/fox-garden", 2) },
  },
  {
    prefisso: PREFISSO_OPTIMA,
    scheda: { chiave: "OPTIMA", nome: CATALOGHI_OPTIMA[0].nome, descrizione: DESCRIZIONE_CLIENTE_OPTIMA, pdf: CATALOGHI_OPTIMA[0].url, pagine: pagine("/cataloghi/optima", 8) },
  },
  {
    prefisso: PREFISSO_ZENITH,
    scheda: { chiave: "ZENITH", nome: CATALOGHI_ZENITH[0].nome, descrizione: DESCRIZIONE_CLIENTE_ZENITH, pdf: CATALOGHI_ZENITH[0].url, pagine: pagine("/cataloghi/zenith", 1) },
  },
  {
    prefisso: PREFISSO_FIDRA,
    scheda: { chiave: "FIDRA", nome: CATALOGHI_FIDRA[0].nome, descrizione: DESCRIZIONE_CLIENTE_FIDRA, pdf: CATALOGHI_FIDRA[0].url, pagine: pagine("/cataloghi/fidra", 2) },
  },
  // Plasma 30: stessa scheda per doppio e triplo vetro (stessa chiave: allegata una volta sola), descrizione diversa
  {
    prefisso: PREFISSO_PLASMA30,
    scheda: { chiave: "PLASMA30", nome: CATALOGHI_PLASMA30[0].nome, descrizione: DESCRIZIONE_CLIENTE_PLASMA30, pdf: CATALOGHI_PLASMA30[0].url, pagine: pagine("/cataloghi/plasma30", 16) },
  },
  {
    prefisso: PREFISSO_PLASMA30_TV,
    scheda: { chiave: "PLASMA30", nome: CATALOGHI_PLASMA30[0].nome, descrizione: DESCRIZIONE_CLIENTE_PLASMA30_TV, pdf: CATALOGHI_PLASMA30[0].url, pagine: pagine("/cataloghi/plasma30", 16) },
  },
  // Fenix: una scheda per zona climatica (K PVC-alluminio doppio vetro / triplo vetro); in offerta le prime 9 pagine, il PDF intero resta nel link
  {
    prefisso: PREFISSO_FENIX_TV,
    scheda: { chiave: "FENIXTV", nome: CATALOGHI_FENIX_TV[0].nome, descrizione: DESCRIZIONE_CLIENTE_FENIX_TV, pdf: CATALOGHI_FENIX_TV[0].url, pagine: pagine("/cataloghi/fenix-triplo", 9) },
  },
  {
    prefisso: PREFISSO_FENIX,
    scheda: { chiave: "FENIX", nome: CATALOGHI_FENIX[0].nome, descrizione: DESCRIZIONE_CLIENTE_FENIX, pdf: CATALOGHI_FENIX[0].url, pagine: pagine("/cataloghi/fenix-k", 9) },
  },
  // Lumen K (PVC-alluminio): una scheda P&C di una pagina per tutte le tipologie
  {
    prefisso: PREFISSO_LUMEN,
    scheda: { chiave: "LUMENK", nome: CATALOGHI_LUMEN[0].nome, descrizione: DESCRIZIONE_CLIENTE_LUMEN, pdf: CATALOGHI_LUMEN[0].url, pagine: pagine("/cataloghi/lumen-k", 1) },
  },
  // Plasma 30 Wood (legno-alluminio): una scheda P&C di una pagina per tutte le tipologie
  {
    prefisso: PREFISSO_PLASMA30WOOD,
    scheda: { chiave: "PLASMAWOOD", nome: CATALOGHI_PLASMA30WOOD[0].nome, descrizione: DESCRIZIONE_CLIENTE_PLASMA30WOOD, pdf: CATALOGHI_PLASMA30WOOD[0].url, pagine: pagine("/cataloghi/plasma30-wood", 1) },
  },
  // Plasma 30 Slim in PVC e in PVC-alluminio: una scheda P&C di una pagina per versione
  ...([["PVC", PREFISSO_SLIM_PVC, "PLASMASLIM", "plasma30-slim"], ["ALU", PREFISSO_SLIM_ALU, "PLASMASLIMK", "plasma30-slim-alu"]] as const).map(([s, prefisso, chiave, cartella]) => ({
    prefisso,
    scheda: { chiave, nome: CATALOGHI_PLASMA30SLIM[s][0].nome, descrizione: DESCRIZIONE_CLIENTE_PLASMA30SLIM[s], pdf: CATALOGHI_PLASMA30SLIM[s][0].url, pagine: pagine(`/cataloghi/${cartella}`, 1) },
  })),
  // Pergola Lucilla: una scheda per tutte le configurazioni (parete, isola, patio, tiranti, trapezoidale)
  {
    prefisso: PREFISSO_LUCILLA,
    scheda: { chiave: "LUCILLA", nome: CATALOGHI_LUCILLA[0].nome, descrizione: DESCRIZIONE_CLIENTE_LUCILLA, pdf: CATALOGHI_LUCILLA[0].url, pagine: pagine("/cataloghi/lucilla", 2) },
  },
  // Pergole Nuvola, Panarea e Tempra: una scheda per tutte le versioni di ognuna
  {
    prefisso: PREFISSO_NUVOLA,
    scheda: { chiave: "NUVOLA", nome: CATALOGHI_NUVOLA[0].nome, descrizione: DESCRIZIONE_CLIENTE_NUVOLA, pdf: CATALOGHI_NUVOLA[0].url, pagine: pagine("/cataloghi/nuvola", 2) },
  },
  {
    prefisso: PREFISSO_PANAREA,
    scheda: { chiave: "PANAREA", nome: CATALOGHI_PANAREA[0].nome, descrizione: DESCRIZIONE_CLIENTE_PANAREA, pdf: CATALOGHI_PANAREA[0].url, pagine: pagine("/cataloghi/panarea", 2) },
  },
  {
    prefisso: PREFISSO_TEMPRA,
    scheda: { chiave: "TEMPRA", nome: CATALOGHI_TEMPRA[0].nome, descrizione: DESCRIZIONE_CLIENTE_TEMPRA, pdf: CATALOGHI_TEMPRA[0].url, pagine: pagine("/cataloghi/tempra", 2) },
  },
  // Pergola bioclimatica Retra: una scheda per tutte le configurazioni
  {
    prefisso: PREFISSO_RETRA,
    scheda: { chiave: "RETRA", nome: CATALOGHI_RETRA[0].nome, descrizione: DESCRIZIONE_CLIENTE_RETRA, pdf: CATALOGHI_RETRA[0].url, pagine: pagine("/cataloghi/cielo", 2) },
  },
  // Porta d'ingresso Fortis 90: una scheda per tutte le linee
  {
    prefisso: PREFISSO_KOPEN,
    scheda: { chiave: "KOPEN", nome: CATALOGHI_KOPEN[0].nome, descrizione: DESCRIZIONE_CLIENTE_KOPEN, pdf: CATALOGHI_KOPEN[0].url, pagine: pagine("/cataloghi/kopen", 2) },
  },
  // Tende veranda a doppio rullo: una scheda per tutte le versioni (base, TOP, frangivento)
  {
    prefisso: PREFISSO_VERANDA,
    scheda: { chiave: "VERANDA", nome: CATALOGHI_VERANDA[0].nome, descrizione: DESCRIZIONE_CLIENTE_VERANDA, pdf: CATALOGHI_VERANDA[0].url, pagine: pagine("/cataloghi/tende-veranda", 2) },
  },
  // Pavimenti galleggianti in gres da 20 mm (tutte le collezioni: una sola scheda)
  {
    prefisso: PREFISSO_PAVGAL,
    scheda: { chiave: "PAVGAL", nome: CATALOGHI_PAVGAL[0].nome, descrizione: DESCRIZIONE_CLIENTE_PAVGAL, pdf: CATALOGHI_PAVGAL[0].url, pagine: pagine("/cataloghi/pavimenti-galleggianti", 2) },
  },
  // Vetrate Chirenti (Book Pro Cam / Solco Pro Cam): scheda tecnica del sito chirenti.it, una per sistema (temperato e stratificato insieme)
  ...Object.values(SCHEDE_CHIRENTI).map((c) => ({
    prefisso: `VETRATA_${c.chiave}_`,
    scheda: { chiave: c.chiave, nome: c.nome, descrizione: c.descrizione, pdf: c.pdf, pagine: pagine(c.cartella, c.pagine) },
  })),
  // Tapparelle avvolgibili (Ariel, Zazà, Obliqua, Lupin, Bicolore, Panoramica, Soleil, Vega): una scheda P&C di 1 pagina per famiglia
  ...SCHEDE_TAPPARELLE.map((t) => ({
    prefisso: t.prefisso,
    scheda: { chiave: t.chiave, nome: t.nome, descrizione: t.descrizioneCliente, pdf: CATALOGHI_TAPPARELLE[t.chiave][0].url, pagine: pagine(`/cataloghi/${t.slug}`, 1) },
  })),
  // Vetrate panoramiche Scintilla e Brillante: una scheda ciascuna
  ...Object.values(SCHEDE_VETRATE).map((c) => ({
    prefisso: c.prefisso,
    scheda: { chiave: c.chiave, nome: c.nome, descrizione: c.descrizione, pdf: c.pdf, pagine: pagine(c.cartella, c.pagine) },
  })),
];

/** La scheda per il cliente del modello, o null se il listino non ne ha una. */
export function schedaCliente(tipologia: string): SchedaCliente | null {
  return SCHEDE.find((s) => tipologia.startsWith(s.prefisso))?.scheda ?? null;
}

/** Le schede dei prodotti di un'offerta, una sola volta ciascuna, nell'ordine delle righe. */
export function schedeDelleTipologie(tipologie: (string | null | undefined)[]): SchedaCliente[] {
  const viste = new Map<string, SchedaCliente>();
  for (const t of tipologie) {
    const s = t ? schedaCliente(t) : null;
    if (s && !viste.has(s.chiave)) viste.set(s.chiave, s);
  }
  return [...viste.values()];
}

/** Le schede da stampare e allegare: quelle dei prodotti con la spunta «allega», una volta ciascuna. */
export function schedeDaAllegare(righe: { tipologia?: string | null; allegaScheda: boolean }[]): SchedaCliente[] {
  return schedeDelleTipologie(righe.filter((r) => r.allegaScheda).map((r) => r.tipologia));
}

/** Tutte le schede tecniche P&C, una per chiave (per la pagina Cataloghi dei commerciali). */
export function tutteLeSchede(): SchedaCliente[] {
  const viste = new Map<string, SchedaCliente>();
  for (const s of SCHEDE) if (!viste.has(s.scheda.chiave)) viste.set(s.scheda.chiave, s.scheda);
  return [...viste.values()];
}
