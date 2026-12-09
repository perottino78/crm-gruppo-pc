// Cambio filtri periodico dei depuratori Purafonte: dati, avvisi automatici e calendario (richiesta di Ugo, 5/12/2026).
// Vale SOLO per le pratiche del marchio Purafonte. Le email non bloccano mai il lavoro.
import { prisma } from "@/lib/prisma";
import { inviaMail, APP_URL } from "@/lib/mail/invio";
import { chiaveGiorno, inizioGiorno, partiRoma } from "@/lib/calendario/tempo";
import { numeroCommessa } from "@/lib/commesse";
import { inviaMailPratica, mittentePurafonte } from "@/lib/pratica/mail-cliente-server";
import { CONTATTI_PURAFONTE, avvisiDovuti, mailClienteFiltri, ORA_INIZIO_AVVISI, scadenzaFiltri, testoUfficioFiltri, TITOLO_TASK_FILTRI, GIORNI_AVVISO_UFFICIO } from "./filtri";

/** Uffici che devono sapere della scadenza: ordini (Laura) e amministrazione. */
export const UFFICI_FILTRI = ["ORDINI", "AMMINISTRAZIONE"] as const;

export const eMarchioPurafonte = (nome?: string | null) => (nome ?? "").trim().toLowerCase() === "purafonte";

/** La pratica è del marchio Purafonte? */
export async function praticaPurafonte(commessaId: string): Promise<boolean> {
  const c = await prisma.commessa.findUnique({ where: { id: commessaId }, select: { brand: { select: { nome: true } } } });
  return eMarchioPurafonte(c?.brand.nome);
}

const log = (commessaId: string, utenteNome: string, testo: string) => prisma.commessaEvento.create({ data: { commessaId, utenteNome, testo } }).catch(() => undefined);

/**
 * Parte il giro dei filtri di una pratica Purafonte: la prima scadenza è dopo 12 mesi dalla data di partenza (di serie oggi = fine lavori).
 * Una sola volta per pratica (i cicli successivi nascono da «Cambio fatto»). Non lancia errori. Ritorna true se l'ha creato.
 */
export async function avviaCicloFiltri(commessaId: string, opz: { base?: string; utenteNome?: string; mesi?: number; scadenza?: string } = {}): Promise<boolean> {
  try {
    if (!(await praticaPurafonte(commessaId))) return false;
    const esiste = await prisma.cambioFiltri.count({ where: { commessaId } });
    if (esiste) return false;
    const base = opz.base && /^\d{4}-\d{2}-\d{2}$/.test(opz.base) ? opz.base : chiaveGiorno(new Date());
    // la scadenza si può scegliere a mano (Ugo 9/12/2026: pratiche importate con fine lavori già passata); di serie è base + 12 mesi
    const scad = opz.scadenza && /^\d{4}-\d{2}-\d{2}$/.test(opz.scadenza) ? opz.scadenza : scadenzaFiltri(base, opz.mesi);
    await prisma.cambioFiltri.create({ data: { commessaId, numero: 1, dataBase: inizioGiorno(base), scadenza: inizioGiorno(scad) } });
    await log(commessaId, opz.utenteNome ?? "Automatico", `💧 Cambio filtri Purafonte: primo cambio previsto il ${scad.split("-").reverse().join("/")} (il cliente riceverà le email di promemoria).`);
    return true;
  } catch (e) {
    console.error("avviaCicloFiltri", e);
    return false;
  }
}

async function chiudiTaskFiltri(commessaId: string, nome: string) {
  await prisma.taskPratica.updateMany({
    where: { commessaId, titolo: { startsWith: TITOLO_TASK_FILTRI }, completatoIl: null, stato: { notIn: ["COMPLETATO", "ANNULLATO"] } },
    data: { stato: "COMPLETATO", completatoIl: new Date(), completatoDaNome: nome },
  }).catch(() => undefined);
}

/**
 * Il cambio è stato fatto: si chiude e parte il giro dell'anno dopo (da oggi). Se `quando` manca vale oggi.
 */
export async function completaCambioFiltri(id: string, utenteNome: string, quando?: string): Promise<boolean> {
  const c = await prisma.cambioFiltri.findUnique({ where: { id } });
  if (!c || c.stato === "FATTO" || c.stato === "ANNULLATO") return false;
  const giorno = quando && /^\d{4}-\d{2}-\d{2}$/.test(quando) ? quando : chiaveGiorno(new Date());
  const preso = await prisma.cambioFiltri.updateMany({ where: { id, stato: { in: ["IN_ATTESA", "FISSATO"] } }, data: { stato: "FATTO", fattoIl: inizioGiorno(giorno), fattoDaNome: utenteNome } });
  if (preso.count !== 1) return false;
  const nuova = scadenzaFiltri(giorno);
  await prisma.cambioFiltri.create({ data: { commessaId: c.commessaId, numero: c.numero + 1, dataBase: inizioGiorno(giorno), scadenza: inizioGiorno(nuova) } });
  await chiudiTaskFiltri(c.commessaId, utenteNome);
  if (c.assistenzaId) await prisma.assistenza.updateMany({ where: { id: c.assistenzaId, stato: { notIn: ["RISOLTA", "ANNULLATA"] } }, data: { stato: "RISOLTA", risoltaIl: new Date(), esito: "Filtri cambiati" } });
  await log(c.commessaId, utenteNome, `💧 Cambio filtri n.${c.numero} fatto il ${giorno.split("-").reverse().join("/")}. Prossimo cambio: ${nuova.split("-").reverse().join("/")}.`);
  return true;
}

/** Il cambio si chiude da solo quando l'intervento collegato viene risolto (chiamata da aggiornaAssistenza). */
export async function dopoInterventoRisolto(assistenzaId: string, utenteNome: string): Promise<void> {
  try {
    const c = await prisma.cambioFiltri.findFirst({ where: { assistenzaId, stato: { in: ["IN_ATTESA", "FISSATO"] } }, select: { id: true } });
    if (c) await completaCambioFiltri(c.id, utenteNome);
  } catch (e) {
    console.error("dopoInterventoRisolto", e);
  }
}

/** Il cambio è fissato: nasce l'intervento di manutenzione (nel calendario dell'incaricato, con invito) e smettono gli avvisi al cliente. */
export async function fissaCambioFiltri(id: string, opz: { dataIntervento: Date; incaricatoId?: string | null; utenteNome: string }): Promise<{ ok: boolean; assistenzaId?: string; motivo?: string }> {
  const c = await prisma.cambioFiltri.findUnique({ where: { id }, include: { commessa: { select: { id: true, garanziaMesi: true, cliente: { select: { nome: true } } } } } });
  if (!c || (c.stato !== "IN_ATTESA" && c.stato !== "FISSATO")) return { ok: false, motivo: "Questo cambio non è più da fissare." };
  const ut = opz.incaricatoId ? await prisma.utente.findFirst({ where: { id: opz.incaricatoId, stato: "ATTIVO" }, select: { id: true, nome: true } }) : null;
  let assistenzaId = c.assistenzaId;
  if (assistenzaId) {
    await prisma.assistenza.update({ where: { id: assistenzaId }, data: { dataIntervento: opz.dataIntervento, assegnatoUtenteId: ut?.id ?? null, assegnatoNome: ut?.nome ?? null, stato: "PROGRAMMATA" } });
  } else {
    const a = await prisma.assistenza.create({ data: { commessaId: c.commessaId, tipo: "MANUTENZIONE", descrizione: `💧 Cambio filtri Purafonte (n.${c.numero}) — ${c.commessa.cliente.nome}`, prodotto: "Depuratore Purafonte", inGaranzia: false, dataIntervento: opz.dataIntervento, assegnatoUtenteId: ut?.id ?? null, assegnatoNome: ut?.nome ?? null, stato: "PROGRAMMATA", aperturaDa: opz.utenteNome } });
    assistenzaId = a.id;
  }
  await prisma.cambioFiltri.update({ where: { id }, data: { stato: "FISSATO", assistenzaId } });
  await chiudiTaskFiltri(c.commessaId, opz.utenteNome);
  if (ut) await import("@/lib/calendario/server").then((m) => m.inviaInvito(`ASSISTENZA:${assistenzaId}`)).catch(() => undefined);
  await log(c.commessaId, opz.utenteNome, `💧 Cambio filtri fissato per il ${opz.dataIntervento.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" })}${ut ? ` (${ut.nome})` : ""}.`);
  return { ok: true, assistenzaId: assistenzaId ?? undefined };
}

/** Una persona attiva per ufficio (la prima in ordine alfabetico), per assegnarle il task. */
async function destinatariUfficio() {
  const out: { ufficio: string; id: string; nome: string; email: string | null }[] = [];
  for (const ufficio of UFFICI_FILTRI) {
    const u = await prisma.utente.findFirst({ where: { ufficio, stato: "ATTIVO" }, orderBy: { nome: "asc" }, select: { id: true, nome: true, email: true } });
    if (u) out.push({ ufficio, ...u });
    else out.push({ ufficio, id: "", nome: "", email: null });
  }
  return out;
}

async function avvisaUfficio(c: { id: string; commessaId: string; scadenza: Date }) {
  const p = await prisma.commessa.findUnique({ where: { id: c.commessaId }, select: { numero: true, anno: true, cliente: { select: { nome: true, telefono: true, email: true } } } });
  if (!p) return;
  const scad = chiaveGiorno(c.scadenza);
  const t = testoUfficioFiltri({ cliente: p.cliente.nome, pratica: numeroCommessa({ numero: p.numero, anno: p.anno }), scadenza: scad, telefono: p.cliente.telefono, email: p.cliente.email, link: `${APP_URL}/assistenza/filtri` });
  for (const d of await destinatariUfficio()) {
    await prisma.taskPratica.create({ data: { commessaId: c.commessaId, faseChiave: null, titolo: t.titolo, descrizione: t.testo, ufficio: d.ufficio, assegnatoUtenteId: d.id || null, assegnatoNome: d.nome || null, creatoDa: "Automatico" } }).catch(() => undefined);
    if (d.email) await inviaMail({ a: [d.email], oggetto: `[CRM P&C] ${t.titolo}`, testo: `Ciao ${d.nome.split(" ")[0]},\n\n${t.testo}` }).catch(() => undefined);
  }
}

export type EsitoControlloFiltri = { cicliControllati: number; mailCliente: number; avvisiUfficio: number; saltati: number };

/**
 * Controllo periodico (ogni 5 minuti dal cron, ma lavora solo dalle 8 di Roma): per ogni cambio da fare manda l'avviso al cliente del giorno
 * (un mese prima, 15 giorni prima, alla scadenza) e, a un mese, avvisa anche ufficio ordini e amministrazione. Ogni avviso parte una volta sola.
 */
export async function controllaCambioFiltri(adesso = new Date()): Promise<EsitoControlloFiltri> {
  const esito: EsitoControlloFiltri = { cicliControllati: 0, mailCliente: 0, avvisiUfficio: 0, saltati: 0 };
  if (partiRoma(adesso).ora < ORA_INIZIO_AVVISI) return esito;
  const oggi = chiaveGiorno(adesso);
  // solo quelli che entro ~40 giorni scadono (o sono già scaduti): gli altri non hanno avvisi da mandare
  const limite = inizioGiorno(chiaveGiorno(new Date(adesso.getTime() + 40 * 86_400_000)));
  const cicli = await prisma.cambioFiltri.findMany({ where: { stato: "IN_ATTESA", scadenza: { lte: limite } }, select: { id: true, commessaId: true, scadenza: true, avvisoCliente1Il: true, avvisoCliente2Il: true, avvisoCliente3Il: true, avvisoUfficioIl: true, commessa: { select: { brand: { select: { nome: true } }, stato: true } } } });
  for (const c of cicli) {
    if (!eMarchioPurafonte(c.commessa.brand.nome) || c.commessa.stato === "ANNULLATA") continue;
    esito.cicliControllati++;
    const scad = chiaveGiorno(c.scadenza);
    const d = avvisiDovuti(scad, oggi, { cliente1: !!c.avvisoCliente1Il, cliente2: !!c.avvisoCliente2Il, cliente3: !!c.avvisoCliente3Il, ufficio: !!c.avvisoUfficioIl });
    const adessoDb = new Date();
    for (const n of d.saltati) {
      const r = await prisma.cambioFiltri.updateMany({ where: { id: c.id, [`avvisoCliente${n}Il`]: null }, data: { [`avvisoCliente${n}Il`]: adessoDb } });
      esito.saltati += r.count;
    }
    if (d.cliente) {
      const n = d.cliente;
      const preso = await prisma.cambioFiltri.updateMany({ where: { id: c.id, [`avvisoCliente${n}Il`]: null }, data: { [`avvisoCliente${n}Il`]: adessoDb } });
      if (preso.count === 1) {
        await inviaMailPratica(c.commessaId, `cambio filtri Purafonte (avviso ${n})`, (m) => mailClienteFiltri({ cliente: m.cliente, scadenza: scad, telefono: CONTATTI_PURAFONTE.telefono, numeroAvviso: n }), await mittentePurafonte());
        esito.mailCliente++;
      }
    }
    if (d.ufficio) {
      const preso = await prisma.cambioFiltri.updateMany({ where: { id: c.id, avvisoUfficioIl: null }, data: { avvisoUfficioIl: adessoDb } });
      if (preso.count === 1) {
        await avvisaUfficio(c);
        esito.avvisiUfficio++;
      }
    }
  }
  return esito;
}

export { GIORNI_AVVISO_UFFICIO };


/**
 * Sposta la scadenza di un cambio ancora da fare (Ugo 9/12/2026: clienti con fine lavori già passata). Se la nuova data è più in là,
 * gli avvisi già segnati come mandati si azzerano, così il cliente riceve quelli della nuova data.
 */
export async function cambiaScadenzaFiltri(id: string, nuova: string, utenteNome: string): Promise<{ ok: boolean; motivo?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nuova)) return { ok: false, motivo: "Scegli una data valida." };
  const c = await prisma.cambioFiltri.findUnique({ where: { id }, select: { commessaId: true, stato: true, scadenza: true } });
  if (!c || c.stato !== "IN_ATTESA") return { ok: false, motivo: "Si può spostare solo un cambio ancora da fare e non fissato." };
  const data = inizioGiorno(nuova);
  const piuAvanti = data.getTime() > c.scadenza.getTime();
  await prisma.cambioFiltri.update({ where: { id }, data: { scadenza: data, ...(piuAvanti ? { avvisoCliente1Il: null, avvisoCliente2Il: null, avvisoCliente3Il: null, avvisoUfficioIl: null } : {}) } });
  await log(c.commessaId, utenteNome, `💧 Cambio filtri Purafonte: scadenza spostata al ${nuova.split("-").reverse().join("/")}.`);
  return { ok: true };
}
