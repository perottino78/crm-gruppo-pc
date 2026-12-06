// Cambio filtri periodico dei depuratori Purafonte (richiesta di Ugo, 5/12/2026). Modulo puro: date e testi, nessun database.
//
// Ogni anno (di serie 12 mesi dalla fine posa o dall'ultimo cambio) il cliente riceve tre email: UN MESE prima della scadenza, 15 GIORNI prima
// e il giorno della scadenza. UN MESE prima, lo stesso giorno della prima email al cliente, ne sono avvisati anche l'ufficio ordini (Laura) e l'amministrazione, che chiamano il cliente,
// fissano il cambio e lo mettono nel calendario. Le date sono «chiavi giorno» di Roma («AAAA-MM-GG»).

import { aggiungiGiorni } from "@/lib/calendario/tempo";

export const MESI_CAMBIO_FILTRI = 12;
/** Le email partono da quest'ora di Roma in poi (mai di notte). */
export const ORA_INIZIO_AVVISI = 8;
/** L'ufficio è avvisato un mese prima (come il cliente): da qui in poi il cambio è «da fissare». */
export const GIORNI_AVVISO_UFFICIO = 30;
/** Contatti di Purafonte (Ugo 5/12/2026): gli avvisi del cambio filtri partono da info@ e portano questi numeri. */
export const CONTATTI_PURAFONTE = {
  telefono: "011 016 3002",
  cellulare: "393 138 8207",
  email: process.env.EMAIL_PURAFONTE || "info@purafonte.com",
  sito: "https://www.purafonte.com",
};
export const TITOLO_TASK_FILTRI = "💧 Cambio filtri Purafonte";

const due = (n: number) => String(n).padStart(2, "0");

/** Somma (o toglie) mesi a un giorno: il 31 gennaio + 1 mese = 28 febbraio. */
export function piuMesi(chiave: string, n: number): string {
  const [y, m, g] = chiave.split("-").map(Number);
  const indice = (y * 12 + (m - 1)) + n;
  const anno = Math.floor(indice / 12);
  const mese = indice % 12;
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0)).getUTCDate();
  return `${anno}-${due(mese + 1)}-${due(Math.min(g, ultimo))}`;
}

/** Scadenza del prossimo cambio: la data di partenza più i mesi dell'intervallo (di serie 12). */
export const scadenzaFiltri = (baseChiave: string, mesi = MESI_CAMBIO_FILTRI) => piuMesi(baseChiave, Math.max(1, Math.round(mesi)));

/** Giorni da oggi alla scadenza (negativo = scaduta da n giorni). */
export function giorniAlla(scadenza: string, oggi: string): number {
  const t = (c: string) => { const [y, m, g] = c.split("-").map(Number); return Date.UTC(y, m - 1, g); };
  return Math.round((t(scadenza) - t(oggi)) / 86_400_000);
}

export type CalendarioAvvisi = { cliente1: string; cliente2: string; cliente3: string; ufficio: string };

/** I giorni in cui scattano gli avvisi: cliente a −1 mese, −15 giorni e alla scadenza; ufficio a −1 mese (insieme alla prima email al cliente). */
export function calendarioAvvisi(scadenza: string): CalendarioAvvisi {
  return {
    cliente1: piuMesi(scadenza, -1),
    cliente2: aggiungiGiorni(scadenza, -15),
    cliente3: scadenza,
    ufficio: piuMesi(scadenza, -1),
  };
}

export type AvvisiFatti = { cliente1: boolean; cliente2: boolean; cliente3: boolean; ufficio: boolean };

/**
 * Cosa spedire oggi. Se il controllo ha saltato dei giorni (o il ciclo è nato tardi) parte solo l'ULTIMO avviso al cliente dovuto:
 * quelli prima si segnano come saltati, così nessuno riceve più email tutte insieme.
 */
export function avvisiDovuti(scadenza: string, oggi: string, fatti: AvvisiFatti): { cliente: 1 | 2 | 3 | null; saltati: (1 | 2)[]; ufficio: boolean } {
  const cal = calendarioAvvisi(scadenza);
  const date: [1 | 2 | 3, string, boolean][] = [[1, cal.cliente1, fatti.cliente1], [2, cal.cliente2, fatti.cliente2], [3, cal.cliente3, fatti.cliente3]];
  const dovuti = date.filter(([, giorno, fatto]) => !fatto && oggi >= giorno).map(([n]) => n);
  const cliente = dovuti.length ? dovuti[dovuti.length - 1] : null;
  return { cliente, saltati: dovuti.filter((n): n is 1 | 2 => n !== cliente && n !== 3), ufficio: !fatti.ufficio && oggi >= cal.ufficio };
}

const dataLunga = (chiave: string) => {
  const [y, m, g] = chiave.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, g, 12)).toLocaleDateString("it-IT", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
};

export type DatiMailFiltri = { cliente: string; scadenza: string; telefono?: string; numeroAvviso: 1 | 2 | 3 };

/** Email al cliente: è ora di cambiare i filtri, chiami l'ufficio. */
export function mailClienteFiltri(d: DatiMailFiltri): { oggetto: string; testo: string } {
  const tel = d.telefono ?? CONTATTI_PURAFONTE.telefono;
  const nome = (d.cliente || "").trim() || "cliente";
  const quando = dataLunga(d.scadenza);
  const frase = d.numeroAvviso === 1
    ? `tra circa un mese, il ${quando}, scade l'anno di utilizzo dei filtri del suo depuratore Purafonte: è il momento di programmare il cambio.`
    : d.numeroAvviso === 2
      ? `mancano 15 giorni alla scadenza dei filtri del suo depuratore Purafonte (${quando}). Non abbiamo ancora fissato il cambio con lei.`
      : `oggi, ${quando}, scade l'anno di utilizzo dei filtri del suo depuratore Purafonte. Per continuare a bere acqua sempre pura è il momento di cambiarli.`;
  const oggetto = d.numeroAvviso === 1
    ? "Purafonte: è ora di cambiare i filtri del suo depuratore"
    : d.numeroAvviso === 2
      ? "Purafonte: mancano 15 giorni al cambio dei filtri"
      : "Purafonte: oggi scade il cambio dei filtri del suo depuratore";
  return {
    oggetto,
    testo: `Gentile ${nome},\n\n${frase}\n\nI filtri vanno sostituiti una volta all'anno: è ciò che mantiene l'acqua pulita e il depuratore in perfetta efficienza.\n\nLa preghiamo di contattare il nostro ufficio al numero ${tel} (o su WhatsApp/cellulare al ${CONTATTI_PURAFONTE.cellulare}): fisseremo insieme il giorno in cui il nostro tecnico passerà a cambiarli.\n\nCordiali saluti,\nPurafonte\nTel. ${tel} · Cell. ${CONTATTI_PURAFONTE.cellulare}\n${CONTATTI_PURAFONTE.email} · ${CONTATTI_PURAFONTE.sito}`,
  };
}

export type DatiAvvisoUfficio = { cliente: string; pratica: string; scadenza: string; telefono?: string | null; email?: string | null; link: string };

/** Avviso interno per Laura e l'amministrazione: chiamare il cliente e fissare il cambio. */
export function testoUfficioFiltri(d: DatiAvvisoUfficio): { titolo: string; testo: string } {
  const contatti = [d.telefono ? `tel. ${d.telefono}` : "telefono mancante", d.email ? d.email : "email mancante"].join(" · ");
  return {
    titolo: `${TITOLO_TASK_FILTRI}: chiamare ${d.cliente} entro il ${dataLunga(d.scadenza)}`,
    testo: `Pratica ${d.pratica} · ${d.cliente}: tra un mese (${dataLunga(d.scadenza)}) scade il cambio filtri del depuratore Purafonte.\nContatti: ${contatti}.\nChiamare il cliente, fissare il giorno del cambio e metterlo nel calendario dalla pagina «Cambio filtri Purafonte» (Assistenza): ${d.link}`,
  };
}

/** Stato mostrato in elenco: da fissare adesso, in arrivo, scaduto. */
export function urgenzaFiltri(scadenza: string, oggi: string): "SCADUTO" | "DA_FISSARE" | "IN_ARRIVO" | "LONTANO" {
  const g = giorniAlla(scadenza, oggi);
  if (g < 0) return "SCADUTO";
  if (g <= GIORNI_AVVISO_UFFICIO) return "DA_FISSARE";
  if (g <= 45) return "IN_ARRIVO";
  return "LONTANO";
}

/** Pratiche importate da BConsole come P&C ma che in realtà sono Purafonte (Ugo 5/12/2026, pratica Giorgini): lo dice il testo del lavoro. */
export const eTestoPurafonte = (testo?: string | null) => /depurator|addolcitor|purafonte|osmosi|acqua potabile/i.test(testo ?? "");
