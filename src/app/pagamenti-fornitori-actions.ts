"use server";

// Rate di pagamento degli ordini ai fornitori (Ugo 2/12/2026): le imposta l'amministrazione (o l'ufficio ordini) dopo la conferma del fornitore;
// i pagamenti si registrano con «Registra pagamento» come nello scadenzario. «Prosegui senza pagamento» sblocca il passaggio con il motivo.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { leggiImporto } from "@/lib/amministrazione/estratto";
import { registra, ricalcolaScadenza } from "@/lib/amministrazione/server";
import { nomeMetodo, METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { MODELLI_RATE, MOMENTI, ivaFornitore, dataProposta, eModello, eMomento, importiRate, totaleConIva, type Momento } from "@/lib/ordini/pagamenti-fornitori";
import { verificaPagamentiFornitori } from "@/lib/ordini/pagamenti-fornitori-server";

const str = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" && v.trim() ? v.trim() : null; };
const dataDa = (fd: FormData, k: string) => { const v = str(fd, k); return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00Z`) : null; };
const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const numeroOrdine = (o: { numero: number; anno: number }) => `${o.numero}/${o.anno}`;

function torna(fd: FormData, p: Record<string, string>): never {
  const r = str(fd, "ritorno");
  const dove = r && r.startsWith("/") ? r : "/amministrazione/pagamenti-fornitori";
  const [base, q] = dove.split("#")[0].split("?");
  const u = new URLSearchParams(q);
  u.delete("ok"); u.delete("errore");
  for (const [k, v] of Object.entries(p)) u.set(k, v);
  redirect(`${base}?${u}${dove.includes("#") ? `#${dove.split("#")[1]}` : ""}`);
}

async function permesso(fd: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "amministrazione") && !puo(u, "ordini")) torna(fd, { errore: "Non hai il permesso di gestire i pagamenti ai fornitori." });
  return u;
}

async function ordine(fd: FormData) {
  const o = await prisma.ordineFornitore.findUnique({ where: { id: str(fd, "ordineId") ?? "" }, include: { fornitore: { select: { id: true, ragioneSociale: true, partitaIva: true, ivaAcquisti: true } }, righe: { select: { costoPrevisto: true } }, commessa: { select: { id: true, numero: true, anno: true, brand: { select: { nome: true } } } } } });
  if (!o || o.stato === "ANNULLATO" || o.stato === "BOZZA") torna(fd, { errore: "Ordine non trovato, ancora in bozza o annullato." });
  return o!;
}

function aggiorna(o: { id: string; commessaId: string | null }) {
  revalidatePath("/amministrazione", "layout");
  revalidatePath(`/ordini-fornitori/${o.id}`);
  if (o.commessaId) revalidatePath(`/commesse/${o.commessaId}`);
}

type OrdineCarico = Awaited<ReturnType<typeof ordine>>;
async function creaRata(o: OrdineCarico, r: { momento: Momento; importo: number; data: Date; metodo: string | null; nota: string | null; quota?: number }, nome: string) {
  await prisma.scadenza.create({
    data: {
      tipo: "PAGAMENTO", descrizione: `${MOMENTI[r.momento].breve}${r.quota ? ` ${r.quota}%` : ""} · ordine ${numeroOrdine(o)}`, controparte: o.fornitore.ragioneSociale,
      soggettoId: o.fornitore.id, commessaId: o.commessaId, ordineFornitoreId: o.id, momentoPagamento: r.momento,
      // origine univoca per pratica (vincolo commessa + origine)
      origine: `ORDFORN:${o.id}:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      importo: r.importo, dataScadenza: r.data, brand: o.commessa?.brand.nome ?? null, numeroDocumento: `Ordine ${numeroOrdine(o)}`,
      note: [r.metodo ? `Modalità prevista: ${nomeMetodo(r.metodo)}` : null, r.nota, `Rata creata da ${nome}`].filter(Boolean).join("\n"),
    },
  });
}

/** Rate pronte (30/70, 50/50, tutto prima della spedizione, tutto a fattura) sul totale confermato + IVA. Sostituisce le rate non ancora pagate. */
export async function impostaRateOrdine(fd: FormData) {
  const u = await permesso(fd);
  const o = await ordine(fd);
  const modello = str(fd, "modello");
  if (!eModello(modello)) torna(fd, { errore: "Scegli come si paga il fornitore." });
  const imponibile = leggiImporto(str(fd, "imponibile")) ?? o.totaleConfermato ?? o.righe.reduce((t, r) => t + (r.costoPrevisto ?? 0), 0);
  if (!imponibile || imponibile <= 0) torna(fd, { errore: "Scrivi il totale confermato dal fornitore (imponibile) per calcolare le rate." });
  // IVA: quella scritta nel modulo, altrimenti quella del fornitore (estero = senza IVA)
  const ivaScritta = str(fd, "iva");
  const iva = ivaScritta !== null ? (leggiImporto(ivaScritta) ?? 0) : ivaFornitore(o.fornitore).iva;
  const totale = totaleConIva(imponibile, iva);
  const metodo = str(fd, "metodo");
  if (metodo && !METODI_PAGAMENTO.some((m) => m.chiave === metodo)) torna(fd, { errore: "Modalità di pagamento non valida." });
  // le rate già pagate (anche in parte) restano; le altre si sostituiscono
  const vecchie = await prisma.scadenza.findMany({ where: { ordineFornitoreId: o.id, tipo: "PAGAMENTO", stato: { not: "ANNULLATA" } }, include: { abbinamenti: { select: { id: true } } } });
  const pagate = vecchie.filter((s) => s.abbinamenti.length || s.pagatoManuale > 0);
  if (pagate.length) torna(fd, { errore: "Ci sono già pagamenti registrati su questo ordine: aggiungi o togli le rate una per una." });
  if (vecchie.length) await prisma.scadenza.deleteMany({ where: { id: { in: vecchie.map((s) => s.id) } } });
  const oggi = new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`);
  for (const r of importiRate(modello, totale)) await creaRata(o, { momento: r.momento, importo: r.importo, quota: r.quota < 100 ? r.quota : undefined, data: dataProposta(r.momento, oggi, o.consegnaConfermata), metodo, nota: null }, u.nome);
  await registra("OrdineFornitore", o.id, "Rate di pagamento", `${o.fornitore.ragioneSociale} · ordine ${numeroOrdine(o)}: ${MODELLI_RATE[modello].nome} su ${eur(totale)} (IVA ${iva}%)`, u.nome);
  if (o.commessaId) await prisma.commessaEvento.create({ data: { commessaId: o.commessaId, utenteNome: u.nome, testo: `Pagamento ordine ${numeroOrdine(o)} a ${o.fornitore.ragioneSociale}: ${MODELLI_RATE[modello].nome} su ${eur(totale)}.` } });
  await verificaPagamentiFornitori(o.commessaId);
  aggiorna(o);
  torna(fd, { ok: `Rate impostate: ${MODELLI_RATE[modello].nome} su ${eur(totale)}. Ora si registrano i pagamenti.` });
}

/** Una rata scritta a mano (importo, quando, data, modalità). */
export async function aggiungiRataOrdine(fd: FormData) {
  const u = await permesso(fd);
  const o = await ordine(fd);
  const momento = str(fd, "momento");
  if (!eMomento(momento)) torna(fd, { errore: "Scegli quando si paga la rata." });
  const importo = leggiImporto(str(fd, "importo"));
  if (!importo || importo <= 0) torna(fd, { errore: "Scrivi l'importo della rata." });
  const metodo = str(fd, "metodo");
  const oggi = new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`);
  await creaRata(o, { momento: momento as Momento, importo: Math.round(importo! * 100) / 100, data: dataDa(fd, "data") ?? dataProposta(momento as Momento, oggi, o.consegnaConfermata), metodo: metodo && METODI_PAGAMENTO.some((m) => m.chiave === metodo) ? metodo : null, nota: str(fd, "nota") }, u.nome);
  await registra("OrdineFornitore", o.id, "Rata aggiunta", `${o.fornitore.ragioneSociale} · ordine ${numeroOrdine(o)}: ${MOMENTI[momento as Momento].nome} ${eur(importo!)}`, u.nome);
  await verificaPagamentiFornitori(o.commessaId);
  aggiorna(o);
  torna(fd, { ok: `Rata aggiunta: ${MOMENTI[momento as Momento].nome} ${eur(importo!)}.` });
}

/** Toglie una rata non ancora pagata. */
export async function togliRataOrdine(fd: FormData) {
  const u = await permesso(fd);
  const s = await prisma.scadenza.findUnique({ where: { id: str(fd, "scadenzaId") ?? "" }, include: { abbinamenti: { select: { id: true } } } });
  if (!s || !s.ordineFornitoreId) torna(fd, { errore: "Rata non trovata." });
  if (s!.abbinamenti.length || s!.pagatoManuale > 0) torna(fd, { errore: "Sulla rata c'è già un pagamento: annullalo prima dallo scadenzario." });
  await prisma.scadenza.delete({ where: { id: s!.id } });
  await registra("OrdineFornitore", s!.ordineFornitoreId, "Rata tolta", `${s!.controparte} · ${s!.descrizione} ${eur(s!.importo)}`, u.nome);
  await verificaPagamentiFornitori(s!.commessaId);
  aggiorna({ id: s!.ordineFornitoreId!, commessaId: s!.commessaId });
  torna(fd, { ok: "Rata tolta." });
}

/** «Prosegui senza pagamento» (con il motivo) o il suo annullamento. */
export async function saltaPagamentoOrdine(fd: FormData) {
  const u = await permesso(fd);
  const o = await ordine(fd);
  const annulla = fd.get("annulla") === "1";
  const motivo = str(fd, "motivo");
  if (!annulla && !motivo) torna(fd, { errore: "Scrivi perché si prosegue senza pagamento (es. conto aperto col fornitore, paga il cliente direttamente…)." });
  await prisma.ordineFornitore.update({ where: { id: o.id }, data: annulla ? { pagamentoSaltatoIl: null, pagamentoSaltatoMotivo: null, pagamentoSaltatoDaNome: null } : { pagamentoSaltatoIl: new Date(), pagamentoSaltatoMotivo: motivo, pagamentoSaltatoDaNome: u.nome } });
  const testo = annulla ? `Ordine ${numeroOrdine(o)} (${o.fornitore.ragioneSociale}): tolto «prosegui senza pagamento».` : `Ordine ${numeroOrdine(o)} (${o.fornitore.ragioneSociale}) prosegue senza pagamento: ${motivo}.`;
  await registra("OrdineFornitore", o.id, annulla ? "Pagamento di nuovo richiesto" : "Prosegue senza pagamento", testo, u.nome);
  if (o.commessaId) await prisma.commessaEvento.create({ data: { commessaId: o.commessaId, utenteNome: u.nome, testo } });
  await verificaPagamentiFornitori(o.commessaId);
  aggiorna(o);
  torna(fd, { ok: annulla ? "Il pagamento torna richiesto." : "L'ordine prosegue senza pagamento." });
}

/**
 * ✏️ Modifica di una rata (Debora 2/12/2026: «se il fornitore diminuisce il prezzo per trasporto, offerta, richieste varie»):
 * importo, scadenza, modalità prevista. L'importo non scende sotto quanto già pagato; il motivo resta nelle note e nel registro.
 */
export async function modificaRataOrdine(fd: FormData) {
  const u = await permesso(fd);
  const s = await prisma.scadenza.findUnique({ where: { id: str(fd, "scadenzaId") ?? "" }, include: { abbinamenti: { select: { importo: true } } } });
  if (!s || !s.ordineFornitoreId || s.tipo !== "PAGAMENTO") torna(fd, { errore: "Rata non trovata." });
  const r = s!;
  const importo = leggiImporto(str(fd, "importo"));
  if (importo === null || importo < 0) torna(fd, { errore: "Scrivi il nuovo importo della rata." });
  const nuovo = Math.round(importo! * 100) / 100;
  const pagato = Math.round((r.abbinamenti.reduce((t, a) => t + a.importo, 0) + r.pagatoManuale + r.ritenuta) * 100) / 100;
  if (nuovo < pagato - 0.004) torna(fd, { errore: `Sulla rata sono già stati pagati ${eur(pagato)}: l'importo non può scendere sotto.` });
  const data = dataDa(fd, "data") ?? r.dataScadenza;
  const metodo = str(fd, "metodo");
  const motivo = str(fd, "motivo");
  const righe = (r.note ?? "").split("\n").filter((x) => !(metodo && x.startsWith("Modalità prevista: ")));
  const cambi = [
    Math.abs(nuovo - r.importo) > 0.004 ? `importo ${eur(r.importo)} → ${eur(nuovo)}` : null,
    data && r.dataScadenza && data.toISOString().slice(0, 10) !== r.dataScadenza.toISOString().slice(0, 10) ? `scadenza ${r.dataScadenza.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })} → ${data.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}` : null,
  ].filter(Boolean).join(", ");
  const nota = [
    ...(metodo && METODI_PAGAMENTO.some((m) => m.chiave === metodo) ? [`Modalità prevista: ${nomeMetodo(metodo)}`] : []),
    ...righe,
    ...(cambi ? [`Modificata da ${u.nome} il ${new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}: ${cambi}${motivo ? ` (${motivo})` : ""}`] : []),
  ].filter(Boolean).join("\n");
  await prisma.scadenza.update({ where: { id: r.id }, data: { importo: nuovo, dataScadenza: data, note: nota } });
  await ricalcolaScadenza(r.id);
  await registra("OrdineFornitore", r.ordineFornitoreId, "Rata modificata", `${r.controparte} · ${r.descrizione}: ${cambi || "modalità"}${motivo ? ` (${motivo})` : ""}`, u.nome);
  if (r.commessaId && cambi) await prisma.commessaEvento.create({ data: { commessaId: r.commessaId, utenteNome: u.nome, testo: `Pagamento al fornitore ${r.controparte}, ${r.descrizione}: ${cambi}${motivo ? ` (${motivo})` : ""}.` } });
  await verificaPagamentiFornitori(r.commessaId);
  aggiorna({ id: r.ordineFornitoreId!, commessaId: r.commessaId });
  torna(fd, { ok: cambi ? `Rata modificata: ${cambi}.` : "Rata salvata." });
}

/** ✏️ Nuovo prezzo del fornitore (imponibile) dopo la conferma: va nei costi della pratica; le rate si sistemano poi (o si rifanno se non pagate). */
export async function modificaPrezzoOrdine(fd: FormData) {
  const u = await permesso(fd);
  const o = await ordine(fd);
  const totale = leggiImporto(str(fd, "totale"));
  if (totale === null || totale < 0) torna(fd, { errore: "Scrivi il nuovo prezzo del fornitore (imponibile)." });
  const nuovo = Math.round(totale! * 100) / 100;
  const motivo = str(fd, "motivo");
  if (!motivo) torna(fd, { errore: "Scrivi perché cambia il prezzo (es. sconto sul trasporto, nuova offerta del fornitore)." });
  const prima = o.totaleConfermato;
  await prisma.ordineFornitore.update({ where: { id: o.id }, data: { totaleConfermato: nuovo, totaleConfermatoIl: new Date(), totaleConfermatoDaNome: u.nome } });
  const testo = `Ordine ${numeroOrdine(o)} (${o.fornitore.ragioneSociale}): prezzo del fornitore ${prima !== null ? `${eur(prima)} → ` : ""}${eur(nuovo)} (${motivo}).`;
  await registra("OrdineFornitore", o.id, "Prezzo del fornitore modificato", testo, u.nome);
  if (o.commessaId) await prisma.commessaEvento.create({ data: { commessaId: o.commessaId, utenteNome: u.nome, testo } });
  aggiorna(o);
  const rate = await prisma.scadenza.count({ where: { ordineFornitoreId: o.id, tipo: "PAGAMENTO", stato: { not: "ANNULLATA" } } });
  torna(fd, { ok: `Prezzo aggiornato a ${eur(nuovo)} + IVA.${rate ? " Ora sistema le rate: «✏️ Modifica» sulla rata, o «↺ Rifai le rate» se non c'è ancora nessun pagamento." : ""}` });
}

/** IVA del fornitore per i pagamenti: automatica, senza IVA (estero) o un'aliquota. */
export async function impostaIvaFornitore(fd: FormData) {
  const u = await permesso(fd);
  const f = await prisma.soggetto.findUnique({ where: { id: str(fd, "soggettoId") ?? "" }, select: { id: true, ragioneSociale: true } });
  if (!f) torna(fd, { errore: "Fornitore non trovato." });
  const v = str(fd, "iva");
  const iva = v === null || v === "auto" ? null : Number(v);
  if (iva !== null && (!Number.isFinite(iva) || iva < 0 || iva > 30)) torna(fd, { errore: "Aliquota non valida." });
  await prisma.soggetto.update({ where: { id: f!.id }, data: { ivaAcquisti: iva } });
  await registra("Soggetto", f!.id, "IVA sugli acquisti", `${f!.ragioneSociale}: ${iva === null ? "automatica" : iva === 0 ? "senza IVA (estero)" : `${iva}%`}`, u.nome);
  revalidatePath("/amministrazione", "layout");
  torna(fd, { ok: `${f!.ragioneSociale}: ${iva === null ? "IVA automatica" : iva === 0 ? "senza IVA (fornitore estero)" : `IVA ${iva}%`}. Se le rate erano già fatte con l'IVA sbagliata, rifalle o modificale.` });
}
