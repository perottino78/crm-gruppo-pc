// Motore delle campagne email: coda di invio a blocchi, avvisi di scadenza (3-2-1 giorni prima), disiscrizione.
// Le campagne sono indipendenti dalla pausa delle email automatiche dei lead: servono solo la posta (SMTP) e il clic su Invia.
import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";
import { inviaMail, invioMassivoPossibile, APP_URL } from "@/lib/mail/invio";
import { servizioInvio } from "@/lib/mail/servizio";
import { CONTATTI, htmlEmail, testoEmail, type EmailPronta } from "@/lib/automazioni/email";
import { whereCampagna, whereRaggiungibile, emailValida, personalizza, promemoriaDiOggi, leggiGiorniPromemoria, testoGiorni, conEsclusi, invioRimasti, minutiInizioInvio, giorniAllaScadenza, STATI_RICEVUTA, type FiltriCampagna } from "./regole";
import { daOraRoma, chiaveGiorno, inizioGiorno, partiRoma } from "@/lib/calendario/tempo";
import { linkConsensoCliente, linkInformativa } from "@/lib/privacy/consensi";
import { conPreheader, conTracciamento, htmlCampagna, testoDaHtml } from "@/lib/mail/tracciamento";
import { controllaRimbalzi } from "@/lib/mail/rimbalzi-server";
import { filtriSituazione } from "./situazione";
import { puoPartire } from "./coda";
import { INTESTAZIONE } from "@/lib/mail/rimbalzi";
import { assegnaGruppi } from "./abtest";

/** L'indirizzo della scheda è quello già rimbalzato? (se qualcuno lo corregge, si torna a scrivergli) */
const uguali = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
export const rimbalzato = (c: { email?: string | null; emailRimbalzata?: string | null }) => !!c.email && !!c.emailRimbalzata && c.email.trim().toLowerCase() === c.emailRimbalzata.trim().toLowerCase();

export const CHIAVE_PROMEMORIA_GIORNI = "campagne_promemoria_giorni";
export const CHIAVE_PROMEMORIA_A = "campagne_promemoria_a";
const CHIAVE_PROMEMORIA_RECUPERO = "recupero_promo_promemoria";
const CHIAVE_PROMO_FINO = "recupero_promo_fino"; // stessa chiave della promozione del recupero (automazioni/motore)
export const PROMEMORIA_A_DEFAULT = "marketing@gruppopec.com";

/** Impostazioni › Email automatiche: quante email di campagna al giorno (0 = senza limite) e da che ora (di Roma) si spedisce. */
export const CHIAVE_LIMITE_GIORNO = "campagne_limite_giorno";
export const CHIAVE_ORA_INVIO = "campagne_ora_invio";
const config = async (chiave: string) => (await prisma.configurazione.findUnique({ where: { chiave } }))?.valore ?? null;
const salvaConfig = (chiave: string, valore: string) => prisma.configurazione.upsert({ where: { chiave }, update: { valore }, create: { chiave, valore } });

export async function impostazioniPromemoria() {
  const [g, a] = await Promise.all([config(CHIAVE_PROMEMORIA_GIORNI), config(CHIAVE_PROMEMORIA_A)]);
  return { giorni: leggiGiorniPromemoria(g), a: (a ?? PROMEMORIA_A_DEFAULT).split(/[,;\s]+/).filter(emailValida) };
}

const SEGRETO = process.env.SESSION_SECRET || "gpc-2026-session-secret-x7f2-cambiami-in-produzione";
export const firmaCliente = (clienteId: string) => createHmac("sha256", SEGRETO).update(`disiscrivi-cliente:${clienteId}`).digest("hex").slice(0, 24);
export const linkDisiscrizioneCliente = (clienteId: string) => `${APP_URL}/api/disiscrizione?c=${encodeURIComponent(clienteId)}&t=${firmaCliente(clienteId)}`;

export async function disiscriviCliente(clienteId: string, firma: string): Promise<boolean> {
  if (!clienteId || firma !== firmaCliente(clienteId)) return false;
  const c = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true, disiscritto: true } });
  if (!c) return false;
  if (!c.disiscritto) await prisma.cliente.update({ where: { id: clienteId }, data: { disiscritto: true, disiscrittoIl: new Date() } });
  return true;
}

export const filtriDi = (c: { marchi: string[]; stati: string[]; categorie: string[]; provenienza: string | null; commercialeId: string | null; provincia: string | null; province?: string[]; comuni?: string[]; consenso?: string | null }): FiltriCampagna =>
  ({ marchi: c.marchi, stati: c.stati, categorie: c.categorie, provenienza: c.provenienza, commercialeId: c.commercialeId, provincia: c.provincia, province: c.province ?? [], comuni: c.comuni ?? [], consenso: c.consenso ?? null });

/** Filtri della campagna compresa la situazione (offerta non chiusa, ha comprato…), che va calcolata sul database. */
export async function filtriCampagna(c: Parameters<typeof filtriDi>[0] & { id?: string; situazione: string | null; offerteDal: Date | null; offerteAl: Date | null; escludiCampagne?: string[] }): Promise<FiltriCampagna> {
  const f: FiltriCampagna = { ...filtriDi(c), ...(await filtriSituazione(c)) };
  // «escludi chi ha già ricevuto»: clienti con un invio (fatto o in coda) nelle campagne scelte
  const altre = (c.escludiCampagne ?? []).filter((x) => x && x !== c.id);
  if (!altre.length) return f;
  const ricevute = await prisma.campagnaInvio.findMany({ where: { campagnaId: { in: altre }, stato: { in: STATI_RICEVUTA } }, select: { clienteId: true }, distinct: ["clienteId"] });
  return conEsclusi(f, ricevute.map((r) => r.clienteId));
}

/** Quanti clienti rientrano nei filtri e quanti si possono davvero raggiungere via email. */
export async function contaDestinatari(f: FiltriCampagna) {
  const base = whereCampagna(f);
  const [totale, raggiungibiliTutti, disiscritti, conRimbalzo] = await Promise.all([
    prisma.cliente.count({ where: base }),
    prisma.cliente.count({ where: { AND: [base, whereRaggiungibile] } }),
    prisma.cliente.count({ where: { AND: [base, { OR: [{ disiscritto: true }, { leadOrigine: { disiscritto: true } }] }] } }),
    prisma.cliente.findMany({ where: { AND: [base, whereRaggiungibile, { emailRimbalzata: { not: null } }] }, select: { email: true, emailRimbalzata: true } }),
  ]);
  const rimbalzati = conRimbalzo.filter(rimbalzato).length;
  const raggiungibili = raggiungibiliTutti - rimbalzati;
  return { totale, raggiungibili, disiscritti, rimbalzati, senzaEmail: Math.max(0, totale - raggiungibiliTutti - disiscritti) };
}

/** Quanti si raggiungono con gli altri filtri uguali, divisi per consenso al marketing (Ugo 28/12/2026: «con consenso · senza»). */
export async function contaPerConsenso(f: FiltriCampagna): Promise<{ con: number; senza: number }> {
  const [con, senza] = await Promise.all([contaDestinatari({ ...f, consenso: "CON" }), contaDestinatari({ ...f, consenso: "SENZA" })]);
  return { con: con.raggiungibili, senza: senza.raggiungibili };
}

/** Mette in coda i destinatari della campagna (chi l'ha già ricevuta non la riceve di nuovo). Ritorna quanti nuovi. */
export async function accodaCampagna(campagnaId: string, adesso = new Date()): Promise<number> {
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id: campagnaId } });
  const clienti = await prisma.cliente.findMany({ where: { AND: [whereCampagna(await filtriCampagna(c)), whereRaggiungibile] }, select: { id: true, email: true, emailRimbalzata: true } });
  const validi = clienti.filter((x) => emailValida(x.email) && !rimbalzato(x));
  // A/B test: i nuovi contatti si dividono in parti uguali fra i gruppi (chi l'ha già ricevuta resta nel suo)
  const varianti = c.abTest ? await prisma.campagnaVariante.findMany({ where: { campagnaId }, orderBy: { posizione: "asc" }, select: { id: true, _count: { select: { invii: true } } } }) : [];
  let gruppo = new Map<string, number>();
  if (varianti.length >= 2) {
    const gia = new Set((await prisma.campagnaInvio.findMany({ where: { campagnaId }, select: { clienteId: true } })).map((x) => x.clienteId));
    gruppo = assegnaGruppi(campagnaId, validi.filter((x) => !gia.has(x.id)).map((x) => x.id), varianti.map((v) => v._count.invii));
  }
  const r = await prisma.campagnaInvio.createMany({
    data: validi.map((x) => ({ campagnaId, clienteId: x.id, email: x.email!.trim().toLowerCase(), varianteId: gruppo.has(x.id) ? varianti[gruppo.get(x.id)!].id : null })),
    skipDuplicates: true,
  });
  await prisma.campagna.update({ where: { id: campagnaId }, data: { stato: "IN_INVIO", inviataIl: c.inviataIl ?? adesso } });
  return r.count;
}

type ContenutoCampagna = { oggetto: string; testo: string; preheader?: string | null; formato?: string | null; html?: string | null; tracciamento?: boolean | null };

/**
 * L'email della campagna per un cliente: oggetto e testo con {nome}, preheader, grafica P&C (o il template HTML
 * del marketing) e link per disiscriversi. Con `codiceTraccia` conta aperture e clic.
 */
export function emailCampagna(c: ContenutoCampagna, cliente: { id: string; nome: string; nomePersona?: string | null }, codiceTraccia?: string, campagnaId?: string) {
  // {informativa} = pagina pubblica dell'informativa privacy; {consenso} = link personale per dare il consenso al marketing
  const pers = (t: string) => personalizza(t, cliente.nome, cliente.nomePersona)
    .replace(/\{\s*informativa\s*\}/gi, linkInformativa())
    .replace(/\{\s*consenso\s*\}/gi, linkConsensoCliente(cliente.id, campagnaId));
  const link = { lead: "", disiscrizione: linkDisiscrizioneCliente(cliente.id) };
  const oggetto = pers(c.oggetto);
  let html: string, testo: string;
  if (c.formato === "HTML" && c.html?.trim()) {
    html = htmlCampagna(pers(c.html), link.disiscrizione);
    testo = `${testoDaHtml(html)}`;
  } else {
    const e: EmailPronta = { chiave: "campagna", versione: 1, categoria: "CLIENTE", oggetto, testo: pers(c.testo) };
    html = htmlEmail(e, link);
    testo = testoEmail(e, link);
  }
  html = conPreheader(html, c.preheader ? pers(c.preheader) : "");
  if (codiceTraccia && c.tracciamento !== false) html = conTracciamento(html, APP_URL, codiceTraccia);
  return { oggetto, testo, html };
}

/** Il contenuto da spedire: la versione del gruppo (A/B test) o quella della campagna; il tracciamento è sempre della campagna. */
export const contenutoDi = (c: ContenutoCampagna, v?: { oggetto: string; preheader: string; formato: string; testo: string; html: string } | null): ContenutoCampagna =>
  v ? { oggetto: v.oggetto, preheader: v.preheader, formato: v.formato, testo: v.testo, html: v.html, tracciamento: c.tracciamento } : c;

/** Prova: una email per versione (con l'A/B test una per gruppo, con il nome del gruppo nell'oggetto). */
export async function inviaProva(campagnaId: string, a: string): Promise<{ inviata: boolean; motivo?: string; quante?: number }> {
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id: campagnaId }, include: { varianti: { orderBy: { posizione: "asc" } } } });
  const versioni = c.abTest && c.varianti.length ? c.varianti.map((v) => ({ tag: `[PROVA · ${v.nome}]`, cont: contenutoDi(c, v) })) : [{ tag: "[PROVA]", cont: contenutoDi(c) }];
  let ultimo: { inviata: boolean; motivo?: string } = { inviata: false };
  for (const x of versioni) {
    const m = emailCampagna(x.cont, { id: "prova", nome: "Mario Rossi" });
    ultimo = await inviaMail({ a: [a], oggetto: `${x.tag} ${m.oggetto}`, testo: m.testo, html: m.html, da: mittenteCampagna(c.marchi), servizio: true });
    if (!ultimo.inviata) return ultimo;
  }
  return { ...ultimo, quante: versioni.length };
}

/** Mittente della campagna: le campagne solo Solaris partono da promozionale@solarisfotovoltaico.com, le altre da quello di P&C. */
export function mittenteCampagna(marchi: string[]): string {
  const solo = [...new Set(marchi.map((m) => m.trim().toLowerCase()))];
  return solo.length === 1 && solo[0].startsWith("solaris") ? (process.env.MAIL_FROM_SOLARIS || "Solaris Fotovoltaico <promozionale@solarisfotovoltaico.com>") : CONTATTI.mittenteClienti;
}

export type ResocontoCampagne = { inviate: number; fallite: number; saltate: number; promemoria: number; programmate?: number; partite?: number; ripresi?: number; motivo?: string };

/** Avvisi di scadenza (campagne e promozione del recupero) e un blocco di invii in coda. Sicuro da chiamare più volte. */
export async function eseguiCampagne(opz: { adesso?: () => Date; max?: number; entro?: number } = {}): Promise<ResocontoCampagne> {
  const ora = opz.adesso ?? (() => new Date());
  const r: ResocontoCampagne = { inviate: 0, fallite: 0, saltate: 0, promemoria: 0 };
  if (!(await invioMassivoPossibile())) return { ...r, motivo: "posta (SMTP) non configurata" };
  // email rimbalzate: la casella aziendale si legge al massimo ogni 10 minuti (un errore non ferma gli invii)
  await controllaRimbalzi({ adesso: ora }).catch(() => null);

  // 1. Avvisi di scadenza: "la campagna scade fra N giorni, aggiornala"
  const imp = await impostazioniPromemoria();
  if (imp.a.length && imp.giorni.length) {
    const attive = await prisma.campagna.findMany({ where: { validaFino: { not: null }, OR: [{ stato: { notIn: ["BOZZA", "PROGRAMMATA", "IN_CODA"] } }, { inviataIl: { not: null } }] }, select: { id: true, nome: true, validaFino: true, promemoriaInviati: true } });
    for (const c of attive) {
      const g = promemoriaDiOggi(c.validaFino, imp.giorni, c.promemoriaInviati, ora());
      if (g === null) continue;
      // si segna prima di spedire: due controlli insieme non mandano l'avviso due volte
      const segnato = await prisma.campagna.updateMany({ where: { id: c.id, NOT: { promemoriaInviati: { has: String(g) } } }, data: { promemoriaInviati: { push: String(g) } } });
      if (!segnato.count) continue;
      const fino = c.validaFino!.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" });
      await inviaMail({ a: imp.a, da: CONTATTI.mittenteInterne, oggetto: `[CRM P&C] La campagna "${c.nome}" scade ${testoGiorni(g)}`,
        testo: `Ciao,\n\nla campagna "${c.nome}" è valida fino al ${fino}: scade ${testoGiorni(g)}.\n\nAggiorna il testo e la scadenza, oppure preparane una nuova: ${APP_URL}/campagne/${c.id}\n\nGrazie,\nIl tuo assistente virtuale` });
      r.promemoria++;
    }
    // la promozione del recupero dei lead persi ha la stessa scadenza da tenere d'occhio
    const fino = await config(CHIAVE_PROMO_FINO);
    if (fino && /^\d{4}-\d{2}-\d{2}$/.test(fino)) {
      const inviati = (await config(CHIAVE_PROMEMORIA_RECUPERO) ?? "").split(",").filter((x) => x.startsWith(`${fino}:`)).map((x) => x.split(":")[1]);
      const g = promemoriaDiOggi(daOraRoma(`${fino}T12:00`), imp.giorni, inviati, ora());
      if (g !== null) {
        await salvaConfig(CHIAVE_PROMEMORIA_RECUPERO, [...inviati.map((x) => `${fino}:${x}`), `${fino}:${g}`].join(","));
        await inviaMail({ a: imp.a, da: CONTATTI.mittenteInterne, oggetto: `[CRM P&C] La promozione del recupero lead scade ${testoGiorni(g)}`,
          testo: `Ciao,\n\nla promozione usata per recuperare i lead persi scade ${testoGiorni(g)}. Senza una promozione valida i recuperi restano in attesa.\n\nAggiornala qui: ${APP_URL}/impostazioni/automazioni\n\nGrazie,\nIl tuo assistente virtuale` });
        r.promemoria++;
      }
    }
  }

  // 2. Campagne programmate arrivate all'ora: si mettono in coda adesso (i destinatari si calcolano in questo momento)
  const pronte = await prisma.campagna.findMany({ where: { stato: "PROGRAMMATA", programmataIl: { lte: ora() } }, select: { id: true } });
  for (const p of pronte) {
    // si segna prima: due controlli insieme non la mettono in coda due volte
    const presa = await prisma.campagna.updateMany({ where: { id: p.id, stato: "PROGRAMMATA" }, data: { stato: "IN_INVIO" } });
    if (presa.count) { await accodaCampagna(p.id, ora()); r.programmate = (r.programmate ?? 0) + 1; }
  }
  // 2b. Campagne «in coda dopo un'altra»: partono quando quella davanti ha finito (Ugo 16/12/2026)
  const avviaInCoda = async () => {
    const inCoda = await prisma.campagna.findMany({ where: { stato: "IN_CODA" }, orderBy: { updatedAt: "asc" }, select: { id: true, dopoCampagnaId: true, validaFino: true } });
    for (const q of inCoda) {
      const davanti = q.dopoCampagnaId ? await prisma.campagna.findUnique({ where: { id: q.dopoCampagnaId }, select: { stato: true } }) : null;
      if (!puoPartire(davanti)) continue;
      // scaduta mentre aspettava: non parte, torna in bozza
      const scaduta = q.validaFino && giorniAllaScadenza(q.validaFino, ora()) < 0;
      const presa = await prisma.campagna.updateMany({ where: { id: q.id, stato: "IN_CODA" }, data: { stato: scaduta ? "BOZZA" : "IN_INVIO", dopoCampagnaId: null } });
      if (presa.count && !scaduta) { await accodaCampagna(q.id, ora()); r.partite = (r.partite ?? 0) + 1; }
    }
  };
  await avviaInCoda();

  // 3. Un blocco di invii in coda (il resto al prossimo controllo: la posta non viene intasata). Con il servizio di invio
  //    (Brevo) il blocco è grande e si ferma dopo 40 secondi (il controllo ha 60 secondi); con la posta aziendale 40 email.
  const servizio = !!(await servizioInvio());
  // le campagne partono SOLO da Brevo, mai dalla posta aziendale (Ugo 26/12/2026): senza servizio collegato (o con la chiave non leggibile) restano in coda
  if (!servizio) return { ...r, motivo: "servizio di invio (Brevo) non collegato: le campagne partono solo da lì, mai dalla posta aziendale" };
  // invii presi da un controllo interrotto a metà (tempo scaduto, server spento): restavano «in corso» per sempre e la
  // campagna non finiva mai. Dopo 10 minuti tornano in coda; dopo 3 tentativi interrotti restano «non inviati».
  const scaduto = new Date(ora().getTime() - 10 * 60_000);
  const bloccati = { stato: "IN_CORSO", OR: [{ presoIl: null }, { presoIl: { lt: scaduto } }] };
  await prisma.campagnaInvio.updateMany({ where: { ...bloccati, tentativi: { gte: 3 } }, data: { stato: "FALLITA", motivo: "invio interrotto più volte" } });
  r.ripresi = (await prisma.campagnaInvio.updateMany({ where: bloccati, data: { stato: "IN_ATTESA" } })).count;
  const inizio = Date.now();
  // limite giornaliero (richiesta di Ugo 30/11/2026: 300 email al giorno): si conta quanto è già partito oggi (ora di Roma)
  const limite = parseInt((await config(CHIAVE_LIMITE_GIORNO)) ?? "", 10) || 0;
  const inizioMinuti = minutiInizioInvio(await config(CHIAVE_ORA_INVIO));
  let rimasti = invioRimasti(limite, limite ? await prisma.campagnaInvio.count({ where: { stato: "INVIATA", inviataIl: { gte: inizioGiorno(chiaveGiorno(ora())) } } }) : 0);
  { const p = partiRoma(ora()); if (p.ora * 60 + p.minuto < inizioMinuti) rimasti = 0; } // prima dell'ora scelta non si spedisce
  for (let i = 0; i < (opz.max ?? (servizio ? 3000 : 40)); i++) {
    if (rimasti <= 0) break;
    if (servizio && Date.now() - inizio > 40_000) break;
    // `entro` = ora (ms) in cui il controllo viene fermato da Vercel: si smette 8 secondi prima, mai a metà di un invio
    if (opz.entro && Date.now() > opz.entro - 8_000) break;
    const inv = await prisma.campagnaInvio.findFirst({ where: { stato: "IN_ATTESA", campagna: { stato: "IN_INVIO" } }, orderBy: { createdAt: "asc" }, include: { campagna: true, variante: true } });
    if (!inv) break;
    const preso = await prisma.campagnaInvio.updateMany({ where: { id: inv.id, stato: "IN_ATTESA" }, data: { stato: "IN_CORSO", presoIl: ora(), tentativi: { increment: 1 } } });
    if (!preso.count) continue;
    const cliente = await prisma.cliente.findUnique({ where: { id: inv.clienteId }, select: { id: true, nome: true, nomePersona: true, email: true, emailRimbalzata: true, disiscritto: true, consensoMarketingIl: true, leadOrigine: { select: { disiscritto: true } } } });
    if (!cliente || cliente.disiscritto || cliente.leadOrigine?.disiscritto || (rimbalzato(cliente) && uguali(cliente.email, inv.email))) {
      await prisma.campagnaInvio.update({ where: { id: inv.id }, data: { stato: "SOPPRESSA", motivo: !cliente ? "cliente non più presente" : cliente.disiscritto || cliente.leadOrigine?.disiscritto ? "si è disiscritto" : "email rimbalzata in precedenza" } });
      r.saltate++;
      continue;
    }
    // aperture e clic si contano solo per chi ha dato il consenso al marketing (Garante privacy)
    const m = emailCampagna(contenutoDi(inv.campagna, inv.variante), cliente, cliente.consensoMarketingIl ? `c-${inv.id}` : undefined, inv.campagnaId);
    const esito = await inviaMail({ a: [inv.email], oggetto: m.oggetto, testo: m.testo, html: m.html, da: mittenteCampagna(inv.campagna.marchi), intestazioni: { [INTESTAZIONE]: `c-${inv.id}` }, servizio: true });
    if (esito.inviata) {
      await prisma.campagnaInvio.update({ where: { id: inv.id }, data: { stato: "INVIATA", inviataIl: ora(), motivo: null } });
      r.inviate++;
      rimasti--;
    } else {
      // tre tentativi (ai controlli successivi), poi resta "non inviata" con il motivo
      await prisma.campagnaInvio.update({ where: { id: inv.id }, data: { stato: inv.tentativi + 1 < 3 ? "IN_ATTESA" : "FALLITA", motivo: esito.motivo ?? "errore di invio" } });
      r.fallite++;
      if (inv.tentativi + 1 < 3) break; // probabilmente la posta non risponde: si riprova al prossimo controllo
    }
  }
  // campagne finite: niente più in coda
  const inInvio = await prisma.campagna.findMany({ where: { stato: "IN_INVIO" }, select: { id: true, _count: { select: { invii: { where: { stato: { in: ["IN_ATTESA", "IN_CORSO"] } } } } } } });
  let finita = false;
  for (const c of inInvio) if (!c._count.invii) { await prisma.campagna.update({ where: { id: c.id }, data: { stato: "INVIATA" } }); finita = true; }
  // la campagna davanti ha finito: quella in coda si prepara subito (le email partono dal prossimo controllo, rispettando il limite giornaliero)
  if (finita) await avviaInCoda();
  return r;
}
