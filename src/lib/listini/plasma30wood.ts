// Serramenti in LEGNO-ALLUMINIO PLASMA 30 WOOD (Ugo 11/12/2026: «ora facciamolo per i serramenti legno alluminio», nome «Plasma 30 Wood»).
// Un solo prodotto, sottogruppo «Legno-Alluminio — Plasma 30 Wood»: poi Finestre/Portefinestre e il tipo di anta, come Lumen K e Fenix.
// Le griglie larghezza × altezza (mm) in prisma/seed-data/plasma30wood_prodotti.json sono GIÀ PREZZO AL CLIENTE (listino × 0,5 × 3,2), con vetro di
// serie e gas argon, supplemento ferramenta delle 2 ante e maniglia compresi (scripts/listini/calcola_plasma30wood.py, regola verificata sul
// configurator del fornitore l'11/12/2026 su 22 misure). Colori a percentuale; altri vetri al m² di vetro sulla misura della riga (come Lumen K).
// Modulo puro: lo usano il caricamento automatico (plasma30wood-server.ts), la rotta api/admin/seed-plasma30wood, l'offerta e il selettore.
import { formeSpeciali } from "./serramenti-comuni";
import { UNITA_VETRO_ALZANTE } from "./alzanti";
import { VETRI_LUMEN } from "./lumen";

export const PREFISSO_PLASMA30WOOD = "PLASMAWOOD_";
export const SOTTOGRUPPO_PLASMA30WOOD = "Legno-Alluminio — Plasma 30 Wood";
export const VERSIONE_PLASMA30WOOD = "2026-12-11";
const RICARICO = 0.5 * 3.2;

export const ePlasma30Wood = (tipologia: string) => tipologia.startsWith(PREFISSO_PLASMA30WOOD);

type Apertura = { label: string; foto: string; descrizione: string; portafinestra: boolean; ante: number };
const APERTURE: Record<string, Apertura> = {
  F1A: { label: "Finestra 1 anta", foto: "f1a.webp", portafinestra: false, ante: 1, descrizione: "Finestra 1 anta (anta-ribalta)" },
  F2A: { label: "Finestra 2 ante", foto: "f2a.webp", portafinestra: false, ante: 2, descrizione: "Finestra 2 ante (anta-ribalta + anta)" },
  FF: { label: "Fisso (specchiatura fissa)", foto: "ff.webp", portafinestra: false, ante: 1, descrizione: "Specchiatura fissa" },
  W: { label: "Wasistas", foto: "w.webp", portafinestra: false, ante: 1, descrizione: "Specchiatura a wasistas" },
  PF1A: { label: "Portafinestra 1 anta", foto: "pf1a.webp", portafinestra: true, ante: 1, descrizione: "Portafinestra 1 anta, telaio su quattro lati" },
  PF1A_SOGLIA: { label: "Portafinestra 1 anta — soglia ribassata", foto: "pf1a-soglia.webp", portafinestra: true, ante: 1, descrizione: "Portafinestra 1 anta con soglia inferiore ribassata" },
  PF2A: { label: "Portafinestra 2 ante", foto: "pf2a.webp", portafinestra: true, ante: 2, descrizione: "Portafinestra 2 ante, telaio su quattro lati" },
  PF2A_SOGLIA: { label: "Portafinestra 2 ante — soglia ribassata", foto: "pf2a-soglia.webp", portafinestra: true, ante: 2, descrizione: "Portafinestra 2 ante con soglia inferiore ribassata" },
  PFF: { label: "Portafinestra fissa", foto: "ff.webp", portafinestra: true, ante: 1, descrizione: "Portafinestra a specchiatura fissa" },
};

export type TipologiaPlasma30Wood = Apertura & { apertura: string };

/** Le 9 tipologie Plasma 30 Wood. */
export const TIPOLOGIE_PLASMA30WOOD: Record<string, TipologiaPlasma30Wood> = Object.fromEntries(
  Object.entries(APERTURE).map(([k, a]) => [`${PREFISSO_PLASMA30WOOD}${k}`, { ...a, apertura: k }]),
);

export const labelPlasma30Wood = (tipologia: string) => {
  const t = TIPOLOGIE_PLASMA30WOOD[tipologia];
  return t ? `Plasma 30 Wood — ${t.label}` : null;
};

/** Listini degli optional: «PLASMAWOOD» comune + finestre o portefinestre (i vetri hanno prezzi diversi). */
export function listiniPlasma30Wood(tipologia: string): string[] {
  const t = TIPOLOGIE_PLASMA30WOOD[tipologia];
  if (!t) return [];
  return ["PLASMAWOOD", t.portafinestra ? "PLASMAWOOD_PF" : "PLASMAWOOD_F"];
}

export const GUIDA_PLASMA30WOOD =
  "Prezzo al cliente dalla griglia Plasma 30 Wood (misura uguale o subito superiore): vetro di serie con gas argon, ferramenta e maniglia comprese. " +
  "Colori a percentuale: legno interno e alluminio esterno nelle tinte standard compresi, special e a campione in più. " +
  "Altri vetri (tendina Vetri): prezzo al m² di vetro, calcolato in automatico sulla misura e sui pezzi della riga. Misure fuori griglia: chiedere fattibilità tecnica.";

export function descrizionePlasma30Wood(tipologia: string): string {
  const t = TIPOLOGIE_PLASMA30WOOD[tipologia];
  if (!t) return "";
  return `Serramento Plasma 30 Wood in legno-alluminio. ${t.descrizione}. Prezzo al cliente con vetro di serie basso emissivo e gas argon, ferramenta e maniglia compresi.`;
}

/** m² di vetro come il configurator del fornitore: 1 anta L × H; 2 ante 2 lastre (L − 6)/2 × H; portefinestre H − 6. Ogni lastra almeno 0,5 m². */
export function areaVetroPlasma30Wood(tipologia: string, larghezzaMm: number, altezzaMm: number): number | null {
  const t = TIPOLOGIE_PLASMA30WOOD[tipologia];
  if (!t || !(larghezzaMm > 0) || !(altezzaMm > 0)) return null;
  const l = t.ante > 1 ? (larghezzaMm - 6) / t.ante : larghezzaMm;
  const h = t.portafinestra ? altezzaMm - 6 : altezzaMm;
  const a = t.ante * Math.max(0.5, (Math.max(0, l) * Math.max(0, h)) / 1e6);
  return Math.round(a * 1000) / 1000;
}

/** Prezzo al cliente del cambio vetro per UN Plasma 30 Wood di quella misura. */
export function prezzoCambioVetroPlasma30Wood(valoreMq: number, tipologia: string, larghezzaMm: number, altezzaMm: number): { prezzo: number; area: number } | null {
  const area = areaVetroPlasma30Wood(tipologia, larghezzaMm, altezzaMm);
  if (area == null) return null;
  return { prezzo: Math.round(valoreMq * area * 100) / 100, area };
}

/** Vetri: stesso elenco di Lumen K. Cambio vetro = differenza di listino dal vetro di serie (il gas argon è già nel prezzo) × 0,5 × 3,2, mai sotto zero. */
export const LISTINO_VETRO_SERIE_PLASMA30WOOD = { F: 249.31, PF: 286.35 };
export const prezzoVetroPlasma30WoodMq = (listino: number, portafinestra: boolean) =>
  Math.round(Math.max(0, listino - LISTINO_VETRO_SERIE_PLASMA30WOOD[portafinestra ? "PF" : "F"]) * RICARICO * 100) / 100;

/** Colori interni (legno) ed esterni (alluminio): [nome, % sul prezzo], come nel configurator del fornitore. */
export const COLORI_INTERNI_PLASMA30WOOD: [string, number][] = [
  ["Frassino bianco RAL 9010 zero gloss", 0], ["Frassino tabacco zero gloss", 0], ["Frassino antracite zero gloss", 0],
  ["Frassino tinto castagno zero gloss", 0], ["Frassino tinto mogano zero gloss", 0], ["Frassino tinto noce scuro zero gloss", 0],
  ["Frassino tinto noce scuro", 0], ["Frassino tinto ciliegio", 0], ["Frassino tinto mogano", 0],
  ["Laccato bianco RAL 9010 poro aperto", 0], ["Laccato bianco RAL 9010 coprente", 0],
  ["Frassino tortora zero gloss", 10], ["Frassino grigio decapè zero gloss", 10], ["Frassino tinto rovere", 10], ["Frassino tinto wengè", 10],
  ["Frassino decapè", 10], ["Frassino tinto castagno", 10], ["Laccato avorio RAL 1013 poro aperto", 10], ["Laccato bianco neve", 10], ["Laccato grigio chiaro", 10],
  ["Tinta legno a campione", 30],
];
export const COLORI_ESTERNI_PLASMA30WOOD: [string, number][] = [
  ["Bianco opaco RAL 9010", 0], ["Bianco texture RAL 9010", 0], ["Avorio texture RAL 1013", 0], ["Grigio texture RAL 7001", 0],
  ["Grigio antracite texture RAL 7016", 0], ["Marrone texture RAL 8017", 0],
  ["Effetto legno noce venato", 5], ["Effetto legno noce gold", 5], ["Effetto legno ciliegio scuro", 5], ["Effetto legno rovere gold", 5],
  ["Marrone texture RAL 8014", 5], ["Nero texture RAL 9005", 5], ["Verde texture RAL 6005", 5], ["Grigio alluminio RAL 9006", 5],
  ["Grigio alluminio texture RAL 9006", 5], ["Grigio titanio marezzato", 5], ["Grigio antracite raggrinzato", 5], ["Bronzo chiaro", 5],
  ["Grigio opaco RAL 7001", 10], ["Verde opaco RAL 6005", 10], ["Marrone opaco RAL 8017", 10], ["Avorio ruvido RAL 1013", 10], ["Verde salvia opaco RAL 6021", 10],
  ["Verde puntinato", 10], ["Marrone puntinato", 10], ["Grigio titanio puntinato", 10], ["Rosso basco puntinato", 10],
  ["Bianco raggrinzato RAL 9010", 10], ["Verde marezzato RAL 6005", 10], ["Verde raggrinzato RAL 6005", 10], ["Marrone raggrinzato RAL 8017", 10],
  ["Anodizzato sabbia", 10], ["Effetto legno rovere gold in rilievo", 10], ["Effetto legno noce gold in rilievo", 10], ["Ghisa", 10], ["Bianco in rilievo", 10],
  ["Effetto legno rovere white", 10], ["Effetto legno noce fiammato", 10], ["Effetto legno ciliegio chiaro", 10], ["Effetto legno douglas", 10],
  ["Effetto legno castagno", 10], ["RAL a campione", 10], ["Effetto legno a campione", 10],
];

export type OptionalPlasma30Wood = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };

export function optionalPlasma30Wood(): OptionalPlasma30Wood[] {
  const colore = (categoria: string, [nome, v]: [string, number]): OptionalPlasma30Wood =>
    ({ categoria, nome, tipoPrezzo: v ? "PERCENTUALE" : "FISSO", valore: v, unita: null, listino: "PLASMAWOOD" });
  const vetri = (pf: boolean): OptionalPlasma30Wood[] => [
    { categoria: "Vetri", nome: pf ? "Vetro di serie 33.1/16/33.1 basso emissivo argon (compreso)" : "Vetro di serie 4/18/33.1 basso emissivo argon (compreso)", tipoPrezzo: "FISSO", valore: 0, unita: null, listino: pf ? "PLASMAWOOD_PF" : "PLASMAWOOD_F" },
    ...VETRI_LUMEN
      .filter(([, l]) => l > LISTINO_VETRO_SERIE_PLASMA30WOOD[pf ? "PF" : "F"])
      .map(([nome, l]): OptionalPlasma30Wood => ({ categoria: "Vetri", nome, tipoPrezzo: "FISSO", valore: prezzoVetroPlasma30WoodMq(l, pf), unita: UNITA_VETRO_ALZANTE, listino: pf ? "PLASMAWOOD_PF" : "PLASMAWOOD_F" })),
  ];
  return [
    ...COLORI_ESTERNI_PLASMA30WOOD.map((c) => colore("Colore esterno", c)),
    ...COLORI_INTERNI_PLASMA30WOOD.map((c) => colore("Colore interno", c)),
    ...vetri(false),
    ...vetri(true),
    ...formeSpeciali("PLASMAWOOD", false),
    { categoria: "Servizi al contratto", nome: "Autoscala dal 3° piano in su", tipoPrezzo: "FISSO", valore: 700, unita: null, listino: "PLASMAWOOD" },
    { categoria: "Servizi al contratto", nome: "Autoscala dal 7° piano in su", tipoPrezzo: "FISSO", valore: 900, unita: null, listino: "PLASMAWOOD" },
    { categoria: "Servizi al contratto", nome: "Pratica ENEA (gestione e presentazione)", tipoPrezzo: "FISSO", valore: 350, unita: null, listino: "PLASMAWOOD" },
  ];
}

export const CATALOGHI_PLASMA30WOOD = [{ nome: "Scheda tecnica Plasma 30 Wood (legno-alluminio)", url: "/cataloghi/plasma30-wood/Plasma-30-Wood-scheda-tecnica.pdf" }];

/** Descrizione tecnica breve per il cliente, stampata nell'offerta (dalla scheda tecnica P&C). */
export const DESCRIZIONE_CLIENTE_PLASMA30WOOD =
  "Serramento Plasma 30 Wood in legno-alluminio: struttura in alluminio a taglio termico con barrette in poliammide, rivestita all'interno da una cornice in legno di frassino. " +
  "Telaio fisso 80 mm e anta 96 mm, guarnizione centrale a giunto aperto. Trasmittanza telaio Uf 1,7 W/m²K, permeabilità all'aria classe 4, tenuta all'acqua 9A, " +
  "resistenza al vento C5, isolamento acustico fino a 42 dB. Vetrocamera basso emissivo con gas argon, ferramenta perimetrale antieffrazione con anta-ribalta e microaerazione.";
