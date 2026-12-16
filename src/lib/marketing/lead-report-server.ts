// Report dei lead per email (giornaliero e mensile) e dati per la pagina: lettura dal database e invio. Mai bloccante.
import { prisma } from "@/lib/prisma";
import { aggiungiGiorni, chiaveGiorno, nomeGiorno, nomeMese, partiRoma } from "@/lib/calendario/tempo";
import { provenienzaDaFonte } from "@/lib/clienti/provenienza";
import { APP_URL, inviaMail, mailConfigurata } from "@/lib/mail/invio";
import { doppiLead, emailReportLead, perCanale, type GruppoDoppi, type LeadPerDoppi, type LeadRiga } from "./lead-report";

export const CHIAVI_REPORT_LEAD = {
  giornaliero: "report_lead_giornaliero",   // "0" = spento (di serie acceso)
  mensile: "report_lead_mensile",           // "0" = spento (di serie acceso)
  destinatari: "report_lead_destinatari",   // indirizzi separati da virgola
  ultimoGiorno: "report_lead_ultimo_giorno",
  ultimoMese: "report_lead_ultimo_mese",
};
export const DESTINATARIO_REPORT_LEAD = "ugo.perottino@gruppopec.com";
const ORA_INVIO = 8; // ora di Roma da cui parte il giornaliero (e il mensile il primo del mese)

export type ImpostazioniReportLead = { giornaliero: boolean; mensile: boolean; destinatari: string[] };
export async function impostazioniReportLead(): Promise<ImpostazioniReportLead> {
  const righe = await prisma.configurazione.findMany({ where: { chiave: { in: Object.values(CHIAVI_REPORT_LEAD) } } });
  const v = (k: string) => righe.find((r) => r.chiave === k)?.valore;
  const destinatari = (v(CHIAVI_REPORT_LEAD.destinatari) ?? "").split(/[,;\s]+/).map((x) => x.trim()).filter((x) => /.+@.+\..+/.test(x));
  return { giornaliero: v(CHIAVI_REPORT_LEAD.giornaliero) !== "0", mensile: v(CHIAVI_REPORT_LEAD.mensile) !== "0", destinatari: destinatari.length ? destinatari : [DESTINATARIO_REPORT_LEAD] };
}

/** Lead con i soli campi che servono ai conti (mai note, risposte del modulo o altro). Se `da` manca, tutti. */
export async function leadPerReport(da?: Date) {
  const grezzi = await prisma.lead.findMany({
    where: da ? { createdAt: { gte: da } } : {},
    select: { id: true, nome: true, telefono: true, email: true, createdAt: true, fonte: true, fase: true, appuntamentoIl: true, richiamoIl: true, scadenzaAzione: true },
  });
  const lead: LeadRiga[] = grezzi.map((l) => ({ creatoIl: l.createdAt, canale: provenienzaDaFonte(l.fonte), fase: l.fase, appuntamentoIl: l.appuntamentoIl, richiamoIl: l.richiamoIl, scadenzaAzione: l.scadenzaAzione }));
  const perDoppi: LeadPerDoppi[] = grezzi.map((l) => ({ id: l.id, nome: l.nome, telefono: l.telefono, email: l.email, creatoIl: l.createdAt, canale: provenienzaDaFonte(l.fonte), fase: l.fase }));
  return { lead, perDoppi };
}

export async function doppiDelPeriodo(dal: string, al: string): Promise<GruppoDoppi[]> {
  const { perDoppi } = await leadPerReport();
  return doppiLead(perDoppi, dal, al);
}

/** Provenienze che di solito portano lead ma sono ferme da più di 7 giorni (solo quelle con almeno un lead negli ultimi 60 giorni). */
async function provenienzeFerme(adesso: Date) {
  const ultimi = await prisma.lead.groupBy({ by: ["fonte"], _max: { createdAt: true } });
  const perCanale = new Map<string, Date>();
  for (const x of ultimi) {
    const c = provenienzaDaFonte(x.fonte);
    if (x._max.createdAt && (!perCanale.has(c) || x._max.createdAt > perCanale.get(c)!)) perCanale.set(c, x._max.createdAt);
  }
  return [...perCanale.entries()]
    .map(([canale, d]) => ({ canale, giorni: Math.floor((adesso.getTime() - d.getTime()) / 86400000) }))
    .filter((f) => f.giorni > 7 && f.giorni <= 60).sort((a, b) => a.giorni - b.giorni);
}

/** Costruisce e manda un report. `giorno` = chiave del giorno da riassumere (ieri); `mese` = «AAAA-MM» (il mese scorso). */
async function mandaReport(tipo: "GIORNALIERO" | "MENSILE", periodo: { dal: string; al: string; etichetta: string }, adesso: Date, destinatari: string[]) {
  const { lead, perDoppi } = await leadPerReport();
  const { righe, totale } = perCanale(lead, periodo.dal, periodo.al, adesso);
  const tutti = perCanale(lead, "0000-01-01", "9999-12-31", adesso).totale;
  const mail = emailReportLead({
    tipo, etichetta: periodo.etichetta, totale, righe,
    daLavorareTotali: tutti.perStato.DA_LAVORARE, richiamiScadutiTotali: tutti.richiamiScaduti,
    fermi: await provenienzeFerme(adesso), doppi: doppiLead(perDoppi, periodo.dal, periodo.al), link: `${APP_URL}/marketing/lead`,
  });
  return inviaMail({ a: destinatari, oggetto: mail.oggetto, testo: mail.testo });
}

const giornoLungo = (g: string) => `${nomeGiorno(g)} ${+g.slice(8, 10)} ${nomeMese(g).split(" ")[0].toLowerCase()}`;

/**
 * Chiamato a ogni controllo periodico: manda il report del giorno prima (una volta al giorno, dalle 8 di Roma) e, il primo
 * del mese (o al primo controllo dopo), quello del mese scorso. `forza` = «Manda adesso» dalla pagina (non segna nulla).
 */
export async function inviaReportLead(opz: { adesso?: Date; forza?: "GIORNALIERO" | "MENSILE" } = {}) {
  const adesso = opz.adesso ?? new Date();
  const esito: Record<string, string> = {};
  const imp = await impostazioniReportLead();
  const oggi = chiaveGiorno(adesso);
  const prova = async (tipo: "GIORNALIERO" | "MENSILE") => {
    const periodo = tipo === "GIORNALIERO"
      ? { dal: aggiungiGiorni(oggi, -1), al: oggi, etichetta: giornoLungo(aggiungiGiorni(oggi, -1)) }
      : (() => { const primo = `${oggi.slice(0, 7)}-01`; const scorso = chiaveGiorno(new Date(Date.UTC(+oggi.slice(0, 4), +oggi.slice(5, 7) - 2, 15))); return { dal: `${scorso.slice(0, 7)}-01`, al: primo, etichetta: nomeMese(scorso).toLowerCase() }; })();
    return mandaReport(tipo, periodo, adesso, imp.destinatari);
  };
  if (opz.forza) {
    if (!(await mailConfigurata())) return { [opz.forza]: "posta non configurata" };
    const r = await prova(opz.forza);
    return { [opz.forza]: r.inviata ? "inviata" : r.motivo ?? "non inviata" };
  }
  if (partiRoma(adesso).ora < ORA_INVIO) return { motivo: "prima delle 8" };
  if (!(await mailConfigurata())) return { motivo: "posta non configurata (riprovo al prossimo controllo)" };
  const segna = (chiave: string, valore: string) => prisma.configurazione.upsert({ where: { chiave }, update: { valore }, create: { chiave, valore } });
  const letta = async (chiave: string) => (await prisma.configurazione.findUnique({ where: { chiave } }))?.valore;
  if (imp.giornaliero && (await letta(CHIAVI_REPORT_LEAD.ultimoGiorno)) !== oggi) {
    await segna(CHIAVI_REPORT_LEAD.ultimoGiorno, oggi); // si segna prima di spedire: niente doppioni se due controlli partono insieme
    const r = await prova("GIORNALIERO"); esito.giornaliero = r.inviata ? "inviata" : r.motivo ?? "non inviata";
  }
  const meseScorso = chiaveGiorno(new Date(Date.UTC(+oggi.slice(0, 4), +oggi.slice(5, 7) - 2, 15))).slice(0, 7);
  if (imp.mensile && (await letta(CHIAVI_REPORT_LEAD.ultimoMese)) !== meseScorso) {
    await segna(CHIAVI_REPORT_LEAD.ultimoMese, meseScorso);
    const r = await prova("MENSILE"); esito.mensile = r.inviata ? "inviata" : r.motivo ?? "non inviata";
  }
  return esito;
}
