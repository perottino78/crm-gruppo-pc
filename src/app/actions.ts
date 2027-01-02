"use server";

import { visibilitaArticoliWhere } from "@/lib/articoli/server";
import { puo } from "@/lib/permessi/catalogo";
import { ricalcolaTotali } from "@/lib/preventivi/totali";
import { calcolaFinanziamento } from "@/lib/finanziamenti/tabelle";
import { leggiTabelleFinanziamento } from "@/lib/finanziamenti/server";
import { portaSolarisInOfferta } from "@/lib/solaris/porta-in-offerta";
import { puoMarketing, RUOLI_CREABILI_MARKETING } from "@/lib/utenti/stato";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { mettiNelCestino } from "@/lib/cestino";
import { revalidatePath } from "next/cache";
import { svuotaCacheListino } from "@/lib/listini/cache";
import { redirect } from "next/navigation";
import { aliquotaIvaPerPaese } from "@/lib/pricing";
import { trovaFasciaPrezzo, calcolaPrezzoAFormula } from "@/lib/prezzoPerMisura";
import { misureRasomuro } from "@/lib/listini/rasomuro";
import { lattAlMetro, prezzoPerLunghezza } from "@/lib/listini/lattoneria";
import { UNITA_VETRO_ALZANTE, prezzoCambioVetro } from "@/lib/listini/alzanti";
import { prezzoCambioVetroLumen } from "@/lib/listini/lumen";
import { prezzoCambioVetroPvc } from "@/lib/listini/accessori-pvc";
import { prezzoCambioVetroPlasma30Wood } from "@/lib/listini/plasma30wood";
import { prezzoCambioVetroPlasma30Slim } from "@/lib/listini/plasma30slim";
import { hashPassword, verificaPassword, creaSessione, distruggiSessione, getCurrentUser, isAmministratore } from "@/lib/auth";
import { calcolaCodiceFiscale } from "@/lib/codiceFiscale";
import { provenienzaDaFonte } from "@/lib/clienti/provenienza";
import { avviaNuovoLead, eseguiDopoRisposta } from "@/lib/automazioni/motore";

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

function flt(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === null) return null;
  const n = Number(v.replace(",", "."));
  return isNaN(n) ? null : n;
}

function boolCheckbox(fd: FormData, key: string): boolean {
  return fd.get(key) === "on";
}

function dataOrNull(fd: FormData, key: string): Date | null {
  const v = str(fd, key);
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}


// Offerta confermata = bloccata: righe, prezzi e condizioni non si toccano più (si sblocca solo da amministratore)
async function offertaBloccata(formData: FormData, idEPreventivo = false): Promise<boolean> {
  const id = str(formData, "preventivoId") ?? (idEPreventivo ? str(formData, "id") : null);
  if (!id) return false;
  const p = await prisma.preventivo.findUnique({ where: { id }, select: { confermatoIl: true } });
  return !!p?.confermatoIl;
}

export async function creaLead(formData: FormData) {
  const nome = str(formData, "nome");
  const brandId = str(formData, "brandId");
  if (!nome || !brandId) return;
  const utente = await getCurrentUser();

  const lead = await prisma.lead.create({
    data: {
      nome,
      telefono: str(formData, "telefono"),
      email: str(formData, "email"),
      fonte: provenienzaDaFonte(str(formData, "fonte") ?? "FACEBOOK"),
      brandId,
      telefonistaId: utente?.id,
    },
  });
  await avviaNuovoLead(lead.id);
  eseguiDopoRisposta();
  revalidatePath("/clienti");
  revalidatePath("/");
}

export async function aggiornaFaseLead(formData: FormData) {
  const id = str(formData, "id");
  const fase = str(formData, "fase");
  if (!id || !fase) return;
  await prisma.lead.update({ where: { id }, data: { fase } });
  revalidatePath("/clienti");
  revalidatePath("/");
}

export async function convertiLeadInCliente(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return;
  const utente = await getCurrentUser();
  await prisma.cliente.create({
    data: {
      nome: lead.nome,
      telefono: lead.telefono,
      email: lead.email,
      brandId: lead.brandId,
      leadOrigineId: lead.id,
      // la provenienza del lead passa al cliente: così finisce subito nel filtro campagne giusto
      origine: provenienzaDaFonte(lead.fonte),
      categoria: "Lead",
      responsabileId: utente?.id ?? lead.telefonistaId,
      consensoMarketingIl: lead.consensoMarketingIl,
      disiscritto: lead.disiscritto,
    },
  });
  await prisma.lead.update({ where: { id }, data: { fase: "APPUNTAMENTO_FISSATO" } });
  revalidatePath("/clienti");
}

export async function creaCliente(formData: FormData) {
  const nome = str(formData, "nome");
  const brandId = str(formData, "brandId");
  if (!nome || !brandId) return;
  const utente = await getCurrentUser();
  await prisma.cliente.create({
    data: {
      nome,
      telefono: str(formData, "telefono"),
      email: str(formData, "email"),
      indirizzo: str(formData, "indirizzo"),
      cap: str(formData, "cap"),
      comune: str(formData, "comune"),
      provincia: str(formData, "provincia"),
      paese: str(formData, "paese") ?? "IT",
      brandId,
      responsabileId: utente?.id,
      origine: provenienzaDaFonte(str(formData, "origine")),
    },
  });
  revalidatePath("/clienti");
}

export async function aggiornaCliente(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: {
      telefono: str(formData, "telefono"),
      email: str(formData, "email"),
      indirizzo: str(formData, "indirizzo"),
      cap: str(formData, "cap"),
      comune: str(formData, "comune"),
      provincia: str(formData, "provincia"),
    },
  });
  revalidatePath(`/clienti/${id}`);
  revalidatePath("/clienti");
}

// ===== Scheda Anagrafica estesa cliente (tab stile Bconsole) =====

export async function aggiornaClienteAnagrafica(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: {
      nome: str(formData, "nome") ?? undefined,
      telefono: str(formData, "telefono"),
      altroTelefono: str(formData, "altroTelefono"),
      cellulare: str(formData, "cellulare"),
      sitoWeb: str(formData, "sitoWeb"),
      email: str(formData, "email"),
      altraEmail: str(formData, "altraEmail"),
      emailOrdiniFornitore: str(formData, "emailOrdiniFornitore"),
      paese: str(formData, "paese") ?? "IT",
      comune: str(formData, "comune"),
      frazione: str(formData, "frazione"),
      indirizzo: str(formData, "indirizzo"),
      cap: str(formData, "cap"),
      provincia: str(formData, "provincia"),
      regione: str(formData, "regione"),
      descrizione: str(formData, "descrizione"),
    },
  });
  revalidatePath(`/clienti/${id}`);
  revalidatePath("/clienti");
}

// Dati persona fisica: se compilati cognome+nome+sesso+data+comune di nascita, calcola e
// salva automaticamente il Codice Fiscale (come in Bconsole). Non sovrascrive un C.F. già
// presente se i dati anagrafici non sono sufficienti per ricalcolarlo.
export async function aggiornaClientePersonaFisica(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;

  const tipoAnagrafica = str(formData, "tipoAnagrafica") ?? "AZIENDA";
  const cognome = str(formData, "cognome");
  const nomePersona = str(formData, "nomePersona");
  const sesso = str(formData, "sesso") as "M" | "F" | null;
  const dataNascita = dataOrNull(formData, "dataNascita");
  const comuneNascita = str(formData, "comuneNascita");
  const provinciaNascita = str(formData, "provinciaNascita");

  let codiceFiscaleCalcolato: string | null = null;
  if (cognome && nomePersona && sesso && dataNascita && comuneNascita) {
    codiceFiscaleCalcolato = await calcolaCodiceFiscale({
      cognome,
      nome: nomePersona,
      sesso,
      dataNascita,
      comuneNascita,
    });
  }

  await prisma.cliente.update({
    where: { id },
    data: {
      tipoAnagrafica,
      cognome,
      nomePersona,
      sesso,
      dataNascita,
      comuneNascita,
      provinciaNascita,
      // Se il calcolo è riuscito aggiorna il C.F.; altrimenti lascia quello già salvato
      // (eventualmente inserito a mano dall'operatore in Amministrazione).
      ...(codiceFiscaleCalcolato ? { codiceFiscale: codiceFiscaleCalcolato } : {}),
    },
  });
  revalidatePath(`/clienti/${id}`);
}

export async function aggiornaClienteProfilazione(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: {
      bloccato: boolCheckbox(formData, "bloccato"),
      origine: str(formData, "origine")?.toUpperCase() ?? null,
      statoLead: str(formData, "statoLead"),
      settore: str(formData, "settore"),
      km: flt(formData, "km") ?? 0,
      tipologia: str(formData, "tipologia"),
      categoria: str(formData, "categoria"),
      condivisioni: str(formData, "condivisioni"),
      tag: str(formData, "tag"),
      responsabileId: str(formData, "responsabileId"),
    },
  });
  revalidatePath(`/clienti/${id}`);
}

export async function aggiornaClienteCommerciale(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: {
      pagamento: str(formData, "pagamento"),
      bancaAppoggio: str(formData, "bancaAppoggio"),
      euroAlKm: flt(formData, "euroAlKm") ?? 0,
      resa: str(formData, "resa"),
      provvigione: flt(formData, "provvigione") ?? 0,
      budgetAnnoCorrente: flt(formData, "budgetAnnoCorrente") ?? 0,
      budgetAnnoProssimo: flt(formData, "budgetAnnoProssimo") ?? 0,
      centroRicavo: str(formData, "centroRicavo"),
      codiceIvaCliente: str(formData, "codiceIvaCliente"),
      scontoTier1: flt(formData, "scontoTier1") ?? 0,
      scontoTier2: flt(formData, "scontoTier2") ?? 0,
      scontoTier3: flt(formData, "scontoTier3") ?? 0,
      scontoTier4: flt(formData, "scontoTier4") ?? 0,
      tipoCosto: str(formData, "tipoCosto"),
      corriere: str(formData, "corriere"),
      valuta: str(formData, "valuta"),
      lingua: str(formData, "lingua") ?? "it_IT",
      nsNumeroFornitore: str(formData, "nsNumeroFornitore"),
      fido: flt(formData, "fido"),
    },
  });
  revalidatePath(`/clienti/${id}`);
}

export async function aggiornaClienteAmministrazione(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: {
      emailInvioFatture: str(formData, "emailInvioFatture"),
      rea: str(formData, "rea"),
      isoNazione: str(formData, "isoNazione"),
      piva: str(formData, "piva"),
      codiceFiscale: str(formData, "codiceFiscale"),
      esigibilitaIva: str(formData, "esigibilitaIva"),
      regimeFiscale: str(formData, "regimeFiscale"),
      pec: str(formData, "pec"),
      codiceDestinatario: str(formData, "codiceDestinatario") ?? "0000000",
      codEori: str(formData, "codEori"),
      fatturaPA: boolCheckbox(formData, "fatturaPA"),
      senzaCigCup: boolCheckbox(formData, "senzaCigCup"),
      cessioneCredito: boolCheckbox(formData, "cessioneCredito"),
      soggettoRitenuta: boolCheckbox(formData, "soggettoRitenuta"),
      addebitoSpese: boolCheckbox(formData, "addebitoSpese"),
      bolloInFattura: boolCheckbox(formData, "bolloInFattura"),
      addebitoBollo: boolCheckbox(formData, "addebitoBollo"),
      importoBollo: flt(formData, "importoBollo") ?? 0,
    },
  });
  revalidatePath(`/clienti/${id}`);
}

export async function aggiornaClienteNote(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  await prisma.cliente.update({
    where: { id },
    data: { noteLibere: str(formData, "noteLibere") },
  });
  revalidatePath(`/clienti/${id}`);
}

// --- Referenti ---

export async function creaReferente(formData: FormData) {
  const clienteId = str(formData, "clienteId");
  const nome = str(formData, "nome");
  if (!clienteId || !nome) return;
  await prisma.referente.create({
    data: {
      clienteId,
      nome,
      cognome: str(formData, "cognome"),
      ruolo: str(formData, "ruolo"),
      telefono: str(formData, "telefono"),
      email: str(formData, "email"),
    },
  });
  revalidatePath(`/clienti/${clienteId}`);
}

export async function eliminaReferente(formData: FormData) {
  const id = str(formData, "id");
  const clienteId = str(formData, "clienteId");
  if (!id || !clienteId) return;
  await prisma.referente.delete({ where: { id } });
  revalidatePath(`/clienti/${clienteId}`);
}

// --- Altri indirizzi ---

export async function creaIndirizzoCliente(formData: FormData) {
  const clienteId = str(formData, "clienteId");
  if (!clienteId) return;
  await prisma.indirizzoCliente.create({
    data: {
      clienteId,
      etichetta: str(formData, "etichetta") ?? "Altro indirizzo",
      indirizzo: str(formData, "indirizzo"),
      comune: str(formData, "comune"),
      cap: str(formData, "cap"),
      provincia: str(formData, "provincia"),
      referente: str(formData, "referente"),
      note: str(formData, "note"),
    },
  });
  revalidatePath(`/clienti/${clienteId}`);
}

export async function eliminaIndirizzoCliente(formData: FormData) {
  const id = str(formData, "id");
  const clienteId = str(formData, "clienteId");
  if (!id || !clienteId) return;
  await prisma.indirizzoCliente.delete({ where: { id } });
  revalidatePath(`/clienti/${clienteId}`);
}

// --- Correlazioni fra anagrafiche ---

export async function creaCorrelazione(formData: FormData) {
  const clienteId = str(formData, "clienteId");
  const correlatoId = str(formData, "correlatoId");
  if (!clienteId || !correlatoId || clienteId === correlatoId) return;
  await prisma.clienteCorrelazione.create({
    data: {
      clienteId,
      correlatoId,
      tipologia: str(formData, "tipologia") ?? "Account di fatturazione",
      principale: boolCheckbox(formData, "principale"),
    },
  });
  revalidatePath(`/clienti/${clienteId}`);
}

export async function eliminaCorrelazione(formData: FormData) {
  const id = str(formData, "id");
  const clienteId = str(formData, "clienteId");
  if (!id || !clienteId) return;
  await prisma.clienteCorrelazione.delete({ where: { id } });
  revalidatePath(`/clienti/${clienteId}`);
}

// Numero offerta progressivo per brand, resettato ogni anno solare (1, 2, 3... dal 1 gennaio).
// Non e' garantito atomico sotto concorrenza estrema, accettabile per il volume di questo CRM.
async function prossimoNumeroOfferta(brandId: string): Promise<number> {
  // anno di Roma; il massimo (non «l'ultimo in ordine decrescente»: in Postgres i vuoti vengono prima, e le offerte
  // senza numero — es. quelle prese in carico da BConsole — facevano ripartire sempre da 1: segnalato da Rocco)
  const anno = Number(new Date().toLocaleString("en-US", { timeZone: "Europe/Rome", year: "numeric" }));
  const inizioAnno = new Date(Date.UTC(anno - 1, 11, 31, 22));
  const inizioAnnoSuccessivo = new Date(Date.UTC(anno, 11, 31, 22));
  const max = await prisma.preventivo.aggregate({
    where: { brandId, createdAt: { gte: inizioAnno, lt: inizioAnnoSuccessivo }, numeroOfferta: { not: null } },
    _max: { numeroOfferta: true },
  });
  return (max._max.numeroOfferta ?? 0) + 1;
}

// Validità standard di un'offerta: 15 giorni dalla creazione (modificabile a mano dalla pagina preventivo).
const GIORNI_VALIDITA_OFFERTA = 15;
function scadenzaDefault(): Date {
  const d = new Date();
  d.setDate(d.getDate() + GIORNI_VALIDITA_OFFERTA);
  return d;
}

// Archivia in automatico le offerte ancora APERTE la cui scadenza è passata.
// Le offerte senza scadenza (create prima di questa funzione) non vengono toccate.
export async function archiviaOfferteScadute() {
  await prisma.preventivo.updateMany({
    where: { archiviato: false, stato: "APERTO", scadenza: { lt: new Date() } },
    data: { archiviato: true },
  });
}

export async function archiviaPreventivo(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const p = await prisma.preventivo.update({ where: { id }, data: { archiviato: true } });
  revalidatePath("/preventivi");
  revalidatePath(`/clienti/${p.clienteId}`);
  revalidatePath(`/commerciali/${p.commercialeId}`);
  redirect("/preventivi");
}

// Ripristina un'offerta archiviata; se la scadenza è già passata la riporta a 15 giorni da oggi
// (altrimenti verrebbe riarchiviata subito).
export async function ripristinaPreventivo(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const orig = await prisma.preventivo.findUnique({ where: { id } });
  if (!orig) return;
  const scaduta = orig.scadenza && orig.scadenza < new Date();
  await prisma.preventivo.update({
    where: { id },
    data: { archiviato: false, ...(scaduta ? { scadenza: scadenzaDefault() } : {}) },
  });
  revalidatePath("/preventivi");
  revalidatePath(`/preventivi/${id}`);
}

export async function aggiornaScadenzaPreventivo(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const s = str(formData, "scadenza");
  await prisma.preventivo.update({ where: { id }, data: { scadenza: s ? new Date(s) : null } });
  revalidatePath(`/preventivi/${id}`);
  revalidatePath("/preventivi");
}

// Pagamento splittato con finanziamento (tabelle del simulatore): una parte la paga subito il cliente, il resto in rate.
// Tabella vuota = nessun finanziamento. Se il totale dell'offerta cambia dopo, il calcolo si rifà da solo alla stampa.
export async function salvaFinanziamento(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const tabellaId = str(formData, "tabellaId");
  if (!tabellaId) {
    await prisma.preventivo.update({ where: { id }, data: { finanziamento: Prisma.DbNull } });
  } else {
    const p = await prisma.preventivo.findUnique({ where: { id }, select: { totaleNetto: true, totaleIva: true } });
    if (!p) return;
    const totale = p.totaleNetto + p.totaleIva;
    // dati mancanti o fuori dalla tabella scelta: si parte da valori sensati (60 rate o il massimo/minimo consentito)
    const tabelle = await leggiTabelleFinanziamento();
    const tab = tabelle.find((x) => x.id === tabellaId);
    const rateIn = parseInt(str(formData, "rate") || "0", 10);
    // stessa tabella e numero di rate fuori dai limiti: bloccato con avviso; se cambia la tabella, le rate si portano da sole dentro i suoi limiti
    const precedente = (await prisma.preventivo.findUnique({ where: { id }, select: { finanziamento: true } }))?.finanziamento as { tabellaId?: string } | null;
    if (tab && precedente?.tabellaId === tabellaId && rateIn > 0 && (rateIn < tab.rateDa || rateIn > tab.rateA))
      return redirect(`/preventivi/${id}?finerr=${encodeURIComponent(`Numero rate da ${tab.rateDa} a ${tab.rateA}.`)}#finanziamento`);
    const rate = tab ? Math.min(tab.rateA, Math.max(tab.rateDa, rateIn > 0 ? rateIn : 60)) : rateIn;
    // «Il cliente paga subito» è la cifra che decide il commerciale; il resto si finanzia (vuoto = tutto finanziato, fino al massimo della tabella)
    const subGrezzo = str(formData, "pagaSubito") ?? "";
    // «18.200» = diciottomiladuecento (punto delle migliaia), «18.2» = 18,2
    const subStr = subGrezzo.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(subGrezzo) ? subGrezzo.replace(/\./g, "").replace(",", ".") : subGrezzo;
    const minimoSubito = Math.max(0, totale - (tab?.importoMax ?? totale));
    const pagaSubito = subStr ? parseFloat(subStr) : minimoSubito;
    if (!Number.isFinite(pagaSubito)) return redirect(`/preventivi/${id}?finerr=${encodeURIComponent("Cifra «paga subito» non valida.")}#finanziamento`);
    const e = calcolaFinanziamento({ tabellaId, rate, pagaSubito }, totale, tabelle);
    if (!e.ok) return redirect(`/preventivi/${id}?finerr=${encodeURIComponent(e.errore)}#finanziamento`);
    await prisma.preventivo.update({ where: { id }, data: { finanziamento: { tabellaId, rate, pagaSubito } } });
  }
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

// Eliminazione definitiva: righe, optional, sezioni e promemoria vanno via con l'offerta.
// Non consentita se esiste già un progetto/commessa collegato (offerta accettata e lavorata): in quel caso archiviare.
export async function eliminaPreventivo(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const p = await prisma.preventivo.findUnique({ where: { id }, include: { progetto: true, commessa: true } });
  if (!p) redirect("/preventivi");
  if (p.progetto || p.commessa) {
    redirect(`/preventivi/${id}?errore=${encodeURIComponent("Offerta con commessa/progetto collegato: non eliminabile, usa Archivia.")}`);
  }
  // Prima una copia nel cestino (30 giorni, si ripristina da Impostazioni › Registro e cestino), poi si elimina tutto
  // quello che dipende dall'offerta: anche il progetto Solaris Studio, che prima bloccava l'eliminazione con un errore.
  let errore: string | null = null;
  try {
    const u = await getCurrentUser();
    await mettiNelCestino("PREVENTIVO", id, { id: u?.id, nome: u?.nome });
    const solaris = await prisma.solarisProgetto.findMany({ where: { preventivoId: id }, select: { id: true } });
    const idRighe = (await prisma.rigaPreventivo.findMany({ where: { preventivoId: id }, select: { id: true } })).map((x) => x.id);
    await prisma.$transaction([
      prisma.documento.deleteMany({ where: { entita: "RIGA_PREVENTIVO", entitaId: { in: idRighe } } }),
      prisma.solarisFoto.deleteMany({ where: { progettoId: { in: solaris.map((x) => x.id) } } }),
      prisma.solarisProgetto.deleteMany({ where: { preventivoId: id } }),
      prisma.emailOfferta.deleteMany({ where: { preventivoId: id } }),
      prisma.rigaOptional.deleteMany({ where: { riga: { preventivoId: id } } }),
      prisma.rigaPreventivo.deleteMany({ where: { preventivoId: id } }),
      prisma.sezionePreventivo.deleteMany({ where: { preventivoId: id } }),
      prisma.promemoriaInviato.deleteMany({ where: { preventivoId: id } }),
      prisma.preventivo.delete({ where: { id } }),
    ]);
  } catch (e) {
    console.error("eliminaPreventivo", e);
    errore = `Eliminazione non riuscita: ${e instanceof Error ? e.message.split("\n").pop()?.slice(0, 200) : String(e)}`;
  }
  if (errore) redirect(`/preventivi/${id}?errore=${encodeURIComponent(errore)}`);
  revalidatePath("/preventivi");
  revalidatePath(`/clienti/${p.clienteId}`);
  revalidatePath(`/commerciali/${p.commercialeId}`);
  redirect(`/preventivi?ok=${encodeURIComponent("Offerta eliminata: resta nel cestino per 30 giorni (Impostazioni › Registro e cestino).")}`);
}

export async function creaPreventivo(formData: FormData) {
  const clienteId = str(formData, "clienteId");
  const brandId = str(formData, "brandId");
  const commercialeId = str(formData, "commercialeId");
  if (!clienteId || !brandId || !commercialeId) {
    const manca = !clienteId ? "il cliente (cercalo e sceglilo dall'elenco)" : !commercialeId ? "il commerciale" : "il marchio";
    redirect(`/preventivi/nuovo?${new URLSearchParams({ errore: `Manca ${manca}.`, ...(clienteId ? { cliente: clienteId } : {}) })}`);
  }

  const cliente = await prisma.cliente.findUnique({ where: { id: clienteId! } });
  if (!cliente) redirect(`/preventivi/nuovo?errore=${encodeURIComponent("Cliente non trovato.")}`);
  const { aliquota } = aliquotaIvaPerPaese(cliente!.paese ?? "IT");
  const numeroOfferta = await prossimoNumeroOfferta(brandId!);
  const oggetto = str(formData, "oggetto")?.slice(0, 300) ?? null;

  const preventivo = await prisma.preventivo.create({
    data: { clienteId: clienteId!, brandId: brandId!, commercialeId: commercialeId!, aliquotaIva: aliquota, numeroOfferta, scadenza: scadenzaDefault(), oggetto },
  });
  revalidatePath("/preventivi");
  revalidatePath("/");
  revalidatePath(`/clienti/${clienteId}`);
  redirect(`/preventivi/${preventivo.id}`);
}


// Duplica un'intera offerta con data di creazione odierna e nuovo numero offerta progressivo:
// copia sezioni, righe e optional, riparte da stato APERTO. L'offerta compare sotto il profilo
// del commerciale che la duplica (utente loggato, altrimenti quello dell'offerta originale).
export async function duplicaPreventivo(formData: FormData) {
  const id = str(formData, "id");
  if (!id) return;
  const orig = await prisma.preventivo.findUnique({
    where: { id },
    include: { sezioni: true, righe: { include: { optionali: true } } },
  });
  if (!orig) return;
  const utente = await getCurrentUser().catch(() => null);
  const commercialeId = utente?.id ?? orig.commercialeId;
  const numeroOfferta = await prossimoNumeroOfferta(orig.brandId);

  const nuovo = await prisma.preventivo.create({
    data: {
      clienteId: orig.clienteId,
      brandId: orig.brandId,
      commercialeId,
      stato: "APERTO",
      numeroOfferta,
      aliquotaIva: orig.aliquotaIva,
      oggetto: orig.oggetto,
      scontoPercentuale: orig.scontoPercentuale,
      prezzoManualeAttivo: orig.prezzoManualeAttivo,
      prezzoManualeTotale: orig.prezzoManualeTotale,
      condizioniPagamento: orig.condizioniPagamento,
      condizioniConsegna: orig.condizioniConsegna,
      immagineCopertinaUrl: orig.immagineCopertinaUrl,
      duplicatoDaId: orig.id,
      scadenza: scadenzaDefault(),
    },
  });

  const mappaSezioni = new Map<string, string>();
  for (const sez of orig.sezioni) {
    const n = await prisma.sezionePreventivo.create({
      data: { preventivoId: nuovo.id, nome: sez.nome, ordine: sez.ordine },
    });
    mappaSezioni.set(sez.id, n.id);
  }
  for (const r of orig.righe) {
    const nr = await prisma.rigaPreventivo.create({
      data: {
        preventivoId: nuovo.id,
        prodottoId: r.prodottoId,
        testoLibero: r.testoLibero,
        quantita: r.quantita,
        prezzoUnitario: r.prezzoUnitario,
        optionalDescrizione: r.optionalDescrizione,
        optionalPrezzo: r.optionalPrezzo,
        mostraDescrizione: r.mostraDescrizione,
        allegaScheda: r.allegaScheda,
        aliquotaIva: r.aliquotaIva,
        misuraLarghezza: r.misuraLarghezza,
        misuraAltezza: r.misuraAltezza,
        descrizionePersonalizzata: r.descrizionePersonalizzata,
        ordine: r.ordine,
        sezioneId: r.sezioneId ? mappaSezioni.get(r.sezioneId) ?? null : null,
      },
    });
    if (r.optionali.length > 0) {
      await prisma.rigaOptional.createMany({
        data: r.optionali.map((o) => ({
          rigaId: nr.id,
          optionalId: o.optionalId,
          quantita: o.quantita,
          prezzoUnitario: o.prezzoUnitario,
          nota: o.nota,
        })),
      });
    }
  }
  await ricalcolaTotali(nuovo.id);
  revalidatePath("/preventivi");
  revalidatePath("/");
  revalidatePath(`/clienti/${orig.clienteId}`);
  revalidatePath(`/commerciali/${commercialeId}`);
  redirect(`/preventivi/${nuovo.id}`);
}


export async function aggiornaCondizioniOfferta(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const oggetto = str(formData, "oggetto");
  const condizioniPagamento = str(formData, "condizioniPagamento");
  const condizioniConsegna = str(formData, "condizioniConsegna");
  // l'immagine ora ha il suo riquadro: si tocca solo se arriva nel modulo
  const immagine = formData.has("immagineCopertinaUrl") ? { immagineCopertinaUrl: str(formData, "immagineCopertinaUrl") } : {};

  await prisma.preventivo.update({
    where: { id },
    data: { oggetto, condizioniPagamento, condizioniConsegna, ...immagine },
  });
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

/** Immagine o render dell'offerta (richiesta di Rocco: subito dopo intestazione, commerciale e stato; si salva da sola). */
export async function aggiornaImmagineOfferta(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  await prisma.preventivo.update({ where: { id }, data: { immagineCopertinaUrl: str(formData, "immagineCopertinaUrl") } });
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

// Spunta «allega la scheda tecnica» di un prodotto dell'offerta (richiesta di Ugo): la scheda del suo listino si stampa in fondo
// all'offerta e parte con l'email. Non cambia prezzi né condizioni.
export async function aggiornaSchedaRiga(formData: FormData) {
  const utente = await getCurrentUser();
  const id = str(formData, "id");
  if (!utente || !id) return;
  const riga = await prisma.rigaPreventivo.update({ where: { id }, data: { allegaScheda: formData.get("allega") === "1" }, select: { preventivoId: true } });
  revalidatePath(`/preventivi/${riga.preventivoId}`);
  revalidatePath(`/preventivi/${riga.preventivoId}/stampa`);
  revalidatePath(`/preventivi/${riga.preventivoId}/invia`);
}

// IVA di un singolo prodotto dell'offerta (Debora/Ugo 24/11/2026): vuota = quella dell'offerta. Ricalcola i totali; con l'offerta
// confermata non si cambia (come righe e prezzi). Arriva in fattura con l'aliquota scelta qui.
export async function aggiornaIvaRiga(formData: FormData) {
  const utente = await getCurrentUser();
  const id = str(formData, "id");
  if (!utente || !id) return;
  const riga = await prisma.rigaPreventivo.findUnique({ where: { id }, select: { preventivoId: true, preventivo: { select: { confermatoIl: true } } } });
  if (!riga || riga.preventivo.confermatoIl) return;
  const v = str(formData, "aliquota");
  const n = v === null || v === "" ? null : parseFloat(v.replace(",", "."));
  await prisma.rigaPreventivo.update({ where: { id }, data: { aliquotaIva: n !== null && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null } });
  await ricalcolaTotali(riga.preventivoId);
  revalidatePath(`/preventivi/${riga.preventivoId}`);
  revalidatePath(`/preventivi/${riga.preventivoId}/stampa`);
  revalidatePath(`/preventivi/${riga.preventivoId}/invia`);
}

// Azione dedicata per lo sconto, separata da "Condizioni offerta": vive accanto al
// riquadro del totale nella pagina preventivo, con salvataggio immediato e ricalcolo
// del netto/IVA, cosi' non serve aprire la scheda condizioni per modificarlo.
export async function aggiornaSconto(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const scontoStr = str(formData, "scontoPercentuale");
  const scontoPercentuale = scontoStr
    ? Math.max(0, Math.min(100, parseFloat(scontoStr.replace(",", "."))))
    : 0;

  await prisma.preventivo.update({
    where: { id },
    // fino a 5 decimali, per far quadrare il totale con una cifra concordata
    data: { scontoPercentuale: Number.isFinite(scontoPercentuale) ? Math.round(scontoPercentuale * 1e5) / 1e5 : 0 },
  });
  await ricalcolaTotali(id);
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

// Aliquota IVA dell'offerta: di norma preimpostata dal paese del cliente alla
// creazione (aliquotaIvaPerPaese), ma il commerciale può doverla correggere a
// mano (es. aliquota agevolata 14,8% del regime del margine su alcuni
// arredi/serramenti, o un'aliquota estera). Tendina coi valori più comuni +
// slot libero per qualunque altro valore.
export async function aggiornaIva(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const preset = str(formData, "aliquotaPreset");
  const customStr = str(formData, "aliquotaCustom");

  let aliquotaIva: number;
  if (preset === "ALTRO") {
    const custom = customStr ? parseFloat(customStr.replace(",", ".")) : NaN;
    aliquotaIva = Number.isFinite(custom) ? Math.max(0, Math.min(100, custom)) : 22;
  } else {
    const val = preset ? parseFloat(preset.replace(",", ".")) : NaN;
    aliquotaIva = Number.isFinite(val) ? val : 22;
  }

  await prisma.preventivo.update({
    where: { id },
    data: { aliquotaIva },
  });
  await ricalcolaTotali(id);
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

// Prezzo manuale: bypassa il calcolo automatico (righe - sconto%) e permette di scrivere
// direttamente il totale finale concordato (IVA inclusa) — utile quando si vuole imporre
// una cifra tonda concordata a voce senza che il cliente veda in stampa la percentuale di
// sconto applicata. Quando attivo, la stampa mostra solo un imponibile+IVA "puliti"
// ricavati a ritroso da questa cifra, indistinguibili da un preventivo calcolato normalmente.
export async function aggiornaPrezzoManuale(formData: FormData) {
  if (await offertaBloccata(formData, true)) return;
  const id = str(formData, "id");
  if (!id) return;
  const totaleStr = str(formData, "prezzoManualeTotale");
  const totale = totaleStr ? parseFloat(totaleStr.replace(",", ".")) : NaN;
  // senza spunta nel modulo (pagina nuova, richiesta di Rocco): il prezzo scritto accende il prezzo manuale, vuoto lo spegne
  const attivo = formData.has("prezzoManualeAttivo") ? formData.get("prezzoManualeAttivo") === "on" : Number.isFinite(totale) && totale > 0;
  const preset = str(formData, "aliquotaPreset");
  const customStr = str(formData, "aliquotaCustom");

  // l'IVA si cambia qui solo se il modulo la porta (altrimenti resta quella dell'offerta)
  let aliquotaIva: number | undefined;
  if (preset === "ALTRO") {
    const custom = customStr ? parseFloat(customStr.replace(",", ".")) : NaN;
    aliquotaIva = Number.isFinite(custom) ? Math.max(0, Math.min(100, custom)) : 22;
  } else if (preset) {
    const val = parseFloat(preset.replace(",", "."));
    aliquotaIva = Number.isFinite(val) ? val : 22;
  }

  await prisma.preventivo.update({
    where: { id },
    data: {
      prezzoManualeAttivo: attivo,
      prezzoManualeTotale: attivo && Number.isFinite(totale) ? totale : null,
      ...(aliquotaIva !== undefined ? { aliquotaIva } : {}),
    },
  });
  await ricalcolaTotali(id);
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/preventivi/${id}/stampa`);
}

// Riga "di solo testo" senza prodotto collegato: utile per aggiungere note, informazioni
// aggiuntive o la motivazione di uno sconto direttamente come voce del preventivo (visibile
// anche in stampa). L'importo è facoltativo e può essere negativo per rappresentare uno
// sconto extra concordato manualmente.
export async function aggiungiRigaTestoLibero(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const preventivoId = str(formData, "preventivoId");
  const testoLibero = str(formData, "testoLibero");
  if (!preventivoId || !testoLibero) return;
  const prezzoStr = str(formData, "prezzoUnitario");
  const prezzoParsed = prezzoStr ? parseFloat(prezzoStr.replace(",", ".")) : 0;
  const prezzoUnitario = Number.isFinite(prezzoParsed) ? prezzoParsed : 0;
  // Sezione opzionale: se il pulsante "+ riga testuale" è quello dentro una
  // sezione/stanza, la riga nasce già assegnata a quella sezione, in coda.
  const sezioneId = str(formData, "sezioneId") || null;
  const ordine = await prossimoOrdine(preventivoId, sezioneId);

  await prisma.rigaPreventivo.create({
    data: { preventivoId, testoLibero, quantita: 1, prezzoUnitario, sezioneId, ordine },
  });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

/**
 * Articolo dell'anagrafica (es. ricambio di vetrata o pergola) come riga dell'offerta: descrizione «codice — nome», quantità e prezzo di vendita dell'articolo.
 * Richiesta di Ugo 18/11/2026: gli articoli collegati a Indoor/Outdoor e a un gruppo si aggiungono dalla finestra «Aggiungi prodotto».
 */
export async function aggiungiArticoloPreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const u = await getCurrentUser();
  if (!u) return;
  const preventivoId = str(formData, "preventivoId");
  const articoloId = str(formData, "articoloId");
  if (!preventivoId || !articoloId) return;
  const vis = visibilitaArticoliWhere(u);
  const a = await prisma.articolo.findFirst({ where: { id: articoloId, attivo: true, ...(vis ? { AND: [vis] } : {}) }, select: { codice: true, descrizione: true, descrizioneEstesa: true, um: true, prezzoVendita: true } });
  if (!a) return;
  const { rigaArticolo } = await import("@/lib/listini/ricambi-vetrate");
  const riga = rigaArticolo(a, str(formData, "quantita")); // al metro: metri × €/mt nel prezzo, i metri nel testo
  const sezioneId = str(formData, "sezioneId") || null;
  const ordine = await prossimoOrdine(preventivoId, sezioneId);
  await prisma.rigaPreventivo.create({ data: { preventivoId, ...riga, sezioneId, ordine } });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

/**
 * Angolare in alluminio su misura (Il Mastro) come riga dell'offerta (richiesta di Ugo 20/11/2026): il commerciale sceglie forma, lati, spessore,
 * bello, colore e lunghezza; prezzo di vendita = costo a peso × 2, ricalcolato qui dal codice (non si fida del prezzo arrivato dal browser).
 */
export async function aggiungiAngolarePreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const u = await getCurrentUser();
  if (!u) return;
  const preventivoId = str(formData, "preventivoId");
  const { leggiCodiceAngolare, descrizioneAngolare, venditaBarra } = await import("@/lib/ordini/angolari");
  const x = leggiCodiceAngolare(str(formData, "codiceAngolare"), Math.max(1, Math.round(Number(str(formData, "quantita") ?? "1") || 1)));
  if (!preventivoId || !x) return;
  const sezioneId = str(formData, "sezioneId") || null;
  const ordine = await prossimoOrdine(preventivoId, sezioneId);
  const nota = str(formData, "notaAngolare");
  await prisma.rigaPreventivo.create({ data: { preventivoId, testoLibero: `${descrizioneAngolare(x)}${nota ? ` — ${nota}` : ""}`, quantita: x.pezzi, prezzoUnitario: venditaBarra(x), sezioneId, ordine } });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

/** Legno piallato su misura come riga dell'offerta (Ugo 20/11/2026): spessore × larghezza × lunghezza libere, vendita = sviluppo × 900 €/m³ × 2, ricalcolata dal codice. */
export async function aggiungiLegnoPreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const u = await getCurrentUser();
  if (!u) return;
  const preventivoId = str(formData, "preventivoId");
  const { leggiLegnoLibero, descrizioneLegno, venditaLegno } = await import("@/lib/ordini/legno");
  const l = leggiLegnoLibero(str(formData, "codiceLegno"));
  const quantita = Math.max(1, Math.round(Number(str(formData, "quantita") ?? "1") || 1));
  if (!preventivoId || !l || l.sezione.spessore > 1000 || l.sezione.larghezza > 1000 || l.lunghezza > 20000) return;
  const sezioneId = str(formData, "sezioneId") || null;
  const ordine = await prossimoOrdine(preventivoId, sezioneId);
  const nota = str(formData, "notaLegno");
  await prisma.rigaPreventivo.create({ data: { preventivoId, testoLibero: `${descrizioneLegno(l.sezione, l.lunghezza)}${nota ? ` — ${nota}` : ""}`, quantita, prezzoUnitario: venditaLegno(l.sezione, l.lunghezza), sezioneId, ordine } });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

// ===== Sezioni preventivo (raggruppamento righe per stanza/gruppo) =====
//
// Le righe di un preventivo con molti articoli misti (finestre, tapparelle,
// zanzariere...) possono essere organizzate in "sezioni" create a mano dal
// commerciale (es. "Cucina", "Camera 1"). Le righe senza sezioneId restano
// in un elenco "senza sezione" separato, in cima alla pagina.
//
// L'ordinamento (riga.ordine / sezione.ordine) non è mai garantito denso o
// univoco finché nessuno lo tocca (le righe create restano tutte a 0, o in
// coda con prossimoOrdine): per questo ogni operazione di spostamento fa
// prima un "resequence" (riassegna 0..n-1 in base all'ordine di visualizzazione
// attuale, con l'id come spareggio = ordine di creazione) e solo dopo scambia
// i due valori — così funziona correttamente anche sui preventivi già esistenti,
// senza bisogno di una migrazione dati separata.

async function prossimoOrdine(preventivoId: string, sezioneId: string | null): Promise<number> {
  const agg = await prisma.rigaPreventivo.aggregate({
    where: { preventivoId, sezioneId },
    _max: { ordine: true },
  });
  return (agg._max.ordine ?? -1) + 1;
}

/** Sezione (stanza) in cui mettere una riga nuova scelta nel modulo (`sezioneId`), in coda: solo se è di questa offerta. */
async function posizioneNuovaRiga(formData: FormData, preventivoId: string): Promise<{ sezioneId?: string; ordine?: number }> {
  const sezioneId = str(formData, "sezioneId");
  if (!sezioneId) return {};
  const sez = await prisma.sezionePreventivo.findFirst({ where: { id: sezioneId, preventivoId }, select: { id: true } });
  if (!sez) return {};
  return { sezioneId: sez.id, ordine: await prossimoOrdine(preventivoId, sez.id) };
}

async function resequenceRighe(preventivoId: string, sezioneId: string | null): Promise<{ id: string; ordine: number }[]> {
  const righe = await prisma.rigaPreventivo.findMany({
    where: { preventivoId, sezioneId },
    orderBy: [{ ordine: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const aggiornate = righe.map((r, i) => ({ id: r.id, ordine: i }));
  await Promise.all(aggiornate.map((r) => prisma.rigaPreventivo.update({ where: { id: r.id }, data: { ordine: r.ordine } })));
  return aggiornate;
}

async function spostaRiga(formData: FormData, direzione: 1 | -1) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;

  const riga = await prisma.rigaPreventivo.findUnique({ where: { id }, select: { sezioneId: true } });
  if (!riga) return;

  const ordinate = await resequenceRighe(preventivoId, riga.sezioneId);
  const idx = ordinate.findIndex((r) => r.id === id);
  const altroIdx = idx + direzione;
  if (idx === -1 || altroIdx < 0 || altroIdx >= ordinate.length) return;

  await prisma.$transaction([
    prisma.rigaPreventivo.update({ where: { id: ordinate[idx].id }, data: { ordine: ordinate[altroIdx].ordine } }),
    prisma.rigaPreventivo.update({ where: { id: ordinate[altroIdx].id }, data: { ordine: ordinate[idx].ordine } }),
  ]);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function spostaRigaSu(formData: FormData) {
  await spostaRiga(formData, -1);
}

export async function spostaRigaGiu(formData: FormData) {
  await spostaRiga(formData, 1);
}

// Sposta una riga in un'altra sezione (o fuori da qualunque sezione se si
// sceglie l'opzione vuota): finisce in coda alla sezione di destinazione,
// poi eventualmente riordinabile con le frecce su/giu.
export async function spostaRigaSezione(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;
  const sezioneIdRaw = str(formData, "sezioneId");
  const sezioneId = sezioneIdRaw ? sezioneIdRaw : null;

  const ordine = await prossimoOrdine(preventivoId, sezioneId);
  await prisma.rigaPreventivo.update({ where: { id }, data: { sezioneId, ordine } });
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function creaSezione(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const preventivoId = str(formData, "preventivoId");
  const nome = str(formData, "nome");
  if (!preventivoId || !nome || !nome.trim()) return;

  const agg = await prisma.sezionePreventivo.aggregate({
    where: { preventivoId },
    _max: { ordine: true },
  });
  const ordine = (agg._max.ordine ?? -1) + 1;

  await prisma.sezionePreventivo.create({
    data: { preventivoId, nome: nome.trim(), ordine },
  });
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function rinominaSezione(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  const nome = str(formData, "nome");
  if (!id || !preventivoId || !nome || !nome.trim()) return;

  await prisma.sezionePreventivo.update({ where: { id }, data: { nome: nome.trim() } });
  revalidatePath(`/preventivi/${preventivoId}`);
}

// Elimina una sezione vuota. Se contiene ancora righe non fa nulla (l'interfaccia
// non mostra comunque il pulsante in quel caso): evita di cancellare per sbaglio
// righe/articoli insieme alla sezione.
export async function eliminaSezione(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;

  const righeCollegate = await prisma.rigaPreventivo.count({ where: { sezioneId: id } });
  if (righeCollegate > 0) return;

  await prisma.sezionePreventivo.delete({ where: { id } });
  revalidatePath(`/preventivi/${preventivoId}`);
}

async function resequenceSezioni(preventivoId: string): Promise<{ id: string; ordine: number }[]> {
  const sezioni = await prisma.sezionePreventivo.findMany({
    where: { preventivoId },
    orderBy: [{ ordine: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const aggiornate = sezioni.map((s, i) => ({ id: s.id, ordine: i }));
  await Promise.all(aggiornate.map((s) => prisma.sezionePreventivo.update({ where: { id: s.id }, data: { ordine: s.ordine } })));
  return aggiornate;
}

async function spostaSezione(formData: FormData, direzione: 1 | -1) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;

  const ordinate = await resequenceSezioni(preventivoId);
  const idx = ordinate.findIndex((s) => s.id === id);
  const altroIdx = idx + direzione;
  if (idx === -1 || altroIdx < 0 || altroIdx >= ordinate.length) return;

  await prisma.$transaction([
    prisma.sezionePreventivo.update({ where: { id: ordinate[idx].id }, data: { ordine: ordinate[altroIdx].ordine } }),
    prisma.sezionePreventivo.update({ where: { id: ordinate[altroIdx].id }, data: { ordine: ordinate[idx].ordine } }),
  ]);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function spostaSezioneSu(formData: FormData) {
  await spostaSezione(formData, -1);
}

export async function spostaSezioneGiu(formData: FormData) {
  await spostaSezione(formData, 1);
}

export async function aggiungiRigaPreventivo(formData: FormData): Promise<{ rigaId: string } | void> {
  if (await offertaBloccata(formData)) return;
  const preventivoId = str(formData, "preventivoId");
  const prodottoId = str(formData, "prodottoId");
  const quantitaStr = str(formData, "quantita");
  const prezzoStr = str(formData, "prezzoUnitario");
  if (!preventivoId || !prodottoId) return;

  const prodotto = await prisma.prodotto.findUnique({ where: { id: prodottoId } });
  if (!prodotto) return;

  const quantita = quantitaStr ? Math.max(1, parseInt(quantitaStr, 10)) : 1;
  const prezzoUnitario = prezzoStr ? parseFloat(prezzoStr) : prodotto.prezzoBase;

  // Porte interne Isomax: 70 e 80 cm di luce netta sono standard; 60 e 90 cm aggiungono da sole la maggiorazione del listino
  const luce = Number(str(formData, "luceNetta") ?? "");
  const isomax = prodotto.tipologia.startsWith("ISOMAX_") && [60, 70, 80, 90].includes(luce);
  // Porte raso muro: larghezza e altezza scelte fra quelle di listino, scritte sulla riga
  const mRaso = misureRasomuro(prodotto.tipologia);
  const rmL = Number(str(formData, "rmL") ?? ""), rmH = Number(str(formData, "rmH") ?? "");
  const misuraRaso = mRaso && mRaso.larghezze.includes(rmL) && mRaso.altezze.includes(rmH) ? { misuraLarghezza: rmL, misuraAltezza: rmH } : {};
  // Lattoneria al metro: prezzo al metro × lunghezza del pezzo (cm), scritta sulla riga (senza altezza: la riga resta a prezzo fisso)
  const lattCm = Number((str(formData, "lattCm") ?? "").replace(",", "."));
  const latt = lattAlMetro(prodotto.tipologia) && Number.isFinite(lattCm) && lattCm > 0 && lattCm <= 2000;
  const riga = await prisma.rigaPreventivo.create({
    data: {
      ...(await posizioneNuovaRiga(formData, preventivoId)),
      preventivoId, prodottoId, quantita,
      prezzoUnitario: latt && !prezzoStr ? prezzoPerLunghezza(prodotto.prezzoBase, lattCm) : prezzoUnitario,
      ...(isomax ? { misuraLarghezza: luce, misuraAltezza: 210 } : latt ? { misuraLarghezza: lattCm } : misuraRaso),
    },
  });
  if (isomax && (luce === 60 || luce === 90)) {
    const opt = await prisma.optional.findFirst({
      where: { categoria: "Maggiorazione taglio/luce netta", nome: { startsWith: luce === 60 ? "Riduzione a 60" : "Allargamento a 90" } },
    });
    if (opt) {
      const prezzo = opt.tipoPrezzo === "PERCENTUALE" ? Math.round(quantita * prezzoUnitario * (opt.valore / 100) * 100) / 100 : opt.valore;
      await prisma.rigaOptional.create({ data: { rigaId: riga.id, optionalId: opt.id, quantita: 1, prezzoUnitario: prezzo, nota: `Luce netta ${luce} cm` } });
    }
  }
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
  // la finestra «negozio» apre subito gli optional della riga appena aggiunta
  return { rigaId: riga.id };
}

export async function aggiungiRigaPreventivoPerMisura(formData: FormData): Promise<{ rigaId: string } | void> {
  if (await offertaBloccata(formData)) return;
  const preventivoId = str(formData, "preventivoId");
  const brandId = str(formData, "brandId");
  const tipologia = str(formData, "tipologia");
  const larghezzaStr = str(formData, "larghezza");
  const altezzaStr = str(formData, "altezza");
  const quantitaStr = str(formData, "quantita");
  if (!preventivoId || !brandId || !tipologia || !larghezzaStr || !altezzaStr) return;

  const larghezza = parseFloat(larghezzaStr.replace(",", "."));
  const altezza = parseFloat(altezzaStr.replace(",", "."));
  // Profili sfusi a metraggio (COMPSFUSI Profilo L/M/S, Piantone): listino
  // monodimensionale, altezza/sporgenza sempre 0 a DB — vedi stessa nota in
  // SelettoreProdotto.tsx (controllaMisure).
  const altezzaNonUsata = tipologia.startsWith("COMPSFUSI_");
  if (!Number.isFinite(larghezza) || !Number.isFinite(altezza) || larghezza <= 0 || (!altezzaNonUsata && altezza <= 0)) {
    redirect(`/preventivi/${preventivoId}?errore=${encodeURIComponent("Misure non valide")}`);
  }

  const quantita = quantitaStr ? Math.max(1, parseInt(quantitaStr, 10)) : 1;

  const modello = await prisma.modelloProdotto.findUnique({
    where: { brandId_tipologia: { brandId, tipologia } },
  });

  if (modello && modello.modalitaCalcolo !== "GRIGLIA") {
    // Listini "a formula" (es. vetrate BRILLANTE/SCINTILLA): niente griglia larghezza×altezza,
    // il prezzo si ricava applicando la tariffa a listino alla misura reale.
    const esito = await calcolaPrezzoAFormula({
      brandId,
      tipologia,
      modalitaCalcolo: modello.modalitaCalcolo,
      parametriCalcolo: modello.parametriCalcolo,
      larghezzaCm: larghezza,
      altezzaCm: altezza,
    });
    if (!esito) {
      redirect(
        `/preventivi/${preventivoId}?errore=${encodeURIComponent(
          `Tariffa non disponibile per ${tipologia} a ${larghezza}×${altezza} — verificare il listino`
        )}`
      );
    }
    const rigaFormula = await prisma.rigaPreventivo.create({
      data: {
        ...(await posizioneNuovaRiga(formData, preventivoId)),
        preventivoId,
        prodottoId: esito!.prodottoRiferimentoId,
        quantita,
        prezzoUnitario: esito!.prezzoUnitario,
        misuraLarghezza: larghezza,
        misuraAltezza: altezza,
      },
    });
    await ricalcolaTotali(preventivoId);
    revalidatePath(`/preventivi/${preventivoId}`);
    return { rigaId: rigaFormula.id };
  }

  const prodotto = await trovaFasciaPrezzo({ brandId, tipologia, larghezza, altezza });
  if (!prodotto) {
    redirect(
      `/preventivi/${preventivoId}?errore=${encodeURIComponent(
        `Nessuna fascia di prezzo per ${tipologia} a ${larghezza}×${altezza} — misura fuori listino`
      )}`
    );
  }

  const nuovaRiga = await prisma.rigaPreventivo.create({
    data: {
      ...(await posizioneNuovaRiga(formData, preventivoId)),
      preventivoId,
      prodottoId: prodotto!.id,
      quantita,
      prezzoUnitario: prodotto!.prezzoBase,
      misuraLarghezza: larghezza,
      misuraAltezza: altezza,
    },
  });

  // Blindati anta singola (CL3/CL4): il prezzo del portoncino è fisso per tutte le
  // misure standard (80/85/90 x 210/220cm) — se la misura richiesta esce da questo
  // standard va applicata la maggiorazione "Fuori Misura" corrispondente, che prima
  // andava aggiunta a mano (facile da dimenticare, come segnalato dall'utente: "un
  // 100 di larghezza non costa come uno standard"). Qui viene calcolata e agganciata
  // automaticamente come riga Optional distinta, visibile/rimovibile come le altre.
  // Le varianti a due ante (DUEANTE_STD/SIMMETRICA) restano manuali: la maggiorazione
  // lì va valutata "per ogni anta" e la larghezza dell'antino non è nemmeno tracciata
  // separatamente nel modello dati attuale, quindi un calcolo automatico rischierebbe
  // di essere sbagliato — resta da selezionare a mano dalla tendina "Optional Blindato".
  if (tipologia === "BLINDATI_CL3" || tipologia === "BLINDATI_CL4") {
    const L = Math.round(larghezza);
    const H = Math.round(altezza);
    const larghezzaStd = L === 80 || L === 85 || L === 90;
    const altezzaStd = H === 210 || H === 220;
    let nomeMaggiorazione: string | null = null;
    if (!larghezzaStd && !altezzaStd) {
      const fasciaL = L <= 100 ? "50-100" : "101-110";
      const fasciaH = H <= 230 ? "180-230" : "231-250";
      nomeMaggiorazione =
        fasciaL === "50-100" && fasciaH === "180-230"
          ? "Fuori misura L e H (L 50-100cm, H 180-230cm)"
          : fasciaL === "50-100" && fasciaH === "231-250"
          ? "Fuori misura L e H (L 50-100cm, H 231-250cm)"
          : "Fuori misura L e H (L 101-110cm, H 180-250cm)";
    } else if (!larghezzaStd) {
      nomeMaggiorazione = L <= 100 ? "Fuori misura in Larghezza da 50 a 100 cm" : "Fuori misura in Larghezza da 101 a 110 cm";
    } else if (!altezzaStd) {
      nomeMaggiorazione = H <= 230 ? "Fuori misura in Altezza da 180 a 230 cm" : "Fuori misura in Altezza da 231 a 250 cm";
    }
    if (nomeMaggiorazione) {
      const optionalMaggiorazione = await prisma.optional.findFirst({
        where: { brandId, categoria: "Fuori Misura", nome: nomeMaggiorazione, listino: "BLINDATI_SINGOLA" },
      });
      if (optionalMaggiorazione) {
        await prisma.rigaOptional.create({
          data: {
            rigaId: nuovaRiga.id,
            optionalId: optionalMaggiorazione.id,
            quantita: 1,
            prezzoUnitario: optionalMaggiorazione.valore,
            nota: "applicata automaticamente — misura richiesta fuori standard",
          },
        });
      }
    }
  }

  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
  return { rigaId: nuovaRiga.id };
}

export async function aggiornaDescrizionePersonalizzata(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;
  const testo = str(formData, "descrizionePersonalizzata");
  await prisma.rigaPreventivo.update({
    where: { id },
    data: { descrizionePersonalizzata: testo },
  });
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function rimuoviRigaPreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;
  await prisma.rigaOptional.deleteMany({ where: { rigaId: id } });
  await prisma.documento.deleteMany({ where: { entita: "RIGA_PREVENTIVO", entitaId: id } });
  await prisma.rigaPreventivo.delete({ where: { id } });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

// Modifica una riga preventivo già aggiunta (l'utente aveva solo "cancella e rifai" —
// vedi richiesta: poter correggere una misura sbagliata senza eliminare la riga).
// Se la riga ha una misura reale (aggiunta "a misura", griglia o formula), cambiando
// larghezza/altezza il prezzo unitario viene ricalcolato da zero con la stessa identica
// logica usata in fase di aggiunta (trovaFasciaPrezzo / calcolaPrezzoAFormula), cosi'
// non resta mai un prezzo non coerente con la nuova misura. Se invece la riga non ha
// misura (prodotto a prezzo fisso da listino, es. Blindati/Cancelli/Solaris) si puo'
// aggiornare solo la quantita' e, volendo, il prezzo unitario scritto a mano.
// Nota Blindati: l'eventuale maggiorazione "Fuori Misura" agganciata come optional alla
// creazione della riga NON viene ricalcolata automaticamente qui — se la nuova misura
// cambia fascia (standard/fuori misura) va controllata/aggiornata a mano tra gli optional
// della riga, come già succede oggi per le altre modifiche manuali agli optional.
// Duplica una riga preventivo (prodotto + optionali agganciati) per velocizzare
// l'inserimento di articoli identici — vedi richiesta: "un pulsante duplica così
// è anche più veloce l'inserimento di articoli uguali". La copia viene creata
// subito dopo l'originale nello stesso ordinamento/sezione.
export async function duplicaRigaPreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;

  const riga = await prisma.rigaPreventivo.findUnique({
    where: { id },
    include: { optionali: true },
  });
  if (!riga) return;

  const nuovaRiga = await prisma.rigaPreventivo.create({
    data: {
      preventivoId: riga.preventivoId,
      prodottoId: riga.prodottoId,
      testoLibero: riga.testoLibero,
      quantita: riga.quantita,
      prezzoUnitario: riga.prezzoUnitario,
      optionalDescrizione: riga.optionalDescrizione,
      optionalPrezzo: riga.optionalPrezzo,
      mostraDescrizione: riga.mostraDescrizione,
      allegaScheda: riga.allegaScheda,
      misuraLarghezza: riga.misuraLarghezza,
      misuraAltezza: riga.misuraAltezza,
      descrizionePersonalizzata: riga.descrizionePersonalizzata,
      ordine: riga.ordine,
      sezioneId: riga.sezioneId,
    },
  });

  if (riga.optionali.length > 0) {
    await prisma.rigaOptional.createMany({
      data: riga.optionali.map((o) => ({
        rigaId: nuovaRiga.id,
        optionalId: o.optionalId,
        quantita: o.quantita,
        prezzoUnitario: o.prezzoUnitario,
        nota: o.nota,
      })),
    });
  }

  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function modificaRigaPreventivo(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;

  const riga = await prisma.rigaPreventivo.findUnique({
    where: { id },
    include: { prodotto: true },
  });
  if (!riga) return;
  // riga di testo (richiesta di Rocco: modifica anche delle righe «testo»): testo, quantità e prezzo unitario
  // (Ugo 25/11/2026: anche la quantità, come le righe prodotto, per articoli e accessori)
  if (!riga.prodotto) {
    const testo = str(formData, "testoLibero");
    const importoStr = str(formData, "prezzoUnitario");
    // «1.108,50» o «44,34» (virgola = decimali) oppure «44.34»
    const importo = importoStr ? parseFloat(importoStr.includes(",") ? importoStr.replace(/\./g, "").replace(",", ".") : importoStr) : 0;
    const qStr = str(formData, "quantita");
    const q = qStr ? parseInt(qStr, 10) : riga.quantita;
    await prisma.rigaPreventivo.update({
      where: { id },
      data: {
        ...(testo ? { testoLibero: testo } : {}),
        quantita: Number.isFinite(q) && q >= 1 ? q : riga.quantita,
        prezzoUnitario: Number.isFinite(importo) ? Math.round(importo * 100) / 100 : riga.prezzoUnitario,
      },
    });
    await ricalcolaTotali(preventivoId);
    revalidatePath(`/preventivi/${preventivoId}`);
    return;
  }

  const quantitaStr = str(formData, "quantita");
  const quantita = quantitaStr ? Math.max(1, parseInt(quantitaStr, 10)) : riga.quantita;

  const larghezzaStr = str(formData, "larghezza");
  const altezzaStr = str(formData, "altezza");

  if (riga.misuraLarghezza != null && riga.misuraAltezza != null && larghezzaStr && altezzaStr) {
    const larghezza = parseFloat(larghezzaStr.replace(",", "."));
    const altezza = parseFloat(altezzaStr.replace(",", "."));
    const brandId = riga.prodotto.brandId;
    const tipologia = riga.prodotto.tipologia;
    // Profili sfusi a metraggio: vedi nota in aggiungiRigaPreventivoPerMisura.
    const altezzaNonUsata = tipologia.startsWith("COMPSFUSI_");
    if (!Number.isFinite(larghezza) || !Number.isFinite(altezza) || larghezza <= 0 || (!altezzaNonUsata && altezza <= 0)) {
      redirect(`/preventivi/${preventivoId}?errore=${encodeURIComponent("Misure non valide")}`);
    }
    const modello = await prisma.modelloProdotto.findUnique({
      where: { brandId_tipologia: { brandId, tipologia } },
    });

    if (modello && modello.modalitaCalcolo !== "GRIGLIA") {
      const esito = await calcolaPrezzoAFormula({
        brandId,
        tipologia,
        modalitaCalcolo: modello.modalitaCalcolo,
        parametriCalcolo: modello.parametriCalcolo,
        larghezzaCm: larghezza,
        altezzaCm: altezza,
      });
      if (!esito) {
        redirect(
          `/preventivi/${preventivoId}?errore=${encodeURIComponent(
            `Tariffa non disponibile per ${tipologia} a ${larghezza}×${altezza} — verificare il listino`
          )}`
        );
      }
      await prisma.rigaPreventivo.update({
        where: { id },
        data: {
          prodottoId: esito!.prodottoRiferimentoId,
          quantita,
          prezzoUnitario: esito!.prezzoUnitario,
          misuraLarghezza: larghezza,
          misuraAltezza: altezza,
        },
      });
    } else {
      const prodotto = await trovaFasciaPrezzo({ brandId, tipologia, larghezza, altezza });
      if (!prodotto) {
        redirect(
          `/preventivi/${preventivoId}?errore=${encodeURIComponent(
            `Nessuna fascia di prezzo per ${tipologia} a ${larghezza}×${altezza} — misura fuori listino`
          )}`
        );
      }
      await prisma.rigaPreventivo.update({
        where: { id },
        data: {
          prodottoId: prodotto!.id,
          quantita,
          prezzoUnitario: prodotto!.prezzoBase,
          misuraLarghezza: larghezza,
          misuraAltezza: altezza,
        },
      });
    }
    await ricalcolaVetriAlzante(id);
  } else {
    const prezzoManualeStr = str(formData, "prezzoUnitarioManuale");
    const prezzoManuale = prezzoManualeStr ? parseFloat(prezzoManualeStr.replace(",", ".")) : NaN;
    await prisma.rigaPreventivo.update({
      where: { id },
      data: {
        quantita,
        prezzoUnitario: Number.isFinite(prezzoManuale) ? prezzoManuale : riga.prezzoUnitario,
      },
    });
    await ricalcolaVetriAlzante(id);
  }

  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function aggiungiOptionalARiga(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const rigaId = str(formData, "rigaId");
  const optionalId = str(formData, "optionalId");
  const preventivoId = str(formData, "preventivoId");
  const quantitaStr = str(formData, "quantita");
  // Slot di scrittura libera (es. codice tessuto Tempotest esatto dal campionario
  // fisico, quando l'automazione non è certa al 100%) — vedi task #210.
  const nota = str(formData, "nota");
  // Prezzo inserito a mano per le posizioni "a scrittura libera" (es. pannello
  // Blindati esterno/interno non a catalogo) — se presente e numerico sovrascrive
  // il prezzo calcolato dall'Optional-ancora selezionato. Vedi task #235.
  const prezzoManualeStr = str(formData, "prezzoManuale");
  if (!rigaId || !optionalId || !preventivoId) return;

  const [riga, optional] = await Promise.all([
    prisma.rigaPreventivo.findUnique({ where: { id: rigaId }, include: { prodotto: true } }),
    prisma.optional.findUnique({ where: { id: optionalId } }),
  ]);
  if (!riga || !optional) return;

  const quantita = quantitaStr ? Math.max(1, parseInt(quantitaStr, 10)) : 1;
  const prezzoManuale = prezzoManualeStr !== null ? parseFloat(prezzoManualeStr) : NaN;
  // Vetri degli alzanti: €/m² × m² di vetro di quella misura × pezzi della riga
  const vetro = optional.unita === UNITA_VETRO_ALZANTE && riga.prodotto ? vetroAlzanteRiga(optional.valore, riga) : null;
  const prezzoUnitario =
    !Number.isNaN(prezzoManuale)
      ? prezzoManuale
      : vetro
      ? vetro.prezzo
      : optional.tipoPrezzo === "PERCENTUALE"
      ? Math.round(riga.quantita * riga.prezzoUnitario * (optional.valore / 100) * 100) / 100
      : optional.valore;

  await prisma.rigaOptional.create({
    data: { rigaId, optionalId, quantita, prezzoUnitario, nota: nota || (vetro && Number.isNaN(prezzoManuale) ? vetro.nota : null) },
  });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function rimuoviOptionalDaRiga(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  if (!id || !preventivoId) return;
  await prisma.rigaOptional.delete({ where: { id } });
  await ricalcolaTotali(preventivoId);
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function aggiornaStatoPreventivo(formData: FormData) {
  const id = str(formData, "id");
  const stato = str(formData, "stato");
  if (!id || !stato) return;
  const p = await prisma.preventivo.update({ where: { id }, data: { stato } });
  revalidatePath("/preventivi");
  revalidatePath(`/preventivi/${id}`);
  revalidatePath(`/clienti/${p.clienteId}`);
  revalidatePath("/");
}

export async function aggiornaConfigurazione(formData: FormData) {
  const id = str(formData, "id");
  const valore = str(formData, "valore");
  if (!id || valore === null) return;
  await prisma.configurazione.update({ where: { id }, data: { valore } });
  revalidatePath("/impostazioni");
}

export async function creaUtente(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || !puo(admin, "utenti.crea")) redirect("/impostazioni");
  const nome = str(formData, "nome");
  const email = str(formData, "email");
  const ruolo = str(formData, "ruolo");
  if (!nome || !email || !ruolo) return;
  // il marketing crea solo colleghi operativi: amministrazione e amministratori li crea l'amministratore
  if (!isAmministratore(admin) && !RUOLI_CREABILI_MARKETING.includes(ruolo)) redirect("/impostazioni?errore=" + encodeURIComponent("Questo ruolo lo può dare solo l'amministratore."));
  if (await prisma.utente.findFirst({ where: { OR: [{ email: { equals: email, mode: "insensitive" } }, { username: { equals: str(formData, "username") ?? email, mode: "insensitive" } }] }, select: { id: true } }))
    redirect("/impostazioni?errore=" + encodeURIComponent(`${email} (o lo username) è già usato da un altro utente.`));
  const username = str(formData, "username") ?? email;
  const passwordIniziale = str(formData, "password");
  const passwordHash = passwordIniziale ? await hashPassword(passwordIniziale) : null;

  await prisma.utente.create({
    data: {
      nome,
      email,
      ruolo,
      username,
      passwordHash,
      mustChangePassword: true,
    },
  });
  revalidatePath("/impostazioni");
  redirect("/impostazioni?ok=" + encodeURIComponent(`${nome} aggiunto al team (${ruolo}).`));
}

// --- Autenticazione ---

export async function login(formData: FormData) {
  const username = str(formData, "username");
  const password = str(formData, "password");
  const next = str(formData, "next");
  if (!username || !password) {
    redirect(`/login?errore=1${next ? `&next=${encodeURIComponent(next)}` : ""}`);
  }

  const utente = await prisma.utente.findUnique({ where: { username: username! } });
  if (!utente || !utente.passwordHash || !(await verificaPassword(password!, utente.passwordHash))) {
    redirect(`/login?errore=1${next ? `&next=${encodeURIComponent(next)}` : ""}`);
  }

  if (utente!.stato !== "ATTIVO") redirect(`/login?errore=${utente!.stato === "PAUSA" ? "pausa" : "disattivato"}`);
  // password di default o troppo semplice: al primo ingresso il CRM chiede subito di cambiarla
  if (PASSWORD_DEBOLI.includes(password!) && !utente!.mustChangePassword) await prisma.utente.update({ where: { id: utente!.id }, data: { mustChangePassword: true } });
  await creaSessione(utente!.id);
  redirect(next && next.startsWith("/") ? next : "/");
}

export async function logout() {
  await distruggiSessione();
  redirect("/login");
}

/** Password di default o troppo semplici: chi entra con queste deve cambiarla subito. */
const PASSWORD_DEBOLI = ["123456", "12345678", "123456789", "password", "qwerty", "000000", "111111"];

export async function cambiaPassword(formData: FormData) {
  const utente = await getCurrentUser();
  if (!utente) redirect("/login");

  const passwordAttuale = str(formData, "passwordAttuale");
  const nuovaPassword = str(formData, "nuovaPassword");
  const conferma = str(formData, "conferma");
  // dalla finestra del primo accesso si torna alla pagina dov'era; dal Profilo al Profilo
  const t = str(formData, "torna");
  const torna = t && /^\/[A-Za-z]?/.test(t) && !t.startsWith("//") ? t : "/profilo";
  const errore = (m: string) => redirect(`${torna}${torna.includes("?") ? "&" : "?"}errore=${encodeURIComponent(m)}`);
  // dalla finestra del primo accesso ma la password è già stata cambiata (es. doppio invio): niente errore, si entra
  if (str(formData, "finestra") === "1" && !utente!.mustChangePassword) {
    revalidatePath("/", "layout");
    redirect(torna);
  }

  if (!nuovaPassword || nuovaPassword.length < (utente!.mustChangePassword ? 8 : 6)) {
    errore(`La nuova password deve avere almeno ${utente!.mustChangePassword ? 8 : 6} caratteri`);
  }
  if (PASSWORD_DEBOLI.includes(nuovaPassword!)) errore("Questa password è troppo semplice: scegline un'altra");
  if (nuovaPassword !== conferma) {
    errore("Le due password non coincidono");
  }
  // Se l'utente ha già una password impostata (non è il primo accesso forzato),
  // richiediamo comunque la password attuale per sicurezza.
  if (utente!.passwordHash && !utente!.mustChangePassword) {
    if (!passwordAttuale || !(await verificaPassword(passwordAttuale, utente!.passwordHash))) {
      redirect("/profilo?errore=" + encodeURIComponent("Password attuale non corretta"));
    }
  }

  const passwordHash = await hashPassword(nuovaPassword!);
  await prisma.utente.update({
    where: { id: utente!.id },
    data: { passwordHash, mustChangePassword: false },
  });
  // ricarica tutto il CRM (anche la cornice con la finestra), altrimenti la finestra resterebbe aperta
  revalidatePath("/", "layout");
  redirect(torna === "/profilo" ? "/profilo?ok=1" : torna);
}

export async function aggiornaUsername(formData: FormData) {
  const utente = await getCurrentUser();
  if (!utente) redirect("/login");
  const username = str(formData, "username");
  if (!username) return;
  await prisma.utente.update({ where: { id: utente!.id }, data: { username } });
  revalidatePath("/profilo");
}

// Telefono di contatto del commerciale, mostrato nella stampa dell'offerta come riferimento.
export async function aggiornaContattiUtente(formData: FormData) {
  const utente = await getCurrentUser();
  if (!utente) redirect("/login");
  const telefono = str(formData, "telefono");
  await prisma.utente.update({ where: { id: utente!.id }, data: { telefono } });
  revalidatePath("/profilo");
}

// L'amministratore può correggere il telefono di un altro utente (es. se lo ha inserito sbagliato).
/** Dopo un salvataggio nella scheda di un utente: torna alla stessa scheda aperta con la conferma «✅ …» sotto il modulo (campo = quale modulo). */
function confermaUtente(utenteId: string, campo: string, messaggio: string): never {
  redirect(`/impostazioni?${new URLSearchParams({ utente: utenteId, campo, ok: messaggio })}#utente-${utenteId}`);
}

export async function adminAggiornaTelefonoUtente(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || !isAmministratore(admin)) redirect("/impostazioni");
  const utenteId = str(formData, "utenteId");
  if (!utenteId) return;
  const telefono = str(formData, "telefono");
  const u = await prisma.utente.update({ where: { id: utenteId }, data: { telefono }, select: { nome: true } });
  revalidatePath("/impostazioni");
  confermaUtente(utenteId, "telefono", telefono ? `Telefono di ${u.nome} salvato: ${telefono}.` : `Telefono di ${u.nome} tolto.`);
}

// Reset amministrativo: l'AMMINISTRATORE imposta una nuova password per un altro utente,
// senza bisogno di conoscerne quella attuale (recupero credenziali smarrite).
export async function adminResetPassword(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || !isAmministratore(admin)) redirect("/impostazioni");

  const utenteId = str(formData, "utenteId");
  const nuovaPassword = str(formData, "nuovaPassword");
  const nuovoUsername = str(formData, "nuovoUsername");
  if (!utenteId) return;

  const data: { passwordHash?: string; mustChangePassword?: boolean; username?: string } = {};
  if (nuovaPassword && nuovaPassword.length >= 6) {
    data.passwordHash = await hashPassword(nuovaPassword);
    data.mustChangePassword = true;
  }
  if (nuovoUsername) data.username = nuovoUsername;
  if (Object.keys(data).length === 0) return;

  const u = await prisma.utente.update({ where: { id: utenteId }, data, select: { nome: true } });
  revalidatePath("/impostazioni");
  confermaUtente(utenteId, "accesso", `Accesso di ${u.nome} aggiornato${data.passwordHash ? ": nuova password impostata (la cambierà al primo accesso)" : ""}${data.username ? `, nuovo username ${data.username}` : ""}.`);
}

export async function creaAttivita(formData: FormData) {
  const clienteId = str(formData, "clienteId");
  const tipo = str(formData, "tipo");
  const oggetto = str(formData, "oggetto");
  if (!clienteId || !tipo || !oggetto) return;
  const scadenzaStr = str(formData, "scadenza");
  await prisma.attivita.create({
    data: {
      clienteId,
      tipo,
      oggetto,
      descrizione: str(formData, "descrizione"),
      scadenza: scadenzaStr ? new Date(scadenzaStr) : null,
      utenteId: str(formData, "utenteId"),
    },
  });
  revalidatePath(`/clienti/${clienteId}`);
}

export async function completaAttivita(formData: FormData) {
  const id = str(formData, "id");
  const clienteId = str(formData, "clienteId");
  if (!id) return;
  await prisma.attivita.update({ where: { id }, data: { completata: true } });
  if (clienteId) revalidatePath(`/clienti/${clienteId}`);
}

export async function salvaModelloProdotto(formData: FormData) {
  const brandId = str(formData, "brandId");
  const tipologia = str(formData, "tipologia");
  if (!brandId || !tipologia) return;
  const immagineUrl = str(formData, "immagineUrl");
  const descrizioneTecnica = str(formData, "descrizioneTecnica");
  const famiglia = str(formData, "famiglia");
  const gruppo = str(formData, "gruppo");

  // spunta «va in provvigione» (il campo nascosto dice che il modulo la conteneva: spunta tolta = false)
  const chi = await getCurrentUser();
  const provv = formData.get("conProvvigione") === "1" && puo(chi, "listini.modifica") ? { inProvvigione: formData.get("inProvvigione") === "1" } : {};
  await prisma.modelloProdotto.upsert({
    where: { brandId_tipologia: { brandId, tipologia } },
    create: { brandId, tipologia, immagineUrl, descrizioneTecnica, famiglia, gruppo, ...provv },
    update: { immagineUrl, descrizioneTecnica, famiglia, gruppo, ...provv },
  });
  revalidatePath("/prodotti");
  svuotaCacheListino();
  revalidatePath(`/prodotti/modello/${encodeURIComponent(tipologia)}`);
}

export async function salvaPrezzoProdotto(formData: FormData) {
  const prodottoId = str(formData, "prodottoId");
  const tipologia = str(formData, "tipologia");
  const prezzoStr = str(formData, "prezzoBase");
  if (!prodottoId || !tipologia || prezzoStr === null) return;
  const prezzoBase = parseFloat(prezzoStr.replace(",", "."));
  if (!Number.isFinite(prezzoBase) || prezzoBase < 0) return;

  await prisma.prodotto.update({ where: { id: prodottoId }, data: { prezzoBase } });
  revalidatePath("/prodotti");
  svuotaCacheListino();
  revalidatePath(`/prodotti/modello/${encodeURIComponent(tipologia)}`);
}

export async function aggiornaPermessiBrand(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || !isAmministratore(admin)) redirect("/impostazioni");
  const utenteId = str(formData, "utenteId");
  if (!utenteId) return;
  const brandIds = formData.getAll("brandIds").map((v) => String(v));
  await prisma.utente.update({
    where: { id: utenteId },
    data: { brandAutorizzati: { set: brandIds.map((id) => ({ id })) } },
  });
  revalidatePath(`/commerciali/${utenteId}`);
  revalidatePath("/commerciali");
}

export async function impostaObiettivo(formData: FormData) {
  const utenteId = str(formData, "utenteId");
  const periodo = str(formData, "periodo");
  const importoStr = str(formData, "importoTarget");
  if (!utenteId || !periodo || !importoStr) return;
  const importoTarget = parseFloat(importoStr.replace(",", "."));
  if (!Number.isFinite(importoTarget)) return;
  const note = str(formData, "note");

  await prisma.obiettivo.upsert({
    where: { utenteId_periodo: { utenteId, periodo } },
    create: { utenteId, periodo, importoTarget, note },
    update: { importoTarget, note },
  });
  revalidatePath(`/commerciali/${utenteId}`);
}

export async function creaProgettoSolaris(formData: FormData) {
  const preventivoId = str(formData, "preventivoId");
  if (!preventivoId) return;

  const utente = await getCurrentUser();
  if (!utente) return;

  const preventivo = await prisma.preventivo.findUnique({
    where: { id: preventivoId },
    select: { clienteId: true, commercialeId: true, solarisProgetto: { select: { id: true } } },
  });
  if (!preventivo) return;

  if (preventivo.solarisProgetto) {
    redirect(`/solaris/progetto/${preventivo.solarisProgetto.id}`);
  }

  const progetto = await prisma.solarisProgetto.create({
    data: {
      preventivoId,
      clienteId: preventivo.clienteId,
      commercialeId: preventivo.commercialeId,
    },
  });

  redirect(`/solaris/progetto/${progetto.id}`);
}

export async function toggleDescrizioneRiga(formData: FormData) {
  if (await offertaBloccata(formData)) return;
  const id = str(formData, "id");
  const preventivoId = str(formData, "preventivoId");
  const mostraStr = str(formData, "mostra");
  if (!id || !preventivoId) return;
  await prisma.rigaPreventivo.update({
    where: { id },
    data: { mostraDescrizione: mostraStr === "true" },
  });
  revalidatePath(`/preventivi/${preventivoId}`);
}

export async function aggiornaSolarisRuolo(formData: FormData) {
  const utente = await getCurrentUser();
  if (!isAmministratore(utente)) return;
  const utenteId = str(formData, "utenteId");
  const solarisRuolo = str(formData, "solarisRuolo");
  if (!utenteId) return;
  const u = await prisma.utente.update({
    where: { id: utenteId },
    data: { solarisRuolo: solarisRuolo || null },
    select: { nome: true },
  });
  revalidatePath("/impostazioni");
  confermaUtente(utenteId, "solaris", solarisRuolo ? `Solaris Studio attivato per ${u.nome} come ${solarisRuolo}.` : `Solaris Studio disattivato per ${u.nome}.`);
}

/** Marchi di cui una persona vede listini con i prezzi e cataloghi (nessuno spuntato = tutti quelli permessi dal profilo). */
export async function aggiornaListiniMarchi(formData: FormData) {
  const utente = await getCurrentUser();
  if (!isAmministratore(utente)) return;
  const utenteId = str(formData, "utenteId");
  if (!utenteId) return;
  const validi = new Set((await prisma.brand.findMany({ select: { nome: true } })).map((b) => b.nome));
  const marchi = formData.getAll("marchi").map(String).filter((n) => validi.has(n));
  const u = await prisma.utente.update({ where: { id: utenteId }, data: { listiniMarchi: marchi }, select: { nome: true } });
  revalidatePath("/impostazioni");
  confermaUtente(utenteId, "listini", marchi.length ? `${u.nome} vede listini e cataloghi solo di: ${marchi.join(", ")}.` : `${u.nome} vede listini e cataloghi di tutti i marchi.`);
}

export async function importaSolarisInPreventivo(formData: FormData) {
  const progettoId = str(formData, "progettoId");
  const utente = await getCurrentUser();
  if (!progettoId || !utente) return;
  const esito = await portaSolarisInOfferta(progettoId, utente);
  if (!esito.ok) {
    if (esito.preventivoId) redirect(`/preventivi/${esito.preventivoId}?errore=${encodeURIComponent(esito.errore)}`);
    return;
  }
  revalidatePath(`/preventivi/${esito.preventivoId}`);
  redirect(`/preventivi/${esito.preventivoId}?solaris=${esito.righe}`);
}


/** Vetro di un alzante sulla riga: misura reale se c'è, altrimenti la fascia di listino. */
function vetroAlzanteRiga(
  valoreMq: number,
  riga: { quantita: number; misuraLarghezza: number | null; misuraAltezza: number | null; prodotto: { tipologia: string; larghezzaMm: number | null; altezzaMm: number | null } | null },
): { prezzo: number; nota: string } | null {
  if (!riga.prodotto) return null;
  const l = riga.misuraLarghezza ?? riga.prodotto.larghezzaMm ?? 0;
  const h = riga.misuraAltezza ?? riga.prodotto.altezzaMm ?? 0;
  // alzanti e serramenti Lumen K: stesso prezzo al m² di vetro, cambia solo come si misurano le lastre
  const c = prezzoCambioVetro(valoreMq, riga.prodotto.tipologia, l, h) ?? prezzoCambioVetroLumen(valoreMq, riga.prodotto.tipologia, l, h) ?? prezzoCambioVetroPlasma30Wood(valoreMq, riga.prodotto.tipologia, l, h) ?? prezzoCambioVetroPlasma30Slim(valoreMq, riga.prodotto.tipologia, l, h) ?? prezzoCambioVetroPvc(valoreMq, riga.prodotto.tipologia, l, h);
  if (!c) return null;
  const q = Math.max(1, riga.quantita);
  return {
    prezzo: Math.round(c.prezzo * q * 100) / 100,
    nota: `${c.area.toLocaleString("it-IT")} m² di vetro${q > 1 ? ` × ${q} pezzi` : ""} a ${valoreMq.toLocaleString("it-IT", { minimumFractionDigits: 2 })} €/m²`,
  };
}

/** Dopo un cambio di misura o di quantità, riallinea il prezzo dei vetri dell'alzante. */
async function ricalcolaVetriAlzante(rigaId: string) {
  const riga = await prisma.rigaPreventivo.findUnique({ where: { id: rigaId }, include: { prodotto: true, optionali: { include: { optional: true } } } });
  if (!riga) return;
  for (const ro of riga.optionali) {
    if (ro.optional?.unita !== UNITA_VETRO_ALZANTE) continue;
    const v = vetroAlzanteRiga(ro.optional.valore, riga);
    if (v) await prisma.rigaOptional.update({ where: { id: ro.id }, data: { prezzoUnitario: v.prezzo, nota: v.nota } });
  }
}
