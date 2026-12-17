// Serramenti PLASMA 30 SLIM (Ugo 17/12/2026: «carichiamo i listini Plasma 30 PVC e PVC-alluminio», anta sottile «slim»).
// Due prodotti con le stesse aperture di Lumen K e Plasma 30 Wood, poi Finestre/Portefinestre e il tipo di anta:
//   «PVC — Plasma 30 Slim» (PLASMASLIM_) e «PVC Alluminio — Plasma 30 K» (PLASMASLIMK_, cover esterna in alluminio; nome scelto da Ugo il 17/12/2026).
// Le griglie larghezza × altezza (mm) in prisma/seed-data/plasma30slim_prodotti.json sono GIÀ PREZZO AL CLIENTE (listino × 0,5 × 3,2), con vetro di
// serie, maniglia e cerniere comprese (scripts/listini/calcola_plasma30slim.py, regola verificata sul configurator del fornitore il 17/12/2026
// su 12 misure). Colori a percentuale; altri vetri al m² di vetro sulla misura della riga (come Lumen K). Il fornitore non si nomina mai.
// Modulo puro: lo usano il caricamento automatico (plasma30slim-server.ts), la rotta api/admin/seed-plasma30slim, l'offerta e il selettore.
import { formeSpeciali } from "./serramenti-comuni";
import { accessoriPvc } from "./accessori-pvc";
import { UNITA_VETRO_ALZANTE } from "./alzanti";
import { VETRI_LUMEN, COLORI_INTERNI_LUMEN, COLORI_ESTERNI_LUMEN } from "./lumen";

export const PREFISSO_SLIM_PVC = "PLASMASLIM_";
export const PREFISSO_SLIM_ALU = "PLASMASLIMK_";
export const VERSIONE_PLASMA30SLIM = "2026-12-17b"; // b: la versione PVC-alluminio si chiama «Plasma 30 K»
const RICARICO = 0.5 * 3.2;

export type SerieSlim = "PVC" | "ALU";
/** Serie dalla tipologia, o null. «PLASMASLIM_» non comprende «PLASMASLIMK_» (dopo SLIM viene «_» o «K»). */
export function serieSlim(tipologia: string): SerieSlim | null {
  if (tipologia.startsWith(PREFISSO_SLIM_ALU)) return "ALU";
  if (tipologia.startsWith(PREFISSO_SLIM_PVC)) return "PVC";
  return null;
}
export const ePlasma30Slim = (tipologia: string) => serieSlim(tipologia) !== null;

export const SOTTOGRUPPO_SLIM: Record<SerieSlim, string> = { PVC: "PVC — Plasma 30 Slim", ALU: "PVC Alluminio — Plasma 30 K" };
const NOME: Record<SerieSlim, string> = { PVC: "Plasma 30 Slim PVC", ALU: "Plasma 30 K PVC-alluminio" };
const LISTINO: Record<SerieSlim, string> = { PVC: "PLASMASLIM", ALU: "PLASMASLIMK" };
const PREFISSO: Record<SerieSlim, string> = { PVC: PREFISSO_SLIM_PVC, ALU: PREFISSO_SLIM_ALU };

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

export type TipologiaSlim = Apertura & { apertura: string; serie: SerieSlim };

/** Le 18 tipologie: 9 in PVC e 9 in PVC-alluminio. */
export const TIPOLOGIE_PLASMA30SLIM: Record<string, TipologiaSlim> = Object.fromEntries(
  (["PVC", "ALU"] as const).flatMap((s) => Object.entries(APERTURE).map(([k, a]) => [`${PREFISSO[s]}${k}`, { ...a, apertura: k, serie: s }])),
);

export const labelPlasma30Slim = (tipologia: string) => {
  const t = TIPOLOGIE_PLASMA30SLIM[tipologia];
  return t ? `${NOME[t.serie]} — ${t.label}` : null;
};

/** Listino comune della serie (colori, accessori, servizi). */
export const listinoPlasma30Slim = (tipologia: string) => { const s = serieSlim(tipologia); return s ? LISTINO[s] : null; };

/** Listini degli optional: comune della serie + finestre o portefinestre (i vetri hanno prezzi diversi) + wasistas. */
export function listiniPlasma30Slim(tipologia: string): string[] {
  const t = TIPOLOGIE_PLASMA30SLIM[tipologia];
  if (!t) return [];
  const l = LISTINO[t.serie];
  return [l, t.portafinestra ? `${l}_PF` : `${l}_F`, ...(t.apertura === "W" ? [`${l}_WAS`] : [])];
}

export const GUIDA_PLASMA30SLIM =
  "Prezzo al cliente dalla griglia (misura uguale o subito superiore): vetro di serie, maniglia e cerniere comprese (nel Plasma 30 K in PVC-alluminio anche la cover esterna in alluminio). " +
  "Colori a percentuale: bianco in massa compreso, pellicole, RAL ed effetto legno in più. " +
  "Altri vetri (tendina Vetri): prezzo al m² di vetro, calcolato in automatico sulla misura e sui pezzi della riga. Misure fuori griglia: chiedere fattibilità tecnica.";

export function descrizionePlasma30Slim(tipologia: string): string {
  const t = TIPOLOGIE_PLASMA30SLIM[tipologia];
  if (!t) return "";
  const nome = t.serie === "ALU" ? "Plasma 30 K in PVC-alluminio" : "Plasma 30 Slim in PVC";
  const cover = t.serie === "ALU" ? ", cover esterna in alluminio" : "";
  return `Serramento ${nome} con anta sottile. ${t.descrizione}. Prezzo al cliente con vetro di serie basso emissivo e gas argon${cover}, maniglia e cerniere compresi.`;
}

/** m² di vetro come il configurator del fornitore: 1 anta (L − 92) × (H − 100); 2 ante 2 lastre (L − 190)/2 × (H − 100). Ogni lastra almeno 0,5 m². */
export function areaVetroPlasma30Slim(tipologia: string, larghezzaMm: number, altezzaMm: number): number | null {
  const t = TIPOLOGIE_PLASMA30SLIM[tipologia];
  if (!t || !(larghezzaMm > 0) || !(altezzaMm > 0)) return null;
  const l = t.ante > 1 ? (larghezzaMm - 190) / t.ante : larghezzaMm - 92;
  const a = t.ante * Math.max(0.5, (Math.max(0, l) * Math.max(0, altezzaMm - 100)) / 1e6);
  return Math.round(a * 1000) / 1000;
}

/** Prezzo al cliente del cambio vetro per UN Plasma 30 Slim / Plasma 30 K di quella misura. */
export function prezzoCambioVetroPlasma30Slim(valoreMq: number, tipologia: string, larghezzaMm: number, altezzaMm: number): { prezzo: number; area: number } | null {
  const area = areaVetroPlasma30Slim(tipologia, larghezzaMm, altezzaMm);
  if (area == null) return null;
  return { prezzo: Math.round(valoreMq * area * 100) / 100, area };
}

/** Vetri: stesso elenco di Lumen K. Cambio vetro = differenza di listino dal vetro di serie × 1,03 (argon) × 0,5 × 3,2, mai sotto zero. */
export const LISTINO_VETRO_SERIE_SLIM = { F: 249.31, PF: 286.35 };
export const prezzoVetroSlimMq = (listino: number, portafinestra: boolean) =>
  Math.round(Math.max(0, listino - LISTINO_VETRO_SERIE_SLIM[portafinestra ? "PF" : "F"]) * 1.03 * RICARICO * 100) / 100;

export type OptionalSlim = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };

export function optionalPlasma30Slim(): OptionalSlim[] {
  return (["PVC", "ALU"] as const).flatMap((s): OptionalSlim[] => {
    const L = LISTINO[s];
    const colore = (categoria: string, [nome, v]: [string, number]): OptionalSlim =>
      ({ categoria, nome, tipoPrezzo: v ? "PERCENTUALE" : "FISSO", valore: v, unita: null, listino: L });
    const vetri = (pf: boolean): OptionalSlim[] => [
      { categoria: "Vetri", nome: pf ? "Vetro di serie 33.1/16/33.1 basso emissivo argon (compreso)" : "Vetro di serie 4/18/33.1 basso emissivo argon (compreso)", tipoPrezzo: "FISSO", valore: 0, unita: null, listino: pf ? `${L}_PF` : `${L}_F` },
      ...VETRI_LUMEN
        .filter(([, l]) => l > LISTINO_VETRO_SERIE_SLIM[pf ? "PF" : "F"])
        .map(([nome, l]): OptionalSlim => ({ categoria: "Vetri", nome, tipoPrezzo: "FISSO", valore: prezzoVetroSlimMq(l, pf), unita: UNITA_VETRO_ALZANTE, listino: pf ? `${L}_PF` : `${L}_F` })),
    ];
    // PVC: profilo in PVC su entrambi i lati (pellicola interna ed esterna a parte); PVC-alluminio: interno PVC, esterno cover in alluminio
    const esterni: [string, number][] = s === "ALU" ? COLORI_ESTERNI_LUMEN : [["Uguale all'interno (bianco in massa)", 0], ...COLORI_INTERNI_LUMEN.filter(([n]) => n !== "Bianco in massa")];
    return [
      ...esterni.map((c) => colore("Colore esterno", c)),
      ...COLORI_INTERNI_LUMEN.map((c) => colore("Colore interno", c)),
      ...vetri(false),
      ...vetri(true),
      ...formeSpeciali(L, false),
      { categoria: "Accessori", nome: "Maniglia passante con cilindro europeo", tipoPrezzo: "FISSO", valore: 500, unita: null, listino: L },
      { categoria: "Accessori", nome: "Antifurto con cavo da 3 m (non scontabile)", tipoPrezzo: "FISSO", valore: 45, unita: null, listino: L },
      ...accessoriPvc({ tutti: L, f: `${L}_F`, pf: `${L}_PF`, was: `${L}_WAS` }),
      { categoria: "Servizi al contratto", nome: "Autoscala dal 3° piano in su", tipoPrezzo: "FISSO", valore: 700, unita: null, listino: L },
      { categoria: "Servizi al contratto", nome: "Autoscala dal 7° piano in su", tipoPrezzo: "FISSO", valore: 900, unita: null, listino: L },
      { categoria: "Servizi al contratto", nome: "Pratica ENEA (gestione e presentazione)", tipoPrezzo: "FISSO", valore: 350, unita: null, listino: L },
    ];
  });
}

export const CATALOGHI_PLASMA30SLIM: Record<SerieSlim, { nome: string; url: string }[]> = {
  PVC: [{ nome: "Scheda tecnica Plasma 30 Slim (PVC)", url: "/cataloghi/plasma30-slim/Plasma-30-Slim-PVC-scheda-tecnica.pdf" }],
  ALU: [{ nome: "Scheda tecnica Plasma 30 K (PVC-alluminio)", url: "/cataloghi/plasma30-slim-alu/Plasma-30-K-scheda-tecnica.pdf" }],
};
export const cataloghiPlasma30Slim = (tipologia: string) => { const s = serieSlim(tipologia); return s ? CATALOGHI_PLASMA30SLIM[s] : []; };

/** Descrizione tecnica breve per il cliente, stampata nell'offerta (dalla scheda tecnica P&C). */
export const DESCRIZIONE_CLIENTE_PLASMA30SLIM: Record<SerieSlim, string> = {
  PVC:
    "Serramento Plasma 30 Slim in PVC con anta a sezione ridotta: profilo multicamera con rinforzi in acciaio, superficie vetrata più ampia. " +
    "Trasmittanza telaio Uf 1,22 W/m²K, permeabilità all'aria classe 4, tenuta all'acqua E1200, resistenza al vento C5. " +
    "Vetrocamera basso emissivo con gas argon, ferramenta perimetrale con anta-ribalta e microaerazione.",
  ALU:
    "Serramento Plasma 30 K in PVC-alluminio: anta a sezione ridotta per una superficie vetrata più ampia, profilo in PVC con cover esterna in alluminio verniciato, rinforzi in acciaio. " +
    "Trasmittanza telaio Uf 1,22 W/m²K, permeabilità all'aria classe 4, tenuta all'acqua E1200, resistenza al vento C5. " +
    "Vetrocamera basso emissivo con gas argon, ferramenta perimetrale con anta-ribalta e microaerazione.",
};
