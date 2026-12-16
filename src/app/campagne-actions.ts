"use server";

import { puo, type ConPermessi } from "@/lib/permessi/catalogo";
import { puoMarketing } from "@/lib/utenti/stato";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Utente } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { daOraRoma } from "@/lib/calendario/tempo";
import { minutiInizioInvio } from "@/lib/campagne/regole";
import { accodaCampagna, inviaProva, CHIAVE_PROMEMORIA_GIORNI, CHIAVE_PROMEMORIA_A, CHIAVE_LIMITE_GIORNO, CHIAVE_ORA_INVIO } from "@/lib/campagne/motore";
import { eseguiDopoRisposta } from "@/lib/automazioni/motore";
import { emailValida, leggiGiorniPromemoria, giorniAllaScadenza, SITUAZIONI } from "@/lib/campagne/regole";
import { nomeGruppo, numeroGruppi } from "@/lib/campagne/abtest";
import { STATI_CHE_BLOCCANO, faCiclo } from "@/lib/campagne/coda";
import { PROVINCE } from "@/lib/geo/province";
import { provinciaDelContatto } from "@/lib/geo/localita";

const str = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" && v.trim() ? v.trim() : null; };
const lista = (fd: FormData, k: string) => fd.getAll(k).filter((x): x is string => typeof x === "string" && !!x.trim());

/** Le campagne le fanno l'amministratore e l'ufficio Marketing. */
export const puoFareCampagne = async (u: ConPermessi | null) => puo(u, "campagne");

async function marketing() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!(await puoFareCampagne(u))) redirect("/campagne?errore=permesso");
  return u;
}
const torna = (id: string, p: Record<string, string>) => redirect(`/campagne/${id}?${new URLSearchParams(p)}`);

export async function creaCampagna(fd: FormData) {
  const u = await marketing();
  const ab = fd.get("ab") === "1";
  const c = await prisma.campagna.create({
    data: { nome: str(fd, "nome") ?? (ab ? "Nuovo A/B test" : "Nuova campagna"), creataDa: u.nome, abTest: ab, ...(ab ? { varianti: { create: [0, 1].map((i) => ({ posizione: i, nome: nomeGruppo(i) })) } } : {}) },
  });
  redirect(`/campagne/${c.id}`);
}

const TESTO_PRIVACY = `Gentile {nome},

in Gruppo P&C teniamo alla riservatezza dei tuoi dati. Abbiamo aggiornato la nostra informativa sulla privacy, che spiega quali dati trattiamo, perché, per quanto tempo e come puoi esercitare i tuoi diritti (accesso, rettifica, cancellazione, opposizione).

Puoi leggerla qui: {informativa}

Se vuoi, puoi anche scegliere di ricevere le nostre novità, promozioni e iniziative: basta un clic su questo link personale (non è obbligatorio e non cambia nulla per i lavori in corso con noi):
{consenso}

Se invece non vuoi ricevere nostre comunicazioni promozionali, puoi disiscriverti in qualsiasi momento dal link in fondo a questa email.

Grazie,
Gruppo P&C`;

const TESTO_RICHIESTE = `Gentile {nome},

ci hai lasciato i tuoi dati chiedendo informazioni a Gruppo P&C (tramite Facebook o il nostro sito). Ti scriviamo solo per dirti come li trattiamo: l'informativa sulla privacy spiega quali dati abbiamo, perché, per quanto tempo e come puoi esercitare i tuoi diritti (accesso, rettifica, cancellazione, opposizione).

Puoi leggerla qui: {informativa}

Se vuoi ricevere anche le nostre novità, promozioni e offerte, basta un clic su questo link personale (è facoltativo; se non lo fai, non ti manderemo comunicazioni promozionali):
{consenso}

Se non vuoi più essere contattato, puoi disiscriverti in qualsiasi momento dal link in fondo a questa email.

Grazie,
Gruppo P&C`;

/**
 * Prepara (senza inviare) una campagna «Aggiornamento privacy»: informativa + link per dare il consenso + disiscrizione.
 * - `CLIENTI` (di partenza): solo chi ha già comprato da noi.
 * - `RICHIESTE`: lead e contatti arrivati da Facebook, sito o simulatore che non hanno mai comprato e non hanno ancora dato il consenso;
 *   il testo è solo informativo (nessuna promozione). Chi clicca il link entra nelle campagne promozionali, gli altri no.
 * Sta in BOZZA, parte solo quando la lancia il marketing. Niente aperture/clic: si tracciano solo per chi darà il consenso.
 */
export async function creaCampagnaPrivacy(fd?: FormData) {
  const u = await marketing();
  const richieste = fd?.get("destinatari") === "RICHIESTE";
  const c = await prisma.campagna.create({
    data: richieste
      ? {
          nome: "Informativa privacy — contatti da Facebook e sito", creataDa: u.nome, oggetto: "Gruppo P&C: come trattiamo i tuoi dati", preheader: "Informativa sulla privacy e tua scelta sulle comunicazioni.",
          testo: TESTO_RICHIESTE, formato: "TESTO", categorie: ["Lead"], situazione: "MAI_COMPRATO", consenso: "SENZA", tracciamento: false,
        }
      : {
          nome: "Aggiornamento privacy e consenso", creataDa: u.nome, oggetto: "Gruppo P&C: la tua privacy e le tue preferenze", preheader: "Abbiamo aggiornato l'informativa. Scegli se vuoi ricevere le nostre novità.",
          testo: TESTO_PRIVACY, formato: "TESTO", situazione: "HA_COMPRATO", tracciamento: false,
        },
  });
  redirect(`/campagne/${c.id}?ok=${encodeURIComponent("Campagna pronta in BOZZA: controlla il testo, scegli a chi mandarla e fai una prova. Non è ancora partita.")}`);
}

/** Cambia il nome della campagna (dal titolo, in qualsiasi momento). */
export async function rinominaCampagna(fd: FormData) {
  await marketing();
  const id = str(fd, "id"), nome = str(fd, "nome");
  if (!id || !nome) return;
  await prisma.campagna.update({ where: { id }, data: { nome: nome.slice(0, 150) } });
  revalidatePath("/campagne");
  revalidatePath(`/campagne/${id}`);
}

/** Accende o spegne l'A/B test: all'accensione nascono due gruppi con la versione attuale dell'email da cui partire. */
export async function impostaAbTest(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const attivo = fd.get("attivo") === "1";
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, include: { _count: { select: { varianti: true, invii: true } } } });
  if (!attivo && c._count.invii > 0) torna(id, { errore: "La campagna è già partita divisa in gruppi: per un'email unica duplicala." });
  if (attivo && c._count.varianti === 0) {
    await prisma.campagnaVariante.createMany({ data: [0, 1].map((i) => ({ campagnaId: id, posizione: i, nome: nomeGruppo(i), oggetto: c.oggetto, preheader: c.preheader, formato: c.formato, testo: c.testo, html: c.html })) });
  }
  await prisma.campagna.update({ where: { id }, data: { abTest: attivo } });
  revalidatePath("/campagne");
  torna(id, { ok: attivo ? "A/B test acceso: scegli quanti gruppi e scrivi una versione dell'email per ognuno." : "A/B test spento: si manda un'email unica." });
}

/**
 * Completa le province dei contatti che non ce l'hanno, ricavandole dal CAP e dal comune (i lead importati da un file spesso hanno solo quelli),
 * e salva le scelte di luogo fatte sulla pagina. Riempie solo i campi vuoti: non cambia mai una provincia già scritta.
 */
export async function completaProvince(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  await prisma.campagna.update({
    where: { id },
    data: {
      province: [...new Set(lista(fd, "province").map((x) => x.trim().toUpperCase()).filter((x) => PROVINCE.some((p) => p.sigla === x)))],
      comuni: [...new Set(lista(fd, "comuni").map((x) => x.trim()).filter(Boolean))].slice(0, 500),
    },
  });
  let ultimo = "", provati = 0, fatti = 0;
  while (provati < 60_000) {
    const righe = await prisma.cliente.findMany({
      where: { id: { gt: ultimo }, OR: [{ provincia: null }, { provincia: "" }], AND: [{ OR: [{ comune: { not: null } }, { cap: { not: null } }] }] },
      orderBy: { id: "asc" }, take: 2000, select: { id: true, comune: true, cap: true },
    });
    if (!righe.length) break;
    ultimo = righe[righe.length - 1].id;
    provati += righe.length;
    const perSigla = new Map<string, string[]>();
    for (const r of righe) {
      const sigla = provinciaDelContatto({ comune: r.comune, cap: r.cap });
      if (sigla) perSigla.set(sigla, [...(perSigla.get(sigla) ?? []), r.id]);
    }
    for (const [sigla, ids] of perSigla) fatti += (await prisma.cliente.updateMany({ where: { id: { in: ids }, OR: [{ provincia: null }, { provincia: "" }] }, data: { provincia: sigla } })).count;
  }
  revalidatePath(`/campagne/${id}`);
  torna(id, { ok: `Province completate: ${fatti.toLocaleString("it-IT")} contatti su ${provati.toLocaleString("it-IT")} che non l'avevano${fatti < provati ? " (agli altri mancano CAP e comune, o il comune ha lo stesso nome in due province)" : ""}.` });
}

export async function salvaCampagna(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const fino = str(fd, "validaFino");
  // template caricato da file: .html/.htm diventa il template HTML, .txt il testo
  let html = typeof fd.get("html") === "string" ? (fd.get("html") as string).trim() : "";
  let testo = (str(fd, "testo") ?? "").slice(0, 8000);
  let formato = str(fd, "formato") === "HTML" ? "HTML" : "TESTO";
  const file = fd.get("file");
  if (file && typeof file === "object" && "text" in file && (file as File).size > 0) {
    const f = file as File;
    if (f.size > 500_000) torna(id, { errore: "Il file è troppo grande (massimo 500 KB): le immagini vanno messe online e richiamate con il loro link." });
    const contenuto = await f.text();
    if (/\.(html?|htm)$/i.test(f.name) || /<html|<body|<table|<div/i.test(contenuto)) { html = contenuto; formato = "HTML"; }
    else { testo = contenuto.slice(0, 8000); formato = "TESTO"; }
  }
  await prisma.campagna.update({
    where: { id },
    data: {
      ...(str(fd, "nome") ? { nome: str(fd, "nome")! } : {}), oggetto: (str(fd, "oggetto") ?? "").slice(0, 200), testo,
      preheader: (str(fd, "preheader") ?? "").slice(0, 200), formato, html: html.slice(0, 300_000), tracciamento: fd.get("tracciamento") === "on",
      marchi: lista(fd, "marchi"), stati: lista(fd, "stati"), categorie: lista(fd, "categorie"),
      provenienza: str(fd, "provenienza"), commercialeId: str(fd, "commercialeId"), provincia: str(fd, "provincia"),
      province: [...new Set(lista(fd, "province").map((x) => x.trim().toUpperCase()).filter((x) => PROVINCE.some((p) => p.sigla === x)))],
      comuni: [...new Set(lista(fd, "comuni").map((x) => x.trim()).filter(Boolean))].slice(0, 500),
      situazione: SITUAZIONI.some((x) => x.codice === str(fd, "situazione")) ? str(fd, "situazione") : null,
      consenso: ["CON", "SENZA"].includes(str(fd, "consenso") ?? "") ? str(fd, "consenso") : null,
      offerteDal: str(fd, "offerteDal") ? daOraRoma(`${str(fd, "offerteDal")}T00:00`) : null,
      offerteAl: str(fd, "offerteAl") ? daOraRoma(`${str(fd, "offerteAl")}T23:59`) : null,
      richiama: fd.get("richiama") === "on", richiamaTelefonistaId: str(fd, "richiamaTelefonistaId"),
      escludiCampagne: lista(fd, "escludiCampagne").filter((x) => x !== id).slice(0, 50),
      validaFino: fino ? daOraRoma(`${fino}T12:00`) : null,
      // nuova scadenza: gli avvisi ripartono da capo
      promemoriaInviati: [],
    },
  });
  // A/B test: i gruppi del modulo (numero, nome e versione dell'email di ognuno)
  if (fd.get("gruppi")) {
    const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, include: { varianti: { orderBy: { posizione: "asc" }, include: { _count: { select: { invii: true } } } } } });
    const n = numeroGruppi(fd.get("gruppi"));
    const usati = c.varianti.filter((v) => v._count.invii > 0).length;
    if (n < usati) torna(id, { errore: `La campagna è già partita con ${usati} gruppi: non se ne possono togliere.` });
    for (let i = 0; i < n; i++) {
      const p = `g${i}_`;
      let gHtml = typeof fd.get(`${p}html`) === "string" ? (fd.get(`${p}html`) as string).trim() : "";
      let gTesto = (str(fd, `${p}testo`) ?? "").slice(0, 8000);
      let gFormato = str(fd, `${p}formato`) === "HTML" ? "HTML" : "TESTO";
      const f = fd.get(`${p}file`);
      if (f && typeof f === "object" && "text" in f && (f as File).size > 0) {
        if ((f as File).size > 500_000) torna(id, { errore: `${str(fd, `${p}nome`) ?? nomeGruppo(i)}: il file è troppo grande (massimo 500 KB).` });
        const cont = await (f as File).text();
        if (/\.(html?|htm)$/i.test((f as File).name) || /<html|<body|<table|<div/i.test(cont)) { gHtml = cont; gFormato = "HTML"; } else { gTesto = cont.slice(0, 8000); gFormato = "TESTO"; }
      }
      const dati = { posizione: i, nome: (str(fd, `${p}nome`) ?? nomeGruppo(i)).slice(0, 80), oggetto: (str(fd, `${p}oggetto`) ?? "").slice(0, 200), preheader: (str(fd, `${p}preheader`) ?? "").slice(0, 200), formato: gFormato, testo: gTesto, html: gHtml.slice(0, 300_000) };
      const esistente = c.varianti.find((v) => v.id === str(fd, `${p}id`)) ?? c.varianti[i];
      if (esistente) await prisma.campagnaVariante.update({ where: { id: esistente.id }, data: dati });
      else await prisma.campagnaVariante.create({ data: { ...dati, campagnaId: id } });
    }
    const tieni = (await prisma.campagnaVariante.findMany({ where: { campagnaId: id }, orderBy: { posizione: "asc" } })).slice(0, n).map((v) => v.id);
    await prisma.campagnaVariante.deleteMany({ where: { campagnaId: id, id: { notIn: tieni }, invii: { none: {} } } });
  }
  revalidatePath("/campagne");
  torna(id, { ok: "Campagna salvata." });
}

export async function provaCampagna(fd: FormData) {
  const u = await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const a = str(fd, "a") ?? u.email;
  if (!emailValida(a)) torna(id, { errore: "Scrivi un indirizzo email valido per la prova." });
  const r = await inviaProva(id, a);
  torna(id, r.inviata ? { ok: r.quante && r.quante > 1 ? `${r.quante} email di prova (una per gruppo) inviate a ${a}.` : `Email di prova inviata a ${a}.` } : { errore: `Email di prova non inviata: ${r.motivo ?? "errore"}` });
}

/** Cosa manca prima di poter spedire (null = pronta). Vale per l'invio subito e per quello programmato. */
async function primaDiInviare(id: string): Promise<string | null> {
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, include: { varianti: { orderBy: { posizione: "asc" } } } });
  if (c.abTest) {
    if (c.varianti.length < 2) return "L'A/B test ha bisogno di almeno 2 gruppi: salva i gruppi prima di inviare.";
    const incompleto = c.varianti.find((v) => !v.oggetto.trim() || !(v.formato === "HTML" ? v.html.trim() : v.testo.trim()));
    if (incompleto) return `${incompleto.nome}: scrivi oggetto e testo (o il template HTML) e salva prima di inviare.`;
  }
  const vuota = c.formato === "HTML" ? !c.html.trim() : !c.testo.trim();
  if (!c.abTest && (!c.oggetto.trim() || vuota)) return c.formato === "HTML" ? "Scrivi l'oggetto e incolla (o carica) il template HTML, poi salva prima di inviare." : "Scrivi oggetto e testo dell'email e salva prima di inviare.";
  if (c.validaFino && giorniAllaScadenza(c.validaFino, new Date()) < 0) return "La campagna è già scaduta: aggiorna la data \"valida fino al\".";
  return null;
}

export async function inviaCampagna(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const errore = await primaDiInviare(id);
  if (errore) torna(id, { errore });
  await prisma.campagna.update({ where: { id }, data: { programmataIl: null, dopoCampagnaId: null } });
  const n = await accodaCampagna(id);
  eseguiDopoRisposta();
  revalidatePath("/campagne");
  torna(id, { ok: n ? `Invio avviato: ${n} email in coda, partono a blocchi nei prossimi minuti.` : "Nessun nuovo destinatario: chi rientra nei filtri l'ha già ricevuta." });
}

/** Invio programmato: giorno e ora (di Roma) in cui la campagna parte da sola. I destinatari si calcolano in quel momento. */
export async function programmaCampagna(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const giorno = str(fd, "giorno"), ora = str(fd, "ora") ?? "09:00";
  const quando = giorno && /^\d{2}:\d{2}$/.test(ora) ? daOraRoma(`${giorno}T${ora}`) : null;
  if (!quando) torna(id, { errore: "Scegli il giorno e l'ora dell'invio." });
  if (quando!.getTime() < Date.now() + 60_000) torna(id, { errore: "L'ora scelta è già passata: scegline una futura (o usa «Invia adesso»)." });
  const errore = await primaDiInviare(id);
  if (errore) torna(id, { errore });
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, select: { stato: true } });
  if (c.stato === "IN_INVIO") torna(id, { errore: "La campagna sta già partendo: aspetta che finisca, poi programma il prossimo invio." });
  await prisma.campagna.update({ where: { id }, data: { programmataIl: quando, stato: "PROGRAMMATA", dopoCampagnaId: null } });
  revalidatePath("/campagne");
  torna(id, { ok: `Invio programmato per ${quando!.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. Fino ad allora puoi ancora modificarla.` });
}

export async function annullaProgrammazione(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, select: { inviataIl: true } });
  await prisma.campagna.updateMany({ where: { id, stato: "PROGRAMMATA" }, data: { programmataIl: null, stato: c.inviataIl ? "INVIATA" : "BOZZA" } });
  revalidatePath("/campagne");
  torna(id, { ok: "Invio programmato annullato." });
}

/**
 * Mette la campagna in coda dopo un'altra: quando quella finisce di spedire, questa parte da sola (i destinatari si calcolano in quel momento,
 * quindi «escludi chi ha già ricevuto» funziona) e manda le email giornaliere fino a esaurimento (richiesta di Ugo 16/12/2026).
 */
export async function mettiInCoda(fd: FormData) {
  await marketing();
  const id = str(fd, "id"), dopo = str(fd, "dopo");
  if (!id) return;
  if (!dopo || dopo === id) torna(id, { errore: "Scegli la campagna dopo la quale deve partire." });
  const errore = await primaDiInviare(id);
  if (errore) torna(id, { errore });
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, select: { stato: true } });
  if (STATI_CHE_BLOCCANO.includes(c.stato)) torna(id, { errore: "La campagna sta già partendo o è già in coda." });
  const davanti = await prisma.campagna.findUnique({ where: { id: dopo! }, select: { nome: true, stato: true } });
  if (!davanti || !STATI_CHE_BLOCCANO.includes(davanti.stato)) torna(id, { errore: "Quella campagna ha già finito: usa «Invia adesso» oppure scegline una che sta ancora spedendo." });
  const inCoda = await prisma.campagna.findMany({ where: { stato: "IN_CODA" }, select: { id: true, dopoCampagnaId: true } });
  if (faCiclo(id, dopo!, new Map(inCoda.map((x) => [x.id, x.dopoCampagnaId])))) torna(id, { errore: "Quella campagna aspetta già questa: non possono aspettarsi a vicenda." });
  await prisma.campagna.update({ where: { id }, data: { stato: "IN_CODA", dopoCampagnaId: dopo, programmataIl: null } });
  revalidatePath("/campagne");
  torna(id, { ok: `In coda: parte da sola quando «${davanti!.nome}» ha finito di spedire, poi manda le email di ogni giorno fino a esaurimento.` });
}

export async function annullaCoda(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, select: { inviataIl: true } });
  await prisma.campagna.updateMany({ where: { id, stato: "IN_CODA" }, data: { stato: c.inviataIl ? "INVIATA" : "BOZZA", dopoCampagnaId: null } });
  revalidatePath("/campagne");
  torna(id, { ok: "Tolta dalla coda." });
}

/** Controlla subito la casella aziendale per le email rimbalzate (di solito lo fa da sola ogni 10 minuti). */
export async function controllaRimbalziOra() {
  const u = await getCurrentUser();
  if (!u || !puo(u, "automazioni")) redirect("/impostazioni/automazioni?errore=permesso");
  const { controllaRimbalzi } = await import("@/lib/mail/rimbalzi-server");
  const e = await controllaRimbalzi({ forza: true });
  revalidatePath("/impostazioni/automazioni");
  redirect(`/impostazioni/automazioni?rimbalzi=${encodeURIComponent(e?.motivo ? `Controllo non riuscito: ${e.motivo}` : `Controllate ${e?.controllati ?? 0} email nuove della casella: ${e?.rimbalzi ?? 0} rimbalzi.`)}#rimbalzi`);
}

export async function duplicaCampagna(fd: FormData) {
  const u = await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const c = await prisma.campagna.findUniqueOrThrow({ where: { id }, include: { varianti: { orderBy: { posizione: "asc" } } } });
  const n = await prisma.campagna.create({
    data: { abTest: c.abTest, varianti: { create: c.varianti.map((v) => ({ posizione: v.posizione, nome: v.nome, oggetto: v.oggetto, preheader: v.preheader, formato: v.formato, testo: v.testo, html: v.html })) }, nome: `${c.nome} (copia)`, oggetto: c.oggetto, testo: c.testo, preheader: c.preheader, formato: c.formato, html: c.html, tracciamento: c.tracciamento, marchi: c.marchi, stati: c.stati, categorie: c.categorie, provenienza: c.provenienza, commercialeId: c.commercialeId, provincia: c.provincia, province: c.province, comuni: c.comuni, situazione: c.situazione, consenso: c.consenso, offerteDal: c.offerteDal, offerteAl: c.offerteAl, richiama: c.richiama, richiamaTelefonistaId: c.richiamaTelefonistaId, escludiCampagne: c.escludiCampagne, creataDa: u.nome },
  });
  if (fd.get("resta") === "1") { revalidatePath("/campagne"); redirect(`/campagne?ok=${encodeURIComponent(`Creata «${c.nome} (copia)».`)}`); }
  redirect(`/campagne/${n.id}?ok=${encodeURIComponent("Copia creata: aggiorna testo e scadenza, poi invia.")}`);
}

/** Archivia (toglie dall'elenco, restano risultati e report) o rimette fra le attive. */
export async function archiviaCampagna(fd: FormData) {
  await marketing();
  const id = str(fd, "id");
  if (!id) return;
  const ripristina = fd.get("ripristina") === "1";
  const c = await prisma.campagna.update({ where: { id }, data: { archiviataIl: ripristina ? null : new Date() }, select: { nome: true } });
  revalidatePath("/campagne");
  redirect(`/campagne${ripristina ? "" : "?tipo=archivio"}?ok=${encodeURIComponent(ripristina ? `«${c.nome}» è di nuovo fra le campagne attive.` : `«${c.nome}» archiviata: la trovi in Archivio e nel report.`)}`.replace("?tipo=archivio?", "?tipo=archivio&"));
}

export async function eliminaCampagna(fd: FormData) {
  const chi = await marketing();
  const id = str(fd, "id");
  if (!id) return;
  // anche quelle già inviate (richiesta di Rocco): con la campagna vanno via i gruppi, la coda ancora da spedire e le statistiche
  const c = await prisma.campagna.findUnique({ where: { id }, select: { nome: true } });
  // prima nel cestino (30 giorni, l'amministrazione la può ripristinare), poi via
  const { mettiNelCestino } = await import("@/lib/cestino");
  await mettiNelCestino("CAMPAGNA", id, chi);
  await prisma.campagna.deleteMany({ where: { id } });
  revalidatePath("/campagne");
  redirect(`/campagne?ok=${encodeURIComponent(`Campagna «${c?.nome ?? ""}» spostata nel cestino: l'amministrazione la può ripristinare per 30 giorni.`)}`);
}

/** Impostazioni: giorni degli avvisi di scadenza (es. 3,2,1) e a chi mandarli. */
export async function salvaPromemoriaCampagne(fd: FormData) {
  const u = await getCurrentUser();
  if (!u || !puo(u, "automazioni")) redirect("/impostazioni/automazioni?errore=permesso");
  const giorni = leggiGiorniPromemoria(str(fd, "giorni") ?? "").join(",");
  const a = (str(fd, "a") ?? "").split(/[,;\s]+/).filter(emailValida).join(", ");
  for (const [chiave, valore] of [[CHIAVE_PROMEMORIA_GIORNI, giorni], [CHIAVE_PROMEMORIA_A, a]] as const)
    await prisma.configurazione.upsert({ where: { chiave }, update: { valore }, create: { chiave, valore } });
  revalidatePath("/impostazioni/automazioni");
  redirect("/impostazioni/automazioni?promemoria=1");
}

/** Impostazioni: quante email di campagna al giorno e da che ora si spedisce (vuoto o 0 = nessun limite). */
export async function salvaLimiteCampagne(fd: FormData) {
  const u = await getCurrentUser();
  if (!u || !puo(u, "automazioni")) redirect("/impostazioni/automazioni?errore=permesso");
  const limite = Math.max(0, Math.min(100000, parseInt(str(fd, "limite") ?? "", 10) || 0));
  const m = minutiInizioInvio(str(fd, "ora"));
  const ora = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  for (const [chiave, valore] of [[CHIAVE_LIMITE_GIORNO, String(limite)], [CHIAVE_ORA_INVIO, ora]] as const)
    await prisma.configurazione.upsert({ where: { chiave }, update: { valore }, create: { chiave, valore } });
  revalidatePath("/impostazioni/automazioni");
  redirect("/impostazioni/automazioni?limite=1");
}
