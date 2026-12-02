export const dynamic = "force-dynamic";

// Amministrazione › Pagamenti fornitori (Ugo 2/12/2026): gli ordini ai fornitori inviati o confermati con lo stato dei pagamenti
// (da impostare, da pagare prima della spedizione, pagati, senza pagamento), per Debora.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { STATI_PAGAMENTO, ordineDaPagare, type StatoPagamento } from "@/lib/ordini/pagamenti-fornitori";
import { statiPagamentoOrdini } from "@/lib/ordini/pagamenti-fornitori-server";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const giorno = (d: Date | null) => (d ? d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—");
const DA_FARE: StatoPagamento[] = ["DA_IMPOSTARE", "DA_PAGARE", "DA_CONFERMARE"];

export default async function PagamentiFornitoriPage({ searchParams }: { searchParams: Promise<{ vista?: string; commessa?: string }> }) {
  const p = await searchParams;
  const ordini = (await prisma.ordineFornitore.findMany({
    where: { stato: { notIn: ["BOZZA", "ANNULLATO"] }, ...(p.commessa ? { commessaId: p.commessa } : {}) },
    select: { id: true, numero: true, anno: true, stato: true, totaleConfermato: true, consegnaConfermata: true, pagamentoSaltatoIl: true, dataOrdine: true, fornitore: { select: { ragioneSociale: true } }, commessa: { select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } } } } },
    orderBy: [{ anno: "desc" }, { numero: "desc" }],
    take: 500,
  })).filter((o) => ordineDaPagare(o.stato));
  const stati = await statiPagamentoOrdini(ordini);
  const tutti = p.vista === "tutti" || !!p.commessa;
  const righe = ordini.filter((o) => tutti || DA_FARE.includes(stati.get(o.id)!.stato));
  const conta = (s: StatoPagamento) => ordini.filter((o) => stati.get(o.id)!.stato === s).length;
  const daPagare = ordini.reduce((t, o) => t + stati.get(o.id)!.daPagarePrima, 0);
  const pratica = p.commessa ? ordini[0]?.commessa : null;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">💳 Pagamenti ai fornitori</h2>
        <p className="text-sm text-neutral-600">Dopo la conferma del fornitore si impostano le rate (acconto, saldo prima della spedizione o a fattura) e si registrano i pagamenti. Quando i pagamenti prima della spedizione di una pratica sono fatti (o «senza pagamento») la pratica passa al magazzino.</p>
        {pratica && <p className="mt-1 text-sm">Solo la pratica <b>{pratica.numero}/{pratica.anno}</b> di {pratica.cliente.nome} · <Link href="/amministrazione/pagamenti-fornitori" className="underline">vedi tutte</Link> · <Link href={`/commesse/${pratica.id}`} className="underline">apri la pratica</Link></p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {(["DA_IMPOSTARE", "DA_PAGARE", "DA_CONFERMARE", "PAGATO", "SALTATO"] as StatoPagamento[]).map((s) => (
          <span key={s} className={`rounded-full px-3 py-1 text-xs font-bold ${STATI_PAGAMENTO[s].cls}`}>{STATI_PAGAMENTO[s].nome}: {conta(s)}</span>
        ))}
        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800">Da pagare prima della spedizione: {eur(daPagare)}</span>
      </div>
      {!p.commessa && (
        <div className="flex gap-2 text-sm">
          <Link href="/amministrazione/pagamenti-fornitori" className={`rounded-full border px-3 py-1 ${!tutti ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300"}`}>Da sistemare</Link>
          <Link href="/amministrazione/pagamenti-fornitori?vista=tutti" className={`rounded-full border px-3 py-1 ${tutti ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300"}`}>Tutti</Link>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs text-neutral-600"><th className="px-3 py-2">Ordine</th><th>Fornitore</th><th>Pratica</th><th>Consegna</th><th className="text-right">Confermato</th><th className="text-right">Da pagare prima</th><th className="pl-3">Stato</th><th /></tr></thead>
          <tbody>
            {righe.map((o) => {
              const s = stati.get(o.id)!;
              return (
                <tr key={o.id} className="border-b hover:bg-neutral-50">
                  <td className="px-3 py-2 font-semibold">{o.numero}/{o.anno}<div className="text-[11px] font-normal text-neutral-500">del {giorno(o.dataOrdine)}</div></td>
                  <td>{o.fornitore.ragioneSociale}</td>
                  <td>{o.commessa ? <Link href={`/commesse/${o.commessa.id}`} className="underline">{o.commessa.numero}/{o.commessa.anno} · {o.commessa.cliente.nome}</Link> : "—"}</td>
                  <td className="whitespace-nowrap">{giorno(o.consegnaConfermata)}</td>
                  <td className="text-right whitespace-nowrap">{o.totaleConfermato !== null ? eur(o.totaleConfermato) : "—"}</td>
                  <td className={`text-right whitespace-nowrap font-semibold ${s.daPagarePrima > 0 ? "text-red-700" : "text-neutral-400"}`}>{s.daPagarePrima > 0 ? eur(s.daPagarePrima) : "—"}</td>
                  <td className="pl-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATI_PAGAMENTO[s.stato].cls}`}>{STATI_PAGAMENTO[s.stato].nome}</span></td>
                  <td className="pr-3 text-right"><Link href={`/amministrazione/pagamenti-fornitori/${o.id}`} className="btn-3d btn-3d-blue px-3 py-1 text-xs whitespace-nowrap">💳 Apri</Link></td>
                </tr>
              );
            })}
            {righe.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-neutral-500">{tutti ? "Nessun ordine inviato." : "Niente da sistemare: tutti gli ordini sono pagati o a fattura. 👍"}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
