// Report dei lead: quanti arrivano (giorno, settimana, mese), da dove, e a che punto sono (da lavorare, da ricontattare,
// appuntamento fissato, chiusi). Calcoli puri sulle date di Roma: testabili senza database.
import { FASI_APPUNTAMENTO } from "@/lib/automazioni/percorsi";
import { aggiungiGiorni, chiaveGiorno, giornoBreve, lunediDi, nomeMese } from "@/lib/calendario/tempo";

export type LeadRiga = {
  creatoIl: Date; canale: string; fase: string;
  appuntamentoIl: Date | null; richiamoIl: Date | null; scadenzaAzione: Date | null;
};

/** A che punto è un lead adesso (uno solo per lead: i totali tornano sempre). */
export type StatoLead = "DA_LAVORARE" | "DA_RICONTATTARE" | "APPUNTAMENTO" | "SVOLTO" | "NON_INTERESSATO" | "FUORI_REGIONE";
export const STATI: { chiave: StatoLead; nome: string }[] = [
  { chiave: "DA_LAVORARE", nome: "Da lavorare" },
  { chiave: "DA_RICONTATTARE", nome: "Da ricontattare" },
  { chiave: "APPUNTAMENTO", nome: "Appuntamento fissato" },
  { chiave: "SVOLTO", nome: "Appuntamento svolto" },
  { chiave: "NON_INTERESSATO", nome: "Non interessato" },
  { chiave: "FUORI_REGIONE", nome: "Fuori regione" },
];

export function statoLead(fase: string): StatoLead {
  if (fase === "APPUNTAMENTO_SVOLTO") return "SVOLTO";
  if (fase === "NON_INTERESSATO") return "NON_INTERESSATO";
  if (fase === "FUORI_REGIONE") return "FUORI_REGIONE";
  if (FASI_APPUNTAMENTO.includes(fase)) return "APPUNTAMENTO";
  if (fase === "DA_RICHIAMARE" || fase === "RECUPERO" || fase === "APPUNTAMENTO_ANNULLATO") return "DA_RICONTATTARE";
  return "DA_LAVORARE"; // NUOVO, IN_TARGET, CONTATTATO, NON_RISPONDE…
}

/** Ha avuto (o ha) un appuntamento fissato: anche se poi svolto o annullato. */
export const haAvutoAppuntamento = (l: Pick<LeadRiga, "fase" | "appuntamentoIl">) =>
  !!l.appuntamentoIl || FASI_APPUNTAMENTO.includes(l.fase) || l.fase === "APPUNTAMENTO_SVOLTO" || l.fase === "APPUNTAMENTO_ANNULLATO";

// ---- Quanti arrivano: per giorno, settimana, mese ----
export type Granularita = "giorno" | "settimana" | "mese";
export type RigaPeriodo = { chiave: string; etichetta: string; totale: number; perCanale: Record<string, number> };

function inizioPeriodo(g: Granularita, giorno: string): string {
  return g === "giorno" ? giorno : g === "settimana" ? lunediDi(giorno) : `${giorno.slice(0, 7)}-01`;
}
function precedente(g: Granularita, inizio: string): string {
  if (g === "giorno") return aggiungiGiorni(inizio, -1);
  if (g === "settimana") return aggiungiGiorni(inizio, -7);
  const [a, m] = inizio.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
}
function etichetta(g: Granularita, inizio: string, oggi: string): string {
  if (g === "giorno") return inizio === oggi ? "Oggi" : inizio === aggiungiGiorni(oggi, -1) ? "Ieri" : giornoBreve(inizio);
  if (g === "settimana") return `${inizio === lunediDi(oggi) ? "Questa settimana" : "Sett."} dal ${giornoBreve(inizio)}`;
  return nomeMese(inizio);
}

/** Ultimi `quanti` periodi (il più recente per primo, anche se vuoti) con i lead arrivati in ciascuno, divisi per canale. */
export function arriviPerPeriodo(lead: Pick<LeadRiga, "creatoIl" | "canale">[], g: Granularita, quanti: number, adesso = new Date()): RigaPeriodo[] {
  const oggi = chiaveGiorno(adesso);
  const righe: RigaPeriodo[] = [];
  let inizio = inizioPeriodo(g, oggi);
  for (let i = 0; i < quanti; i++) {
    righe.push({ chiave: inizio, etichetta: etichetta(g, inizio, oggi), totale: 0, perCanale: {} });
    inizio = precedente(g, inizio);
  }
  const indice = new Map(righe.map((r) => [r.chiave, r]));
  for (const l of lead) {
    const r = indice.get(inizioPeriodo(g, chiaveGiorno(l.creatoIl)));
    if (!r) continue;
    r.totale++;
    r.perCanale[l.canale] = (r.perCanale[l.canale] ?? 0) + 1;
  }
  return righe;
}

// ---- Periodi da scegliere per il quadro «a che punto sono» ----
export const PERIODI = [
  { chiave: "oggi", nome: "Oggi" },
  { chiave: "ieri", nome: "Ieri" },
  { chiave: "7", nome: "Ultimi 7 giorni" },
  { chiave: "settimana", nome: "Questa settimana" },
  { chiave: "mese", nome: "Questo mese" },
  { chiave: "mese-scorso", nome: "Mese scorso" },
  { chiave: "30", nome: "Ultimi 30 giorni" },
  { chiave: "90", nome: "Ultimi 90 giorni" },
] as const;
export type ChiavePeriodo = (typeof PERIODI)[number]["chiave"];
export const periodoValido = (s?: string | null): ChiavePeriodo => (PERIODI.find((p) => p.chiave === s)?.chiave ?? "30");

/** Primo giorno (incluso) e giorno dopo l'ultimo (escluso), in chiavi «AAAA-MM-GG» di Roma. */
export function intervallo(p: ChiavePeriodo, adesso = new Date()): { dal: string; al: string } {
  const oggi = chiaveGiorno(adesso);
  const domani = aggiungiGiorni(oggi, 1);
  switch (p) {
    case "oggi": return { dal: oggi, al: domani };
    case "ieri": return { dal: aggiungiGiorni(oggi, -1), al: oggi };
    case "7": return { dal: aggiungiGiorni(oggi, -6), al: domani };
    case "settimana": return { dal: lunediDi(oggi), al: domani };
    case "mese": return { dal: `${oggi.slice(0, 7)}-01`, al: domani };
    case "mese-scorso": { const dal = precedente("mese", `${oggi.slice(0, 7)}-01`); return { dal, al: `${oggi.slice(0, 7)}-01` }; }
    case "90": return { dal: aggiungiGiorni(oggi, -89), al: domani };
    default: return { dal: aggiungiGiorni(oggi, -29), al: domani };
  }
}

// ---- A che punto sono, per canale ----
export type RigaCanale = {
  canale: string; arrivati: number; perStato: Record<StatoLead, number>;
  conAppuntamento: number;     // hanno avuto un appuntamento (fissato, svolto o poi annullato)
  appuntamentiFuturi: number;  // appuntamenti ancora da fare, con la data
  richiamiScaduti: number;     // da ricontattare con la data già passata
};
const vuoti = (): Record<StatoLead, number> => ({ DA_LAVORARE: 0, DA_RICONTATTARE: 0, APPUNTAMENTO: 0, SVOLTO: 0, NON_INTERESSATO: 0, FUORI_REGIONE: 0 });

/** Lead arrivati nell'intervallo, per canale e con la loro situazione di adesso. Prima riga di coda: TOTALE. */
export function perCanale(lead: LeadRiga[], dal: string, al: string, adesso = new Date()): { righe: RigaCanale[]; totale: RigaCanale } {
  const nuova = (canale: string): RigaCanale => ({ canale, arrivati: 0, perStato: vuoti(), conAppuntamento: 0, appuntamentiFuturi: 0, richiamiScaduti: 0 });
  const mappa = new Map<string, RigaCanale>();
  const totale = nuova("TOTALE");
  for (const l of lead) {
    const g = chiaveGiorno(l.creatoIl);
    if (g < dal || g >= al) continue;
    const r = mappa.get(l.canale) ?? nuova(l.canale);
    mappa.set(l.canale, r);
    const st = statoLead(l.fase);
    const futuro = st === "APPUNTAMENTO" && !!l.appuntamentoIl && l.appuntamentoIl.getTime() > adesso.getTime();
    const scaduto = st === "DA_RICONTATTARE" && (l.richiamoIl ?? l.scadenzaAzione) !== null && (l.richiamoIl ?? l.scadenzaAzione)!.getTime() < adesso.getTime();
    for (const x of [r, totale]) {
      x.arrivati++; x.perStato[st]++;
      if (haAvutoAppuntamento(l)) x.conAppuntamento++;
      if (futuro) x.appuntamentiFuturi++;
      if (scaduto) x.richiamiScaduti++;
    }
  }
  return { righe: [...mappa.values()].sort((a, b) => b.arrivati - a.arrivati), totale };
}
