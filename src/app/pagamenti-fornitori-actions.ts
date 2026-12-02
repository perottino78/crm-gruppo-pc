"use server";

// Rate di pagamento degli ordini ai fornitori (Ugo 2/12/2026): le imposta l'amministrazione (o l'ufficio ordini) dopo la conferma del fornitore;
// i pagamenti si registrano con «Registra pagamento» come nello scadenzario. «Prosegui senza pagamento» sblocca il passaggio con il motivo.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { leggiImporto } from "@/lib/amministrazione/estratto";
import { registra } from "@/lib/amministrazione/server";
import { nomeMetodo, METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { MODELLI_RATE, MOMENTI, dataProposta, eModello, eMomento, importiRate, totaleConIva, type Momento } from "@/lib/ordini/pagamenti-fornitori";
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
  const o = await prisma.ordineFornitore.findUnique({ where: { id: str(fd, "ordineId") ?? "" }, include: { fornitore: { select: { id: true, ragioneSociale: true } }, righe: { select: { costoPrevisto: true } }, commessa: { select: { id: true, numero: true, anno: true, brand: { select: { nome: true } } } } } });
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
  const iva = leggiImporto(str(fd, "iva")) ?? 22;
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
