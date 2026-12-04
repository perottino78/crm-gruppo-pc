// Pagamenti ai fornitori: lettura degli ordini con le loro rate e chiusura del passaggio «Pagamento fornitori» della pratica.
import { prisma } from "@/lib/prisma";
import { residuoScadenza } from "@/lib/amministrazione/server";
import { ordineDaPagare, pagamentiSbloccati, statoPagamentoOrdine } from "./pagamenti-fornitori";

const includeRate = { abbinamenti: { select: { id: true, importo: true, movimento: { select: { id: true, data: true, metodo: true, origine: true, confermatoIl: true, daConfermare: true, conto: { select: { nome: true } } } } } } } as const;

/** Rate (scadenze PAGAMENTO) di un ordine, dalla più vicina. */
export async function rateOrdine(ordineId: string) {
  const rate = await prisma.scadenza.findMany({ where: { ordineFornitoreId: ordineId, tipo: "PAGAMENTO" }, include: includeRate, orderBy: [{ dataScadenza: "asc" }, { createdAt: "asc" }] });
  return rate.map((r) => ({ ...r, residuo: residuoScadenza(r) }));
}

/** Stato dei pagamenti di più ordini (per elenchi e badge). */
export async function statiPagamentoOrdini(ordini: { id: string; stato: string; pagamentoSaltatoIl: Date | null }[]) {
  const rate = ordini.length ? await prisma.scadenza.findMany({ where: { ordineFornitoreId: { in: ordini.map((o) => o.id) }, tipo: "PAGAMENTO" }, include: { abbinamenti: { select: { importo: true } } } }) : [];
  return new Map(ordini.map((o) => [o.id, statoPagamentoOrdine({ stato: o.stato, saltato: !!o.pagamentoSaltatoIl }, rate.filter((r) => r.ordineFornitoreId === o.id).map((r) => ({ momento: r.momentoPagamento, importo: r.importo, residuo: residuoScadenza(r), stato: r.stato })))]));
}

/**
 * Se tutti gli ordini della pratica sono confermati e pagati prima della spedizione (o fatti proseguire senza pagamento) chiude il task
 * «Pagamento fornitori» e parte il magazzino; se il materiale era già tutto arrivato chiude anche il task del magazzino.
 */
export async function verificaPagamentiFornitori(commessaId: string | null | undefined): Promise<boolean> {
  if (!commessaId) return false;
  const aperto = await prisma.taskPratica.findFirst({ where: { commessaId, faseChiave: "PAG_FORNITORI", completatoIl: null, stato: { notIn: ["COMPLETATO", "ESEGUITO", "ANNULLATO"] } }, select: { id: true } });
  if (!aperto) return false;
  const ordini = (await prisma.ordineFornitore.findMany({ where: { commessaId }, select: { id: true, stato: true, pagamentoSaltatoIl: true } })).filter((o) => ordineDaPagare(o.stato));
  const stati = await statiPagamentoOrdini(ordini);
  if (!pagamentiSbloccati([...stati.values()].map((s) => s.stato))) return false;
  const { chiudiTaskFase } = await import("@/app/flusso-actions");
  const chiuso = await chiudiTaskFase(commessaId, "PAG_FORNITORI");
  if (chiuso) {
    await prisma.commessaEvento.create({ data: { commessaId, testo: "Pagamenti ai fornitori a posto (pagati prima della spedizione, a fattura o fatti proseguire): il task passa al magazzino." } });
    const c = await prisma.commessa.findUnique({ where: { id: commessaId }, select: { materialeCompletoIl: true } });
    if (c?.materialeCompletoIl) await prisma.taskPratica.updateMany({ where: { commessaId, faseChiave: "MAGAZZINO", completatoIl: null }, data: { stato: "COMPLETATO", completatoIl: new Date(), completatoDaNome: "Automatico (materiale già arrivato)" } });
  }
  return chiuso;
}
