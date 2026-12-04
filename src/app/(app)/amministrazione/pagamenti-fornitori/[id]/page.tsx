export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PagamentiOrdine from "@/components/ordini/PagamentiOrdine";

export default async function PagamentoOrdinePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; errore?: string }> }) {
  const { id } = await params;
  const msg = await searchParams;
  const o = await prisma.ordineFornitore.findUnique({ where: { id }, select: { id: true, numero: true, anno: true, fornitore: { select: { ragioneSociale: true } }, commessa: { select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } } } } } });
  if (!o) notFound();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={o.commessa ? `/amministrazione/pagamenti-fornitori?commessa=${o.commessa.id}` : "/amministrazione/pagamenti-fornitori"} className="btn-indietro">← Pagamenti fornitori</Link>
        <div className="flex gap-2 text-sm">
          <Link href={`/ordini-fornitori/${o.id}?passo=conferma`} className="underline">Ordine {o.numero}/{o.anno} · {o.fornitore.ragioneSociale}</Link>
          {o.commessa && <Link href={`/commesse/${o.commessa.id}`} className="underline">Pratica {o.commessa.numero}/{o.commessa.anno} · {o.commessa.cliente.nome}</Link>}
        </div>
      </div>
      {msg.ok && <p className="rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">✓ {msg.ok}</p>}
      {msg.errore && <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">{msg.errore}</p>}
      <PagamentiOrdine ordineId={o.id} ritorno={`/amministrazione/pagamenti-fornitori/${o.id}`} puoRegistrare />
    </div>
  );
}
