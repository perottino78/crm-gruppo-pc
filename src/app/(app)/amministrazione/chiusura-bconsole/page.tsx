export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import CaricaChiusura from "@/components/chiusura/CaricaChiusura";

const TIPI = [["DDT", "DDT di uscita"], ["ORDINE_FORNITORE", "Ordini fornitori"], ["OPPORTUNITA", "Opportunità"]] as const;

export default async function ChiusuraBConsolePage({ searchParams }: { searchParams: Promise<{ tipo?: string; q?: string }> }) {
  const u = await getCurrentUser();
  if (u?.ruolo !== "AMMINISTRATORE") notFound();
  const p = await searchParams;
  const tipo = TIPI.find(([t]) => t === p.tipo)?.[0] ?? "DDT";
  const q = p.q?.trim();
  const where = { tipo, ...(q ? { OR: [{ numero: { contains: q } }, { clienteNome: { contains: q, mode: "insensitive" as const } }, { riferimento: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const [elenco, totale] = await Promise.all([
    prisma.documentoBC.findMany({ where, orderBy: [{ data: "desc" }, { numero: "desc" }], take: 200 }),
    prisma.documentoBC.count({ where }),
  ]);
  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl">
      <div>
        <Link href="/amministrazione" className="btn-indietro">← Amministrazione</Link>
        <h1 className="text-2xl font-bold text-neutral-900">📦 Chiusura annuale da BConsole</h1>
        <p className="text-sm text-neutral-600">Prima la prova a vuoto, poi il caricamento. Si può rilanciare: ciò che c&apos;è già non viene duplicato.</p>
      </div>
      <CaricaChiusura />
      <section className="bg-white border border-neutral-200 rounded-lg p-4 space-y-2 text-sm">
        <h2 className="font-bold">Archivio (sola lettura)</h2>
        <form className="flex flex-wrap gap-2">
          <select name="tipo" defaultValue={tipo} className="border border-neutral-300 rounded px-2 py-1">{TIPI.map(([t, n]) => <option key={t} value={t}>{n}</option>)}</select>
          <input name="q" defaultValue={q} placeholder="Numero, nome o riferimento" className="border border-neutral-300 rounded px-2 py-1" />
          <button className="btn-3d btn-3d-outline px-3 py-1">Cerca</button>
        </form>
        <p className="text-neutral-600">{totale} documenti{totale > elenco.length ? `, mostrati i primi ${elenco.length}` : ""}</p>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-left text-neutral-500"><th>Numero</th><th>Data</th><th>Nome</th><th>Riferimento</th><th>Stato</th><th className="text-right">Imponibile</th></tr></thead>
            <tbody>
              {elenco.map((d) => (
                <tr key={d.id} className="border-t border-neutral-100 align-top">
                  <td>{d.numero}</td>
                  <td>{d.data?.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}</td>
                  <td>{d.clienteId ? <Link href={`/clienti/${d.clienteId}`} className="text-blue-800 underline">{d.clienteNome}</Link> : d.clienteNome}</td>
                  <td>{d.riferimento}</td>
                  <td>{d.stato}</td>
                  <td className="text-right">{d.imponibile ? d.imponibile.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
