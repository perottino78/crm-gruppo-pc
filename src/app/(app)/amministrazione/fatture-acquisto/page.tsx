export const dynamic = "force-dynamic";

import Link from "next/link";
import CercaEOrdina from "@/components/CercaEOrdina";
import { leggiOrdine, ordina } from "@/lib/ricerca/ordinamento";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { aiDisponibile } from "@/lib/articoli/ai";
import { TIPI_DOCUMENTO } from "@/lib/fatture/fatturapa";
import { BRANDS } from "@/lib/brands";
import { creaFatturaManuale } from "@/app/fatture-actions";
import CaricaFattureXml from "@/components/fatture/CaricaFattureXml";
import LeggiFatturaAI from "@/components/fatture/LeggiFatturaAI";
import { numeroCommessa } from "@/lib/commesse";
import { METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { statoVendita as statoPagamentoFattura, STATI_ACQUISTO } from "@/lib/fatture/vendite";
import { residuoScadenza } from "@/lib/amministrazione/server";
import { oggiUtc } from "@/lib/amministrazione/filtri";

type P = { ordine?: string; stato?: string; fornitore?: string; q?: string; anno?: string; tipo?: string; pag?: string };
const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const dataIt = (d?: Date | null) => (d ? d.toLocaleDateString("it-IT") : "—");
const inp = "border border-neutral-300 rounded px-2 py-1.5 text-sm";
const STATI: Record<string, { nome: string; cls: string }> = {
  DA_VERIFICARE: { nome: "Da verificare", cls: "bg-amber-100 text-amber-900" },
  REGISTRATA: { nome: "Registrata", cls: "bg-green-100 text-green-900" },
  SOSTITUITA: { nome: "Proforma sostituita", cls: "bg-neutral-200 text-neutral-700" },
};

export default async function FattureAcquistoPage({ searchParams }: { searchParams: Promise<P> }) {
  const p = await searchParams;
  const anno = Number(p.anno) || new Date().getFullYear();
  const where: Prisma.FatturaAcquistoWhereInput = { data: { gte: new Date(`${anno}-01-01T00:00:00Z`), lt: new Date(`${anno + 1}-01-01T00:00:00Z`) } };
  if (p.stato && STATI[p.stato]) where.stato = p.stato;
  if (p.fornitore) where.fornitoreId = p.fornitore;
  if (p.tipo === "proforma") { where.tipoDocumento = "PROFORMA"; where.stato = p.stato && STATI[p.stato] ? p.stato : "REGISTRATA"; }
  if (p.q?.trim()) { const q = p.q.trim(); where.OR = [{ numero: { contains: q, mode: "insensitive" } }, { fornitoreNome: { contains: q, mode: "insensitive" } }, { righe: { some: { descrizione: { contains: q, mode: "insensitive" } } } }]; }
  const [fatture, fornitori, conteggi, commesse, proformeAperte, conti] = await Promise.all([
    prisma.fatturaAcquisto.findMany({ where, include: { righe: { select: { commessaId: true } }, bolle: { select: { id: true } } }, orderBy: [{ data: "desc" }, { createdAt: "desc" }], take: 400 }),
    prisma.soggetto.findMany({ where: { attivo: true, ruoli: { has: "FORNITORE" } }, orderBy: { ragioneSociale: "asc" }, select: { id: true, ragioneSociale: true } }),
    prisma.fatturaAcquisto.groupBy({ by: ["stato"], where: { data: where.data }, _count: true, _sum: { totale: true } }),
    prisma.commessa.findMany({ where: { stato: { notIn: ["ANNULLATA"] } }, select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } } }, orderBy: [{ anno: "desc" }, { numero: "desc" }], take: 1500 }),
    prisma.fatturaAcquisto.count({ where: { tipoDocumento: "PROFORMA", stato: "REGISTRATA" } }),
    prisma.contoFinanziario.findMany({ where: { attivo: true }, select: { nome: true }, orderBy: [{ ordine: "asc" }, { nome: "asc" }] }),
  ]);
  // pagamento delle fatture (come per le vendite): insolute = scadute e non pagate
  const scadAcq = fatture.length ? await prisma.scadenza.findMany({ where: { OR: fatture.map((f) => ({ chiaveImport: { startsWith: `FA:${f.id}:` } })) }, include: { abbinamenti: { select: { importo: true } } } }) : [];
  const oggi = oggiUtc();
  const conPag = fatture.map((f) => {
    const sc = scadAcq.filter((x) => x.chiaveImport?.startsWith(`FA:${f.id}:`)).map((x) => ({ ...x, residuo: x.stato === "ANNULLATA" ? 0 : residuoScadenza(x) }));
    const residuo = Math.round(sc.reduce((t, x) => t + x.residuo, 0) * 100) / 100;
    return { ...f, pag: f.stato === "SOSTITUITA" ? "SALDATA" : statoPagamentoFattura(f, sc, oggi), residuo };
  });
  const ordine = leggiOrdine(p.ordine);
  const visibili = ordina(p.pag === "da-pagare" ? conPag.filter((f) => ["APERTA", "PARZIALE", "SCADUTA"].includes(f.pag)) : p.pag ? conPag.filter((f) => f.pag === p.pag) : conPag, ordine, (f) => f.data, (f) => f.fornitoreNome);
  const nPag = (k: string) => conPag.filter((f) => f.pag === k).length;
  const daPagare = Math.round(conPag.filter((f) => ["APERTA", "PARZIALE", "SCADUTA"].includes(f.pag)).reduce((t, f) => t + f.residuo, 0) * 100) / 100;
  const insoluto = Math.round(conPag.filter((f) => f.pag === "SCADUTA").reduce((t, f) => t + f.residuo, 0) * 100) / 100;
  const c = (s: string) => conteggi.find((x) => x.stato === s);
  const qs = (x: Partial<P>) => `?${new URLSearchParams(Object.entries({ ...p, ...x }).filter(([, v]) => v) as [string, string][])}`;
  const pill = (a: boolean) => `px-2.5 py-1 rounded-full text-xs border ${a ? "bg-neutral-900 text-white border-neutral-900" : "bg-white border-neutral-300 text-neutral-700"}`;
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <section className="bg-white border border-neutral-200 rounded-lg p-4">
          <h2 className="font-bold mb-2">📥 Fatture elettroniche (XML, P7M, ZIP)</h2>
          <CaricaFattureXml />
        </section>
        <section className="bg-white border border-neutral-200 rounded-lg p-4 space-y-3">
          <h2 className="font-bold">📄 Fattura in PDF o cartacea</h2>
          <LeggiFatturaAI attiva={aiDisponibile()} />
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Inserisci a mano</summary>
            <form action={creaFatturaManuale} className="grid grid-cols-2 gap-2 mt-2">
              <label className="text-xs font-semibold col-span-2">Fornitore<select name="fornitoreId" className={`${inp} w-full`} defaultValue=""><option value="">— scegli —</option>{fornitori.map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale}</option>)}</select></label>
              <label className="text-xs font-semibold col-span-2">…oppure fornitore non in anagrafica<input name="fornitoreNome" className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Tipo<select name="tipoDocumento" className={`${inp} w-full`}><option value="TD01">Fattura</option><option value="PROFORMA">Proforma (si paga prima della fattura)</option><option value="TD04">Nota di credito</option><option value="SPESE">Fattura spese</option><option value="ENTRATA_MERCE">Entrata merce</option><option value="TD06">Parcella</option><option value="AVVISO_PARCELLA">Avviso di parcella</option></select></label>
              <label className="text-xs font-semibold">Società<select name="divisione" className={`${inp} w-full`} defaultValue="P&C">{BRANDS.map((b) => <option key={b.nome}>{b.nome}</option>)}</select></label>
              <label className="text-xs font-semibold">Numero<input name="numero" required className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Data<input type="date" name="data" required className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Imponibile €<input name="imponibile" required className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">IVA €<input name="iva" className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Totale € (vuoto = imponibile + IVA)<input name="totale" className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Scadenza pagamento<input type="date" name="scadenza" className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold">Modo di pagamento<select name="modoPagamento" className={`${inp} w-full`} defaultValue=""><option value="">—</option>{METODI_PAGAMENTO.filter((m) => !("soloIncassi" in m)).map((m) => <option key={m.chiave} value={m.chiave}>{m.nome}</option>)}</select></label>
              <label className="text-xs font-semibold">Banca<select name="bancaPrevista" className={`${inp} w-full`} defaultValue=""><option value="">—</option>{conti.map((c) => <option key={c.nome}>{c.nome}</option>)}</select></label>
              <label className="text-xs font-semibold col-span-2">Commessa / cliente (se è tutta per un lavoro): scrivi il nome del cliente o il numero
                <input name="commessa" list="elenco-commesse" placeholder="es. Rossi… oppure C2026-012" className={`${inp} w-full`} />
              </label>
              <datalist id="elenco-commesse">{commesse.map((x) => <option key={x.id} value={`${numeroCommessa(x)} · ${x.cliente.nome}`} />)}</datalist>
              <label className="text-xs font-semibold col-span-2">Note<input name="note" className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold col-span-2">PDF della fattura<input type="file" name="pdf" accept="application/pdf,image/*" className="block text-sm" /></label>
              <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5 col-span-2">Crea fattura da verificare</button>
            </form>
          </details>
        </section>
      </div>

      <div className="flex flex-wrap gap-1.5 items-center">
        <Link href={qs({ stato: undefined, tipo: undefined })} className={pill(!p.stato && !p.tipo)}>Tutte</Link>
        <Link href={qs({ tipo: "proforma", stato: undefined })} className={pill(p.tipo === "proforma")}>Proforma in attesa di fattura ({proformeAperte})</Link>
        {Object.entries(STATI).map(([k, s]) => <Link key={k} href={qs({ stato: k })} className={pill(p.stato === k)}>{s.nome} ({c(k)?._count ?? 0}{c(k)?._sum.totale ? ` · ${eur(c(k)!._sum.totale!)}` : ""})</Link>)}
      </div>
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="text-xs text-neutral-600">Pagamento:</span>
        <Link href={qs({ pag: undefined })} className={pill(!p.pag)}>Tutte ({conPag.length})</Link>
        <Link href={qs({ pag: "da-pagare" })} className={pill(p.pag === "da-pagare")}>Da pagare ({nPag("APERTA") + nPag("PARZIALE") + nPag("SCADUTA")} · {eur(daPagare)})</Link>
        <Link href={qs({ pag: "SCADUTA" })} className={pill(p.pag === "SCADUTA")}>Insolute ({nPag("SCADUTA")} · {eur(insoluto)})</Link>
        <Link href={qs({ pag: "PARZIALE" })} className={pill(p.pag === "PARZIALE")}>Pagate in parte ({nPag("PARZIALE")})</Link>
        <Link href={qs({ pag: "SALDATA" })} className={pill(p.pag === "SALDATA")}>Saldate ({nPag("SALDATA")})</Link>
      </div>
      <CercaEOrdina q={p.q} ordine={ordine} mantieni={{ stato: p.stato, tipo: p.tipo, pag: p.pag, fornitore: p.fornitore, anno: p.anno }} segnaposto="Numero, fornitore, descrizione…" />
      <form className="flex flex-wrap gap-2 items-end">
        {p.stato && <input type="hidden" name="stato" value={p.stato} />}
        {p.tipo && <input type="hidden" name="tipo" value={p.tipo} />}
        {p.pag && <input type="hidden" name="pag" value={p.pag} />}
        {p.q && <input type="hidden" name="q" value={p.q} />}
        {p.ordine && <input type="hidden" name="ordine" value={p.ordine} />}
        <select name="fornitore" defaultValue={p.fornitore ?? ""} className={inp}><option value="">Tutti i fornitori</option>{fornitori.map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale}</option>)}</select>
        <select name="anno" defaultValue={String(anno)} className={inp}>{[0, 1, 2].map((i) => <option key={i}>{new Date().getFullYear() - i}</option>)}</select>
        <button className="btn-3d btn-3d-dark text-sm px-3 py-1.5">Filtra</button>
      </form>

      <div className="bg-white border border-neutral-200 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200 bg-neutral-50"><th className="p-2">Data</th><th>Numero</th><th>Fornitore</th><th>Società</th><th className="text-right">Imponibile</th><th className="text-right">Totale</th><th>Centro di costo</th><th>Collegamenti</th><th>Stato</th><th>Pagamento</th></tr></thead>
          <tbody>
            {visibili.map((f) => {
              const s = STATI[f.stato] ?? { nome: f.stato, cls: "bg-neutral-100" };
              const comm = new Set(f.righe.map((r) => r.commessaId).filter(Boolean)).size;
              const senza = f.righe.filter((r) => !r.commessaId).length;
              return (
                <tr key={f.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="p-2 whitespace-nowrap">{dataIt(f.data)}</td>
                  <td><Link href={`/amministrazione/fatture-acquisto/${f.id}`} className="text-blue-800 underline font-semibold">{f.numero}</Link>{f.tipoDocumento !== "TD01" ? <span className="block text-[11px] text-neutral-500">{TIPI_DOCUMENTO[f.tipoDocumento] ?? f.tipoDocumento}</span> : null}</td>
                  <td>{f.fornitoreNome}{!f.fornitoreId && <span className="block text-[11px] text-amber-800">non in anagrafica</span>}</td>
                  <td className="text-xs">{f.divisione ?? "—"}</td>
                  <td className="text-right">{eur(f.imponibile)}</td>
                  <td className="text-right font-semibold">{eur(f.totale)}</td>
                  <td className="text-xs">{f.centroCosto ?? "—"}</td>
                  <td className="text-xs">{comm ? `${comm} commess${comm === 1 ? "a" : "e"}` : ""}{senza && comm ? ` · ${senza} righe libere` : ""}{f.bolle.length ? ` · ${f.bolle.length} bolle` : ""}{f.origine === "XML" ? " · XML" : ""}</td>
                  <td><span className={`text-xs px-2 py-0.5 rounded-full ${s.cls}`}>{s.nome}</span></td>
                  <td className="whitespace-nowrap">{f.stato === "REGISTRATA" || f.stato === "DA_VERIFICARE" || f.stato === "SOSTITUITA" ? <span className={`text-xs px-2 py-0.5 rounded-full ${STATI_ACQUISTO[f.pag]?.cls ?? ""}`}>{STATI_ACQUISTO[f.pag]?.nome ?? f.pag}</span> : null}{["APERTA", "PARZIALE", "SCADUTA"].includes(f.pag) && f.residuo > 0 ? <span className="block text-[11px] text-neutral-600">da pagare {eur(f.residuo)}</span> : null}</td>
                </tr>
              );
            })}
            {visibili.length === 0 && <tr><td colSpan={10} className="p-4 text-center text-neutral-500">Nessuna fattura d&apos;acquisto.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
