"use server";

import { chiudiLeadDopoVisita } from "@/lib/appuntamenti/esiti-server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { daOraRoma, perInput, giornoBreve, chiaveGiorno, oraRoma } from "@/lib/calendario/tempo";
import { inviaInvito, invitaRiunione } from "@/lib/calendario/server";
import { nomeTipoAppuntamento } from "@/lib/calendario/eventi";

function str(fd: FormData, k: string): string | null {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function ritorno(fd: FormData, def: string, msg?: string) {
  const r = str(fd, "ritorno") || def;
  if (!msg) return r;
  return r + (r.includes("?") ? "&" : "?") + "msg=" + encodeURIComponent(msg);
}

function esitoInvito(e: { inviati: string[]; motivo?: string }) {
  return e.inviati.length ? `Invito inviato a ${e.inviati.join(", ")}.` : `Salvato. Invito non inviato (${e.motivo}).`;
}

// L'appuntamento compare già nel diario del cliente; qui lo annotiamo anche nella pratica collegata
async function diario(_clienteId: string, commessaId: string | null, chi: string, testo: string) {
  if (commessaId) await prisma.commessaEvento.create({ data: { commessaId, utenteNome: chi, testo } }).catch(() => null);
}

export async function creaAppuntamento(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const clienteId = str(formData, "clienteId");
  const dataOra = daOraRoma(str(formData, "dataOra"));
  if (!clienteId || !dataOra) redirect(ritorno(formData, "/calendario", "Scegli cliente, giorno e ora."));
  const tipo = str(formData, "tipo") ?? "COMMERCIALE";
  const a = await prisma.appuntamento.create({
    data: {
      clienteId, dataOra, tipo,
      utenteId: str(formData, "utenteId") ?? u.id,
      durataMin: Math.max(15, Math.min(600, Number(str(formData, "durataMin") ?? 60) || 60)),
      titolo: str(formData, "titolo"), luogo: str(formData, "luogo"), note: str(formData, "note"),
      commessaId: str(formData, "commessaId"), preventivoId: str(formData, "preventivoId"),
      invitaCliente: formData.get("invitaCliente") === "on", creatoDaNome: u.nome,
    },
    include: { utente: true },
  });
  await diario(clienteId, a.commessaId, u.nome, `📅 ${nomeTipoAppuntamento(tipo)} fissato per ${giornoBreve(chiaveGiorno(dataOra))} ore ${oraRoma(dataOra)} con ${a.utente.nome}.${a.note ? `\nNota: ${a.note}` : ""}`);
  // richiesta di Rocco: se il cliente è nato da un lead, l'appuntamento fissato (con la nota scritta qui) va anche nella cronologia del contatto
  const lead = await prisma.lead.findFirst({ where: { clienteGenerato: { id: clienteId } }, select: { id: true } });
  if (lead) {
    const quando = dataOra.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" });
    await prisma.leadEvento.create({
      data: { leadId: lead.id, tipo: "lead.esito", utenteNome: u.nome, testo: `Appuntamento fissato — ${nomeTipoAppuntamento(tipo)} ${quando} con ${a.utente.nome}${a.luogo ? ` · ${a.luogo}` : ""}${a.note ? `\nNota: ${a.note}` : ""}` },
    }).catch(() => null);
  }
  const e = await inviaInvito(`APPUNTAMENTO:${a.id}`);
  revalidatePath("/calendario");
  revalidatePath(`/clienti/${clienteId}`);
  redirect(ritorno(formData, `/calendario?giorno=${chiaveGiorno(dataOra)}`, `Appuntamento salvato. ${esitoInvito(e)}`));
}

export async function modificaAppuntamento(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  if (!id) return;
  const prima = await prisma.appuntamento.findUnique({ where: { id } });
  if (!prima) return;
  const rilievo = await rilievoCollegato(prima);
  const dataOra = daOraRoma(str(formData, "dataOra")) ?? prima.dataOra;
  const utenteId = str(formData, "utenteId") ?? prima.utenteId;
  const a = await prisma.appuntamento.update({
    where: { id },
    data: {
      dataOra, utenteId, tipo: str(formData, "tipo") ?? prima.tipo,
      durataMin: Math.max(15, Math.min(600, Number(str(formData, "durataMin") ?? prima.durataMin) || 60)),
      titolo: str(formData, "titolo"), luogo: str(formData, "luogo"), note: str(formData, "note"),
      invitaCliente: formData.get("invitaCliente") === "on",
      stato: prima.stato === "ANNULLATO" ? "PROGRAMMATO" : prima.stato,
    },
    include: { utente: true },
  });
  // il rilievo della pratica collegato segue l'appuntamento
  if (rilievo) await prisma.rilievo.update({ where: { id: rilievo.id }, data: { dataOra, tecnicoId: utenteId } });
  // se cambia l'incaricato, il vecchio riceve l'annullamento
  if (prima.utenteId !== utenteId) {
    const vecchio = await prisma.utente.findUnique({ where: { id: prima.utenteId } });
    if (vecchio?.email) await inviaInvito(`APPUNTAMENTO:${id}`, "CANCEL", { soloEmail: vecchio.email });
  }
  const spostato = prima.dataOra.getTime() !== dataOra.getTime();
  if (spostato) await diario(a.clienteId, a.commessaId, u.nome, `📅 Appuntamento spostato a ${giornoBreve(chiaveGiorno(dataOra))} ore ${oraRoma(dataOra)} (${a.utente.nome}).`);
  const e = await inviaInvito(`APPUNTAMENTO:${id}`);
  revalidatePath("/calendario");
  revalidatePath(`/clienti/${a.clienteId}`);
  redirect(ritorno(formData, `/calendario/appuntamento/${id}`, `Modifiche salvate. ${esitoInvito(e)}`));
}

export async function esitoAppuntamento(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  const stato = str(formData, "stato");
  if (!id || !stato || !["COMPLETATO", "ANNULLATO", "CONFERMATO", "PROGRAMMATO"].includes(stato)) return;
  const rilievo = stato === "ANNULLATO" ? await prisma.appuntamento.findUnique({ where: { id } }).then((x) => (x ? rilievoCollegato(x) : null)) : null;
  const a = await prisma.appuntamento.update({ where: { id }, data: { stato, esito: str(formData, "esito") } });
  // rilievo annullato dal calendario: si annulla anche quello della pratica collegata
  if (rilievo) await prisma.rilievo.update({ where: { id: rilievo.id }, data: { stato: "ANNULLATO" } });
  const testi: Record<string, string> = { COMPLETATO: "✅ Appuntamento svolto", ANNULLATO: "❌ Appuntamento annullato", CONFERMATO: "👍 Appuntamento confermato dal cliente", PROGRAMMATO: "Appuntamento riaperto" };
  await diario(a.clienteId, a.commessaId, u.nome, `${testi[stato]}${a.esito ? `: ${a.esito}` : ""}.`);
  let msg = "Salvato.";
  // visita svolta: il task del centralino sul lead si chiude da solo
  if (stato === "COMPLETATO" && (await chiudiLeadDopoVisita(id, u.nome))) msg = "Salvato: il task del centralino è chiuso.";
  if (stato === "ANNULLATO") msg = esitoInvito(await inviaInvito(`APPUNTAMENTO:${id}`, "CANCEL")).replace("Invito", "Annullamento");
  revalidatePath("/calendario");
  revalidatePath(`/clienti/${a.clienteId}`);
  redirect(ritorno(formData, `/calendario/appuntamento/${id}`, msg));
}

export async function reinviaInvito(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const chiave = str(formData, "chiave");
  if (!chiave) return;
  const e = await inviaInvito(chiave);
  redirect(ritorno(formData, "/calendario", esitoInvito(e)));
}

/** Crea (o rigenera, se compromesso) il link privato del calendario personale */
export async function generaLinkCalendario(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  await prisma.utente.update({ where: { id: u.id }, data: { calendarioToken: randomBytes(24).toString("base64url") } });
  revalidatePath("/calendario/sul-telefono");
  redirect(ritorno(formData, "/calendario/sul-telefono"));
}

export async function spostaAppuntamentoRapido(formData: FormData) {
  // usato dai pulsanti "+1 giorno / +1 settimana" nella scheda appuntamento
  const id = str(formData, "id");
  const giorni = Number(str(formData, "giorni") ?? 0);
  if (!id || !giorni) return;
  const a = await prisma.appuntamento.findUnique({ where: { id } });
  if (!a) return;
  const fd = new FormData();
  fd.set("id", id);
  fd.set("dataOra", perInput(new Date(a.dataOra.getTime() + giorni * 86400_000)));
  fd.set("utenteId", a.utenteId);
  fd.set("tipo", a.tipo);
  fd.set("durataMin", String(a.durataMin));
  if (a.titolo) fd.set("titolo", a.titolo);
  if (a.luogo) fd.set("luogo", a.luogo);
  if (a.note) fd.set("note", a.note);
  if (a.invitaCliente) fd.set("invitaCliente", "on");
  return modificaAppuntamento(fd);
}

/** Testo dell'email con il link del calendario personale (per Google, iPhone, Outlook). */
function emailLinkCalendario(nome: string, https: string) {
  const webcal = https.replace(/^https:/, "webcal:");
  return [
    `Ciao ${nome.split(" ")[0]},`,
    "da oggi i tuoi appuntamenti, rilievi e pose del CRM possono comparire da soli nel calendario del tuo telefono.",
    `• Google Calendar (Android o computer): apri questo link dal computer, con il tuo account Google, e conferma «Aggiungi»:\n${`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`}\nPoi sul telefono, in Google Calendar › Impostazioni, attiva il calendario «CRM P&C».`,
    `• iPhone: tocca questo link dal telefono e conferma «Abbonati»:\n${webcal}`,
    `• Outlook: https://outlook.office.com/calendar/addfromweb?url=${encodeURIComponent(https)}&name=${encodeURIComponent("CRM P&C")}`,
    "Il link è personale: non inoltrarlo. Google aggiorna il calendario ogni qualche ora; per le novità urgenti arriva comunque l'invito via email.",
    "Gruppo P&C",
  ].join("\n\n");
}

/** Amministratore: crea il link calendario a chi non l'ha ancora e manda a ogni collega attivo il suo, con le istruzioni. */
export async function inviaLinkCalendarioATutti(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (u.ruolo !== "AMMINISTRATORE") redirect(ritorno(formData, "/calendario/sul-telefono", "Solo l'amministratore può mandare i link a tutti."));
  const { APP_URL, inviaMail } = await import("@/lib/mail/invio");
  const solo = str(formData, "utenteId");
  const team = await prisma.utente.findMany({ where: { stato: "ATTIVO", ...(solo ? { id: solo } : {}) }, select: { id: true, nome: true, email: true, calendarioToken: true } });
  let inviati = 0;
  const falliti: string[] = [];
  for (const p of team) {
    if (!/.+@.+\..+/.test(p.email) || p.email.endsWith(".invalid")) { falliti.push(`${p.nome} (senza email)`); continue; }
    const token = p.calendarioToken ?? randomBytes(24).toString("base64url");
    if (!p.calendarioToken) await prisma.utente.update({ where: { id: p.id }, data: { calendarioToken: token } });
    const e = await inviaMail({ a: [p.email], oggetto: "Il tuo calendario del CRM sul telefono", testo: emailLinkCalendario(p.nome, `${APP_URL}/api/calendario/${token}`) });
    if (e.inviata) inviati++; else falliti.push(`${p.nome} (${e.motivo ?? "non partita"})`);
  }
  revalidatePath("/calendario/sul-telefono");
  redirect(ritorno(formData, "/calendario/sul-telefono", `Link del calendario mandato a ${inviati} ${inviati === 1 ? "persona" : "persone"}.${falliti.length ? ` Non partito: ${falliti.join(", ")}.` : ""}`));
}

/** «Lo rifisso io»: il commerciale sposta l'appuntamento al giorno e all'ora che ha concordato con il cliente. */
export async function spostaAppuntamentoA(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  const quando = daOraRoma(str(formData, "dataOra"));
  if (!id) return;
  if (!quando) redirect(ritorno(formData, `/calendario/appuntamento/${id}`, "Scegli giorno e ora."));
  const a = await prisma.appuntamento.findUnique({ where: { id } });
  if (!a) return;
  const fd = new FormData();
  fd.set("id", id);
  fd.set("dataOra", perInput(quando!));
  fd.set("utenteId", a.utenteId);
  fd.set("tipo", a.tipo);
  fd.set("durataMin", String(a.durataMin));
  if (a.titolo) fd.set("titolo", a.titolo);
  if (a.luogo) fd.set("luogo", a.luogo);
  if (a.note) fd.set("note", a.note);
  // la spunta «manda la conferma anche al cliente» accanto a «Lo rifisso io»
  if (formData.get("invitaCliente") === "on") fd.set("invitaCliente", "on");
  return modificaAppuntamento(fd);
}

/**
 * «Da rifissare: ci pensa il centralino». L'appuntamento si chiude (annullato, con il motivo) e il lead torna alla
 * telefonista come «Appuntamento annullato · Definisci il seguito» per il giorno indicato. Se il cliente non viene da un
 * lead, se ne crea uno apposta così la telefonista lo trova nei suoi «Task di oggi».
 */
export async function rifissaDalCentralino(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  if (!id) return;
  // «❌ Appuntamento annullato» (richiesta di Rocco): non vuol dire «non interessato»; il centralino lo trova subito nei
  // task di oggi come «Motiva l'annullamento» e decide se richiamare più avanti o chiuderlo come non interessato
  const annullato = formData.get("annullato") === "1";
  const quando = (annullato ? null : daOraRoma(str(formData, "richiamaIl"))) ?? new Date();
  const note = str(formData, "note");
  const a = await prisma.appuntamento.findUnique({ where: { id }, include: { cliente: true } });
  if (!a) return;
  const { registraEsito } = await import("@/lib/automazioni/motore");
  const { esitiPossibili } = await import("@/lib/automazioni/percorsi");
  const { telefonistaDefaultPerBrand } = await import("@/lib/leadIngest");
  const testo = `${annullato ? "Annullato" : "Da rifissare"} (${u.nome}, appuntamento del ${giornoBreve(chiaveGiorno(a.dataOra))} ${oraRoma(a.dataOra)})${note ? `: ${note}` : ""}`;
  let lead = await prisma.lead.findFirst({ where: { appuntamentoId: a.id } })
    ?? (a.cliente.leadOrigineId ? await prisma.lead.findUnique({ where: { id: a.cliente.leadOrigineId } }) : null);
  if (lead && esitiPossibili(lead.fase).includes("APPUNTAMENTO_ANNULLATO")) {
    // stesso percorso di quando lo annulla il cliente: si fermano lettere e promemoria, avviso a centralino e venditore
    await registraEsito({ leadId: lead.id, esito: "APPUNTAMENTO_ANNULLATO", note: testo, utenteNome: u.nome });
  } else if (lead) {
    await prisma.lead.update({ where: { id: lead.id }, data: { fase: "APPUNTAMENTO_ANNULLATO", nonGestitoIl: null } });
    await prisma.leadEvento.create({ data: { leadId: lead.id, tipo: "lead.esito", testo, utenteNome: u.nome } });
  } else {
    const c = a.cliente;
    lead = await prisma.lead.create({
      data: {
        nome: c.nome, telefono: c.telefono ?? c.cellulare, email: c.email, brandId: c.brandId, fonte: "rifissare", fase: "APPUNTAMENTO_ANNULLATO",
        comune: c.comune, cap: c.cap, telefonistaId: await telefonistaDefaultPerBrand(c.brandId), note: `[${new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })} ${u.nome}] ${testo}`,
      },
    });
    await prisma.leadEvento.create({ data: { leadId: lead.id, tipo: "lead.esito", testo, utenteNome: u.nome } });
    if (!c.leadOrigineId) await prisma.cliente.update({ where: { id: c.id }, data: { leadOrigineId: lead.id } }).catch(() => null);
  }
  // la telefonista lo trova nei «Task di oggi» dal giorno scelto
  const l = await prisma.lead.update({ where: { id: lead!.id }, data: { scadenzaAzione: quando, telefonistaId: lead!.telefonistaId ?? (await telefonistaDefaultPerBrand(a.cliente.brandId)) }, include: { telefonista: { select: { nome: true } } } });
  await prisma.appuntamento.update({ where: { id }, data: { stato: "ANNULLATO", esito: testo } });
  await inviaInvito(`APPUNTAMENTO:${id}`, "CANCEL").catch(() => null);
  revalidatePath("/calendario");
  revalidatePath("/lead");
  revalidatePath(`/clienti/${a.clienteId}`);
  if (annullato) redirect(ritorno(formData, `/calendario/appuntamento/${id}`, `❌ Appuntamento annullato. ${l.telefonista?.nome ?? "La telefonista"} trova nei «Task di oggi» il task «Motiva l'annullamento»: richiamare più avanti o non interessato.`));
  redirect(ritorno(formData, `/calendario/appuntamento/${id}`, `📞 Mandato al centralino: ${l.telefonista?.nome ?? "la telefonista"} lo trova nei «Task di oggi» dal ${quando.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} per richiamare e rifissare.`));
}

/**
 * «🗑 Doppione» (Ugo 17/12/2026): un appuntamento messo due volte in calendario non deve tornare alla telefonista da richiamare.
 * L'appuntamento si annulla, il lead che esisteva solo per lui va nel cestino (30 giorni); se il cliente ha un altro appuntamento
 * valido il lead resta e passa a quello. L'annullamento arriva solo all'incaricato, mai al cliente (per lui l'altro appuntamento vale).
 */
export async function annullaDoppione(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  if (!id) return;
  const { annullaAppuntamentoDoppione } = await import("@/lib/lead/doppione-server");
  const r = await annullaAppuntamentoDoppione(id, u, str(formData, "note"));
  if (r.esito === "NON_TROVATO") redirect(ritorno(formData, "/calendario", "Appuntamento non trovato."));
  const incaricato = await prisma.utente.findUnique({ where: { id: r.utenteId }, select: { email: true } });
  if (incaricato?.email) await inviaInvito(`APPUNTAMENTO:${id}`, "CANCEL", { soloEmail: incaricato.email }).catch(() => null);
  revalidatePath("/calendario");
  revalidatePath("/lead");
  revalidatePath(`/clienti/${r.clienteId}`);
  const msg = r.esito === "CESTINO" ? `🗑 Doppione annullato. Il lead ${r.leadNome ?? ""} è nel cestino (si recupera per 30 giorni da Impostazioni › Registro e cestino): non torna al centralino.`
    : r.esito === "TIENI" ? "🗑 Doppione annullato. Il lead resta perché il cliente ha un altro appuntamento in calendario: non torna al centralino."
    : "🗑 Doppione annullato (nessun lead collegato).";
  redirect(ritorno(formData, `/calendario/appuntamento/${id}`, msg));
}

/** Riunione interna (richiesta di Rocco): una o più persone del team, nessun cliente; l'invito parte da solo a tutti. */
export async function creaRiunione(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const dataOra = daOraRoma(str(formData, "dataOra"));
  const titolo = str(formData, "titolo") ?? "Riunione";
  const partecipanti = [...new Set(formData.getAll("partecipanti").map(String).filter(Boolean))];
  if (!dataOra) redirect(ritorno(formData, "/calendario", "Scegli giorno e ora della riunione."));
  if (!partecipanti.length) redirect(ritorno(formData, "/calendario", "Scegli almeno una persona del team per la riunione."));
  const validi = await prisma.utente.findMany({ where: { id: { in: partecipanti }, stato: "ATTIVO" }, select: { id: true } });
  const r = await prisma.riunione.create({
    data: {
      titolo, dataOra: dataOra!, partecipanti: validi.map((x) => x.id),
      durataMin: Math.max(15, Math.min(600, Number(str(formData, "durataMin") ?? 60) || 60)),
      luogo: str(formData, "luogo"), note: str(formData, "note"), creatoDaNome: u.nome,
    },
  });
  const e = await invitaRiunione(r.id);
  revalidatePath("/calendario");
  redirect(ritorno(formData, `/calendario?giorno=${chiaveGiorno(dataOra!)}`, `👥 Riunione salvata. ${e.inviati.length ? `Invito mandato a ${e.inviati.length} ${e.inviati.length === 1 ? "persona" : "persone"}.` : `Invito non inviato (${e.motivo ?? "nessuna email"}).`}`));
}

/** Annulla la riunione: sparisce dal calendario e i partecipanti ricevono l'annullamento. */
export async function annullaRiunione(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id");
  if (!id) return;
  const r = await prisma.riunione.update({ where: { id }, data: { stato: "ANNULLATO" } });
  await invitaRiunione(id, "CANCEL");
  revalidatePath("/calendario");
  redirect(`/calendario?giorno=${chiaveGiorno(r.dataOra)}&msg=${encodeURIComponent("Riunione annullata: i partecipanti hanno ricevuto l'avviso.")}`);
}

/** Il rilievo della pratica che corrisponde a un appuntamento di rilievo collegato (stesso tecnico e stesso momento, ancora da fare). */
async function rilievoCollegato(a: { tipo: string; commessaId: string | null; utenteId: string; dataOra: Date }) {
  if (a.tipo !== "SOPRALLUOGO" || !a.commessaId) return null;
  return prisma.rilievo.findFirst({ where: { commessaId: a.commessaId, tecnicoId: a.utenteId, dataOra: a.dataOra, stato: "PROGRAMMATO" }, select: { id: true } });
}

/**
 * «📁 Collega al progetto» (richiesta di Ugo 18/11/2026): l'appuntamento si aggancia a una pratica aperta dello stesso cliente.
 * Se è un rilievo nasce il rilievo della pratica (stesso tecnico, giorno e ora; nel calendario si vede una volta sola), il task
 * «Appuntamento di rilievo» passa al tecnico e i documenti caricati per il rilievo passano nella cartella «Rilievi misura» della pratica.
 */
export async function collegaAppuntamentoProgetto(formData: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const id = str(formData, "id"), commessaId = str(formData, "commessaId");
  const torna = `/calendario/appuntamento/${id}`;
  if (!id) return;
  if (!commessaId) redirect(ritorno(formData, torna, "Scegli il progetto da collegare."));
  const r = await collegaInterno(id, commessaId!, u.nome);
  if (!r.ok) redirect(ritorno(formData, torna, r.motivo));
  revalidatePath("/calendario");
  redirect(ritorno(formData, torna, `Collegato al progetto ${r.nome}.${r.creato ? " Il rilievo ora si carica dal progetto." : ""}`));
}

/** Aggancia l'appuntamento alla pratica (vedi collegaAppuntamentoProgetto). Già collegato a quella pratica = ok senza fare nulla. */
async function collegaInterno(id: string, commessaId: string, chi: string): Promise<{ ok: true; nome: string; creato: boolean } | { ok: false; motivo: string }> {
  const a = await prisma.appuntamento.findUnique({ where: { id }, include: { utente: { select: { id: true, nome: true } }, cliente: true } });
  const c = await prisma.commessa.findUnique({ where: { id: commessaId }, select: { id: true, clienteId: true, numero: true, anno: true } });
  if (!a || !c || c.clienteId !== a.clienteId) return { ok: false, motivo: "Il progetto non è di questo cliente." };
  const nome = `C${c.anno}-${String(c.numero).padStart(3, "0")}`;
  if (a.commessaId === c.id) return { ok: true, nome, creato: false };
  await prisma.appuntamento.update({ where: { id: a.id }, data: { commessaId: c.id } });
  let creato = false;
  if (a.tipo === "SOPRALLUOGO") {
    const esiste = await prisma.rilievo.findFirst({ where: { commessaId: c.id, tecnicoId: a.utenteId, dataOra: a.dataOra } });
    if (!esiste && a.stato !== "ANNULLATO") {
      const indirizzo = a.luogo || [a.cliente.indirizzo, a.cliente.cap, a.cliente.comune, a.cliente.provincia].filter(Boolean).join(", ");
      await prisma.rilievo.create({ data: { commessaId: c.id, tecnicoId: a.utenteId, dataOra: a.dataOra, indirizzo: indirizzo || null, note: a.note, stato: "PROGRAMMATO" } });
      creato = true;
      const { chiudiTaskFase } = await import("@/app/flusso-actions");
      await chiudiTaskFase(c.id, "RILIEVO_APP", a.utente).catch(() => false);
    }
    // documenti caricati per questo rilievo nella scheda del cliente → cartella «Rilievi misura» della pratica
    await prisma.documento.updateMany({
      where: { entita: "CLIENTE", entitaId: a.clienteId, cartella: "Rilievi misura", createdAt: { gte: a.createdAt } },
      data: { entita: "COMMESSA", entitaId: c.id },
    });
  }
  await diario(a.clienteId, c.id, chi, `🔗 ${nomeTipoAppuntamento(a.tipo)} del ${giornoBreve(chiaveGiorno(a.dataOra))} ore ${oraRoma(a.dataOra)} con ${a.utente.nome} collegato al progetto${creato ? ": rilievo programmato nella pratica" : ""}.`);
  revalidatePath(`/commesse/${c.id}`);
  return { ok: true, nome, creato };
}

/** Può toccare l'appuntamento: l'incaricato o chi vede tutto il calendario. */
async function appuntamentoMio(id: string) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const a = await prisma.appuntamento.findUnique({ where: { id }, include: { cliente: true } });
  if (!a) return null;
  const { vedeTutti } = await import("@/lib/calendario/eventi");
  if (!vedeTutti(u) && a.utenteId !== u.id) return null;
  return { u, a };
}

/**
 * «✏️ Correggi l'indirizzo» (richiesta di Ugo 20/11/2026): il tecnico corregge dove andare; vale per l'appuntamento
 * e per il rilievo della pratica collegato. Vuoto = torna l'indirizzo della scheda cliente.
 */
export async function aggiornaIndirizzoAppuntamento(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const r = await appuntamentoMio(id);
  const torna = `/calendario/appuntamento/${id}`;
  if (!r) redirect(ritorno(formData, torna, "Non puoi modificare questo appuntamento."));
  const { u, a } = r!;
  const luogo = str(formData, "luogo");
  const ril = await rilievoCollegato(a);
  await prisma.appuntamento.update({ where: { id }, data: { luogo } });
  const indirizzo = luogo || [a.cliente.indirizzo, a.cliente.cap, a.cliente.comune, a.cliente.provincia].filter(Boolean).join(", ") || null;
  if (ril) await prisma.rilievo.update({ where: { id: ril.id }, data: { indirizzo } });
  await diario(a.clienteId, a.commessaId, u.nome, `📍 Indirizzo dell'appuntamento: ${indirizzo ?? "—"}.`);
  revalidatePath("/calendario");
  redirect(ritorno(formData, torna, "Indirizzo salvato."));
}

/**
 * «✅ Eseguito: carica il rilievo» (richiesta di Ugo 20/11/2026): l'appuntamento di rilievo si chiude come svolto e si apre il
 * progetto nel punto in cui si caricano misure, foto, PDF e materiale. Se non è ancora collegato si collega al progetto scelto.
 */
export async function rilievoEseguito(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const r = await appuntamentoMio(id);
  const torna = `/calendario/appuntamento/${id}`;
  if (!r) redirect(ritorno(formData, torna, "Non puoi modificare questo appuntamento."));
  const { u, a } = r!;
  const commessaId = a.commessaId ?? str(formData, "commessaId");
  if (commessaId && commessaId !== a.commessaId) {
    const c = await collegaInterno(a.id, commessaId, u.nome);
    if (!c.ok) redirect(ritorno(formData, torna, c.motivo));
  }
  if (a.stato !== "COMPLETATO") {
    await prisma.appuntamento.update({ where: { id }, data: { stato: "COMPLETATO" } });
    await diario(a.clienteId, commessaId, u.nome, "✅ Rilievo eseguito.");
  }
  revalidatePath("/calendario");
  revalidatePath(`/clienti/${a.clienteId}`);
  if (!commessaId) redirect(ritorno(formData, torna, "Rilievo segnato come eseguito. Il cliente non ha un progetto aperto: carica i file qui sotto in «Rilievi misura»."));
  redirect(`/commesse/${commessaId}?passo=RILIEVO&fatto=${encodeURIComponent("Rilievo eseguito: carica qui misure, foto, PDF e il materiale da aggiungere.")}#rilievo`);
}
