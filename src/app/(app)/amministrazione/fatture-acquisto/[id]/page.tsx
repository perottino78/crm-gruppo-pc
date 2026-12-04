export const dynamic = "force-dynamic";

import { salvaCentroCostoFattura } from "@/app/fatture-actions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TIPI_DOCUMENTO } from "@/lib/fatture/fatturapa";
import { ratePagamento, proformeAperte } from "@/lib/fatture/server";
import { residuoScadenza } from "@/lib/amministrazione/server";
import { STATI_BCONSOLE } from "@/lib/amministrazione/costanti";
import { impostaStatoScadenza } from "@/app/amministrazione-actions";
import RegistraPagamento from "@/components/amministrazione/RegistraPagamento";
import { numeroBolla, statoBolla } from "@/lib/magazzino/calcoli";
import { numeroCommessa } from "@/lib/commesse";
import { BRANDS } from "@/lib/brands";
import {
  salvaTestataFattura, salvaRigheFattura, aggiungiRigaFattura, togliRigaFattura, collegaBolle, abbinaFattura,
  registraFatturaAcquisto, riapriFatturaAcquisto, eliminaFatturaAcquisto, collegaProforma, scollegaProforma, assegnaCommessaATutte,
  modificaTipoFattura, aggiungiCorrelazioneFattura, togliCorrelazioneFattura,
} from "@/app/fatture-actions";
import Documenti from "@/components/documenti/Documenti";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const dataIt = (d?: Date | null) => (d ? d.toLocaleDateString("it-IT") : "—");
const iso = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const inp = "border border-neutral-300 rounded px-2 py-1 text-sm";

export default async function FatturaAcquistoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; errore?: string }> }) {
  const { id } = await params;
  const msg = await searchParams;
  const f = await prisma.fatturaAcquisto.findUnique({ where: { id }, include: { correlazioni: { orderBy: { createdAt: "asc" } }, righe: { orderBy: { posizione: "asc" } }, bolle: { include: { righe: { select: { rigaOrdineId: true } } } } } });
  if (!f) notFound();
  const modificabile = f.stato === "DA_VERIFICARE";
  const unAnnoFa = new Date(f.data); unAnnoFa.setUTCFullYear(unAnnoFa.getUTCFullYear() - 1);
  const [fornitori, commesse, bolleForn, righeOrdine, scadenze, forn] = await Promise.all([
    modificabile ? prisma.soggetto.findMany({ where: { attivo: true, ruoli: { has: "FORNITORE" } }, orderBy: { ragioneSociale: "asc" }, select: { id: true, ragioneSociale: true } }) : Promise.resolve([]),
    prisma.commessa.findMany({ where: { OR: [{ stato: { notIn: ["ANNULLATA"] }, createdAt: { gte: unAnnoFa } }, { id: { in: f.righe.map((r) => r.commessaId).filter(Boolean) as string[] } }] }, select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } } }, orderBy: [{ anno: "desc" }, { numero: "desc" }], take: 400 }),
    f.fornitoreId ? prisma.bollaEntrata.findMany({ where: { fornitoreId: f.fornitoreId, OR: [{ stato: "DA_FATTURARE" }, { fatturaAcquistoId: f.id }] }, orderBy: [{ anno: "desc" }, { numero: "desc" }], take: 60 }) : Promise.resolve([]),
    f.fornitoreId ? prisma.rigaOrdine.findMany({ where: { OR: [{ ordineFornitore: { fornitoreId: f.fornitoreId, dataOrdine: { gte: unAnnoFa } } }, { id: { in: f.righe.map((r) => r.rigaOrdineId).filter(Boolean) as string[] } }] }, include: { ordineFornitore: { select: { numero: true, anno: true } } }, orderBy: { createdAt: "desc" }, take: 500 }) : Promise.resolve([]),
    prisma.scadenza.findMany({ where: { chiaveImport: { startsWith: `FA:${f.id}:` } }, orderBy: { dataScadenza: "asc" }, include: { abbinamenti: { include: { movimento: { select: { id: true, data: true, metodo: true, origine: true, confermatoIl: true, daConfermare: true, conto: { select: { nome: true } } } } } } } }),
    f.fornitoreId ? prisma.soggetto.findUnique({ where: { id: f.fornitoreId }, select: { giorniPagamento: true, centroCosto: true } }) : Promise.resolve(null),
  ]);
  const ordiniForn = f.fornitoreId ? await prisma.ordineFornitore.findMany({ where: { fornitoreId: f.fornitoreId, stato: { not: "ANNULLATO" } }, select: { id: true, numero: true, anno: true, dataOrdine: true, commessa: { select: { cliente: { select: { nome: true } } } } }, orderBy: { dataOrdine: "desc" }, take: 80 }) : [];
  const centriNoti = [...new Set([...(await prisma.soggetto.findMany({ where: { centroCosto: { not: null } }, select: { centroCosto: true }, distinct: ["centroCosto"] })).map((x) => x.centroCosto!), ...(await prisma.fatturaAcquisto.findMany({ where: { centroCosto: { not: null } }, select: { centroCosto: true }, distinct: ["centroCosto"] })).map((x) => x.centroCosto!)])].sort();
  const fileFattura = await prisma.documento.findMany({ where: { entita: "FATTURA_ACQUISTO", entitaId: f.id }, select: { id: true, nome: true, mime: true }, orderBy: [{ cartella: "asc" }, { createdAt: "asc" }] });
  const proforma = f.tipoDocumento === "PROFORMA";
  const [conti, proformaCollegata, candidateProforma, sostituitaDa] = await Promise.all([
    prisma.contoFinanziario.findMany({ where: { attivo: true }, select: { id: true, nome: true, tipo: true }, orderBy: [{ ordine: "asc" }, { nome: "asc" }] }),
    f.proformaId ? prisma.fatturaAcquisto.findUnique({ where: { id: f.proformaId } }) : Promise.resolve(null),
    !proforma && !f.proformaId ? proformeAperte(f) : Promise.resolve([]),
    proforma ? prisma.fatturaAcquisto.findFirst({ where: { proformaId: f.id }, select: { id: true, numero: true, data: true } }) : Promise.resolve(null),
  ]);
  // la banca prevista in fattura viene proposta per prima
  const contiOrdinati = [...conti].sort((a, b) => (a.nome === f.bancaPrevista ? -1 : b.nome === f.bancaPrevista ? 1 : 0));
  const pagatoDi = async (pid: string) => (await prisma.scadenza.findMany({ where: { chiaveImport: { startsWith: `FA:${pid}:` } }, include: { abbinamenti: true } })).reduce((t, s) => t + s.importo - residuoScadenza(s), 0);
  const pagatoProforme = new Map(await Promise.all(candidateProforma.map(async (x) => [x.id, await pagatoDi(x.id)] as const)));
  const collegate = new Set(f.bolle.map((b) => b.id));
  const rate = ratePagamento(f, forn?.giorniPagamento ?? null);
  const senzaCommessa = f.righe.filter((r) => !r.commessaId);
  const totRighe = f.righe.reduce((t, r) => t + r.importo, 0);
  // pagamenti già fatti sugli ordini di questo fornitore (acconti e saldi prima della spedizione, Ugo 2/12/2026): non vanno pagati di nuovo con la fattura
  const rateOrdini = f.fornitoreId ? await prisma.scadenza.findMany({ where: { tipo: "PAGAMENTO", soggettoId: f.fornitoreId, ordineFornitoreId: { not: null }, stato: { not: "ANNULLATA" } }, select: { importo: true, pagatoManuale: true, abbinamenti: { select: { importo: true } }, numeroDocumento: true, descrizione: true, ordineFornitoreId: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 60 }) : [];
  const giaPagatiOrdini = rateOrdini.map((r) => ({ ...r, pagato: Math.round((r.pagatoManuale + r.abbinamenti.reduce((t, a) => t + a.importo, 0)) * 100) / 100 })).filter((r) => r.pagato > 0);
  const etichettaRiga = (r: (typeof righeOrdine)[number]) => `${r.ordineFornitore ? `ord. ${r.ordineFornitore.numero}/${r.ordineFornitore.anno} · ` : ""}${r.codiceFornitore ? r.codiceFornitore + " " : ""}${r.descrizione}`.slice(0, 90);

  return (
    <div className="space-y-4">
      {msg.ok && <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {msg.ok}</p>}
      {msg.errore && <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{msg.errore}</p>}
      {giaPagatiOrdini.length > 0 && (
        <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <b>⚠️ A questo fornitore sono già stati pagati degli anticipi sugli ordini</b> (non pagarli di nuovo con questa fattura: riduci o chiudi le sue rate):
          <ul className="ml-5 list-disc text-xs">{giaPagatiOrdini.slice(0, 8).map((r, i) => <li key={i}>{r.numeroDocumento ?? "Ordine"} · {r.descrizione}: pagati <b>{r.pagato.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</b>{r.ordineFornitoreId && <> · <Link href={`/amministrazione/pagamenti-fornitori/${r.ordineFornitoreId}`} className="underline">vedi</Link></>}</li>)}</ul>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/amministrazione/fatture-acquisto" className="btn-indietro">← Fatture d&apos;acquisto</Link>
          <h2 className="text-xl font-bold text-neutral-900">{TIPI_DOCUMENTO[f.tipoDocumento] ?? "Fattura"} {f.tipoDocumento === "SPESE" ? `${f.numero}/${f.data.getUTCFullYear()}` : `n. ${f.numero}`} del {dataIt(f.data)}</h2>
          {f.numeroFornitore && <p className="text-xs text-neutral-600">N. fattura del fornitore: <b>{f.numeroFornitore}</b></p>}
          <p className="text-sm text-neutral-700"><b>{f.fornitoreNome}</b>{f.partitaIva ? ` · P.IVA ${f.partitaIva}` : ""} · {f.divisione ?? "società non indicata"} · {f.origine === "XML" ? "fattura elettronica" : f.origine === "PDF" ? "da PDF" : f.origine === "BCONSOLE" ? "importata da BConsole" : "inserita a mano"}</p>
          {(f.riferimentiOrdine || f.riferimentiDdt) && <p className="text-xs text-neutral-600">{f.riferimentiOrdine ? `Ordini citati: ${f.riferimentiOrdine}` : ""}{f.riferimentiOrdine && f.riferimentiDdt ? " · " : ""}{f.riferimentiDdt ? `DDT citati: ${f.riferimentiDdt}` : ""}</p>}
          {!f.fornitoreId && <p className="text-xs text-amber-800">Fornitore non trovato in anagrafica: sceglilo qui sotto per collegare bolle e ordini.</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {fileFattura.map((d) => (
              <a key={d.id} href={`/api/documenti/${d.id}`} target="_blank" rel="noopener" className="btn-3d btn-3d-outline px-3 py-1 text-xs">
                {/pdf/i.test(d.mime) ? "📄 Apri il PDF" : /xml/i.test(d.mime) ? "🧾 Fattura elettronica (XML)" : `📎 ${d.nome}`}
              </a>
            ))}
            {!fileFattura.length && <span className="text-xs text-neutral-500">Nessun file della fattura: caricalo in fondo alla pagina («Documenti della fattura»).</span>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold">{eur(f.totale)}</p>
          <p className="text-xs text-neutral-600">imponibile {eur(f.imponibile)} · IVA {eur(f.iva)}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full ${modificabile ? "bg-amber-100 text-amber-900" : f.stato === "SOSTITUITA" ? "bg-neutral-200 text-neutral-700" : "bg-green-100 text-green-900"}`}>{modificabile ? "Da verificare" : f.stato === "SOSTITUITA" ? "Proforma sostituita dalla fattura" : `Registrata il ${dataIt(f.registrataIl)} da ${f.registrataDaNome ?? ""}`}</span>
        </div>
      </div>

      <details className="bg-white border border-neutral-200 rounded-lg p-3" open={!!msg.errore || undefined}>
        <summary className="cursor-pointer font-semibold text-sm">✏️ Modifica (tipo di documento e numero)</summary>
        {modificabile ? (
          <form action={modificaTipoFattura} className="mt-2 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={f.id} />
            <label className="text-xs font-semibold">Tipo
              <select name="tipoDocumento" defaultValue={f.tipoDocumento} className={`${inp} block w-56`}>
                <option value="PROFORMA">Fattura proforma</option>
                <option value="TD01">Fattura</option>
                <option value="TD04">TD04 — Nota di accredito</option>
                <option value="SPESE">Fattura spese</option>
                <option value="ENTRATA_MERCE">Entrata merce</option>
                <option value="TD06">TD06 — Parcella</option>
                <option value="AVVISO_PARCELLA">Avviso di parcella</option>
              </select>
            </label>
            <label className="text-xs font-semibold">Numero
              <input name="numero" defaultValue={f.numero} className={`${inp} block w-28`} />
            </label>
            <label className="text-xs font-semibold">N. fattura del fornitore
              <input name="numeroFornitore" defaultValue={f.numeroFornitore ?? ""} className={`${inp} block w-44`} />
            </label>
            <button className="btn-3d btn-3d-blue text-xs px-3 py-1.5">Salva</button>
            <p className="w-full text-[11px] text-neutral-500">Scegliendo «Fattura spese» il numero viene dato da solo, in progressivo dell&apos;anno (es. 1739/{f.data.getUTCFullYear()}); il numero scritto dal fornitore resta nel suo campo. Dopo il salvataggio puoi registrare la fattura.</p>
          </form>
        ) : <p className="mt-2 text-xs text-neutral-600">La fattura è registrata: per cambiare tipo o numero premi prima «Riapri per correggere» in fondo alla pagina (se ci sono pagamenti, toglili dalla Prima nota).</p>}
      </details>

      <section className="bg-white border border-neutral-200 rounded-lg p-3">
        <h3 className="font-bold text-sm mb-1">🔗 Correlazioni</h3>
        {f.correlazioni.length === 0 && <p className="text-xs text-neutral-500">Nessun documento collegato. Collega la fattura all&apos;ordine del fornitore e al progetto del cliente.</p>}
        <ul className="space-y-1 mb-2">
          {f.correlazioni.map((c) => (
            <li key={c.id} className="flex items-center gap-2 text-sm">
              <Link href={c.tipo === "PROGETTO" ? `/commesse/${c.riferimentoId}` : `/ordini-fornitori/${c.riferimentoId}`} className="underline text-blue-800">{c.descrizione}</Link>
              <form action={togliCorrelazioneFattura}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-red-700 underline">togli</button></form>
            </li>
          ))}
        </ul>
        <details>
          <summary className="cursor-pointer text-xs font-semibold text-blue-800">➕ Nuova correlazione</summary>
          <div className="grid md:grid-cols-2 gap-3 mt-2">
            <form action={aggiungiCorrelazioneFattura} className="flex flex-wrap items-end gap-2 border border-neutral-200 rounded p-2">
              <input type="hidden" name="id" value={f.id} /><input type="hidden" name="tipo" value="ORDINE_FORNITORE" />
              <label className="text-xs font-semibold flex-1 min-w-48">Ordine fornitore
                <select name="riferimentoId" required defaultValue="" className={`${inp} block w-full`}>
                  <option value="" disabled>{f.fornitoreId ? "Scegli l'ordine…" : "Collega prima il fornitore"}</option>
                  {ordiniForn.map((o) => <option key={o.id} value={o.id}>{o.numero}/{o.anno} · {dataIt(o.dataOrdine)}{o.commessa ? ` · ${o.commessa.cliente.nome}` : ""}</option>)}
                </select>
              </label>
              <button className="btn-3d btn-3d-purple text-xs px-3 py-1.5" disabled={!f.fornitoreId}>Collega</button>
            </form>
            <form action={aggiungiCorrelazioneFattura} className="flex flex-wrap items-end gap-2 border border-neutral-200 rounded p-2">
              <input type="hidden" name="id" value={f.id} /><input type="hidden" name="tipo" value="PROGETTO" />
              <label className="text-xs font-semibold flex-1 min-w-48">Progetto del cliente
                <select name="riferimentoId" required defaultValue="" className={`${inp} block w-full`}>
                  <option value="" disabled>Scegli il progetto…</option>
                  {commesse.map((c) => <option key={c.id} value={c.id}>{numeroCommessa(c)} · {c.cliente.nome}</option>)}
                </select>
              </label>
              <button className="btn-3d btn-3d-purple text-xs px-3 py-1.5">Collega</button>
            </form>
          </div>
          <p className="text-[11px] text-neutral-500 mt-1">Collegando un progetto a una fattura ancora da registrare, le righe senza progetto vanno su quel progetto e alla registrazione i costi arrivano alla commessa.</p>
        </details>
      </section>

      <section className="bg-white border border-neutral-200 rounded-lg p-3">
        <form action={salvaCentroCostoFattura} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={f.id} />
          <label className="text-xs font-semibold">Centro di costo
            <input name="centroCosto" list="centri-costo" defaultValue={f.centroCosto ?? ""} placeholder="es. Serramenti, Fotovoltaico, Generale" className={`${inp} block w-64`} />
          </label>
          <datalist id="centri-costo">{centriNoti.map((c) => <option key={c} value={c} />)}</datalist>
          {f.fornitoreId && <label className="flex items-center gap-1.5 text-xs text-neutral-700"><input type="checkbox" name="alFornitore" defaultChecked={!forn?.centroCosto} /> usalo sempre per questo fornitore{forn?.centroCosto ? ` (ora: ${forn.centroCosto})` : ""}</label>}
          <button className="btn-3d btn-3d-blue text-xs px-3 py-1.5">Salva</button>
        </form>
      </section>
      {proforma && (
        <section className="bg-sky-50 border border-sky-200 rounded-lg p-3 text-sm">
          {sostituitaDa ? <>📄 Sostituita dalla <Link href={`/amministrazione/fatture-acquisto/${sostituitaDa.id}`} className="underline font-semibold">fattura {sostituitaDa.numero} del {dataIt(sostituitaDa.data)}</Link>: i pagamenti sono passati lì.</>
            : <>⏳ Proforma: si registra e si paga come una fattura. Quando arriva la fattura definitiva, aprila e collegala a questa proforma: i pagamenti passano sulla fattura e il costo non viene contato due volte.</>}
        </section>
      )}
      {!proforma && proformaCollegata && (
        <section className="bg-sky-50 border border-sky-200 rounded-lg p-3 text-sm flex flex-wrap items-center gap-2">
          📄 Sostituisce la <Link href={`/amministrazione/fatture-acquisto/${proformaCollegata.id}`} className="underline font-semibold">proforma {proformaCollegata.numero} del {dataIt(proformaCollegata.data)}</Link> ({eur(proformaCollegata.totale)})
          {proformaCollegata.stato === "SOSTITUITA" ? <span className="text-green-800">· pagamenti spostati sulla fattura</span> : <span className="text-neutral-600">· i pagamenti passano alla registrazione</span>}
          {proformaCollegata.stato !== "SOSTITUITA" && <form action={scollegaProforma}><input type="hidden" name="id" value={f.id} /><button className="text-xs underline text-red-700">scollega</button></form>}
        </section>
      )}
      {candidateProforma.length > 0 && (
        <section className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-sm space-y-1">
          <p className="font-semibold">Questo fornitore ha proforma in attesa della fattura definitiva: è una di queste?</p>
          {candidateProforma.map((x) => {
            const vicino = Math.abs(Math.abs(x.totale) - Math.abs(f.totale)) <= Math.max(1, Math.abs(f.totale) * 0.01);
            return (
              <form key={x.id} action={collegaProforma} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={f.id} /><input type="hidden" name="proformaId" value={x.id} />
                <span>Proforma <Link href={`/amministrazione/fatture-acquisto/${x.id}`} className="underline">{x.numero}</Link> del {dataIt(x.data)} · {eur(x.totale)} · pagati {eur(pagatoProforme.get(x.id) ?? 0)}{vicino && <b className="text-green-800"> · stesso importo</b>}</span>
                <button className="btn-3d btn-3d-blue text-[11px] px-2 py-1">Questa fattura sostituisce la proforma</button>
              </form>
            );
          })}
        </section>
      )}

      {modificabile && (
        <form action={salvaTestataFattura} className="bg-white border border-neutral-200 rounded-lg p-3 grid md:grid-cols-6 gap-2 items-end">
          <input type="hidden" name="id" value={f.id} />
          <label className="text-xs font-semibold md:col-span-2">Fornitore in anagrafica<select name="fornitoreId" defaultValue={f.fornitoreId ?? ""} className={`${inp} w-full`}><option value="">— {f.fornitoreNome} —</option>{fornitori.map((x) => <option key={x.id} value={x.id}>{x.ragioneSociale}</option>)}</select></label>
          <label className="text-xs font-semibold">Società<select name="divisione" defaultValue={f.divisione ?? ""} className={`${inp} w-full`}><option value="">—</option>{BRANDS.map((b) => <option key={b.nome}>{b.nome}</option>)}</select></label>
          {f.origine !== "XML" && <>
            <label className="text-xs font-semibold">Numero<input name="numero" defaultValue={f.numero} className={`${inp} w-full`} /></label>
            <label className="text-xs font-semibold">Data<input type="date" name="data" defaultValue={iso(f.data)} className={`${inp} w-full`} /></label>
            <label className="text-xs font-semibold">Imponibile<input name="imponibile" defaultValue={String(f.imponibile).replace(".", ",")} className={`${inp} w-full`} /></label>
            <label className="text-xs font-semibold">IVA<input name="iva" defaultValue={String(f.iva).replace(".", ",")} className={`${inp} w-full`} /></label>
            <label className="text-xs font-semibold">Totale<input name="totale" defaultValue={String(f.totale).replace(".", ",")} className={`${inp} w-full`} /></label>
          </>}
          <label className="text-xs font-semibold">Scadenza (una rata)<input type="date" name="scadenza" className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold md:col-span-3">Note<input name="note" defaultValue={f.note ?? ""} className={`${inp} w-full`} /></label>
          <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5">Salva</button>
        </form>
      )}

      {modificabile && (
        <form action={assegnaCommessaATutte} className="bg-white border border-neutral-200 rounded-lg p-3 flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={f.id} />
          <label className="text-xs font-semibold flex-1 min-w-64">Materiale per un cliente? Metti tutta la fattura sulla sua commessa (scrivi il nome del cliente o il numero)
            <input name="commessa" list="commesse-fattura" placeholder="es. Rossi… oppure C2026-012" className={`${inp} w-full`} />
          </label>
          <datalist id="commesse-fattura">{commesse.map((c) => <option key={c.id} value={`${numeroCommessa(c)} · ${c.cliente.nome}`} />)}</datalist>
          <button className="btn-3d btn-3d-purple text-sm px-3 py-1.5">Assegna a tutte le righe</button>
          <span className="text-[11px] text-neutral-500 w-full">Così la spesa del materiale entra nei costi reali della commessa. Le righe già abbinate a un ordine restano come sono; per dividere su più commesse usa la tabella qui sotto.</span>
        </form>
      )}

      {(bolleForn.length > 0 || f.bolle.length > 0) && (
        <section className="bg-white border border-neutral-200 rounded-lg p-4">
          <h3 className="font-bold mb-1">Bolle collegate</h3>
          {modificabile ? (
            <form action={collegaBolle}>
              <input type="hidden" name="id" value={f.id} />
              <div className="grid md:grid-cols-2 gap-1">
                {bolleForn.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="bolla" value={b.id} defaultChecked={collegate.has(b.id)} />
                    Bolla {numeroBolla(b)}{b.numeroDdt ? ` · DDT ${b.numeroDdt}` : ""} del {dataIt(b.dataDdt ?? b.dataArrivo)}
                    {f.riferimentiDdt && b.numeroDdt && f.riferimentiDdt.includes(b.numeroDdt) ? <span className="text-xs text-green-800">(citata in fattura)</span> : null}</label>
                ))}
              </div>
              <button className="btn-3d btn-3d-purple text-sm px-3 py-1.5 mt-2">Collega e abbina le righe</button>
            </form>
          ) : (
            <ul className="text-sm">{f.bolle.map((b) => <li key={b.id}><Link href={`/magazzino/bolle/${b.id}`} className="underline">Bolla {numeroBolla(b)}{b.numeroDdt ? ` · DDT ${b.numeroDdt}` : ""}</Link> <span className="text-xs" style={{ color: statoBolla(b.stato).colore }}>{statoBolla(b.stato).nome}</span></li>)}</ul>
          )}
        </section>
      )}

      <section className="bg-white border border-neutral-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-bold">Righe e ripartizione sulle commesse ({f.righe.length})</h3>
          {modificabile && <form action={abbinaFattura}><input type="hidden" name="id" value={f.id} /><button className="text-xs text-blue-800 underline">Abbina automaticamente agli ordini</button></form>}
        </div>
        <form action={salvaRigheFattura}>
          <input type="hidden" name="id" value={f.id} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200"><th className="py-1">Descrizione</th><th className="text-right">Q.tà</th><th className="text-right">Importo</th><th>Commessa</th><th>Riga d&apos;ordine (costo reale)</th><th></th></tr></thead>
              <tbody>
                {f.righe.map((r) => (
                  <tr key={r.id} className="border-b border-neutral-100 align-top">
                    <td className="py-1.5">{modificabile && f.origine !== "XML" ? <input name={`descr_${r.id}`} defaultValue={r.descrizione} className={`${inp} w-full`} /> : <>{r.codice ? <b className="text-xs">{r.codice} </b> : null}{r.descrizione}</>}</td>
                    <td className="text-right text-xs whitespace-nowrap">{r.quantita !== null ? `${String(r.quantita).replace(".", ",")} ${r.um ?? ""}` : ""}</td>
                    <td className="text-right whitespace-nowrap">{modificabile && f.origine !== "XML" ? <input name={`importo_${r.id}`} defaultValue={String(r.importo).replace(".", ",")} className={`${inp} w-24 text-right`} /> : eur(r.importo)}</td>
                    <td>{modificabile ? (
                      <select name={`commessa_${r.id}`} defaultValue={r.commessaId ?? ""} className={`${inp} w-52`}><option value="">— spese generali —</option>{commesse.map((c) => <option key={c.id} value={c.id}>{numeroCommessa(c)} {c.cliente.nome}</option>)}</select>
                    ) : (() => { const c = commesse.find((x) => x.id === r.commessaId); return c ? <Link href={`/commesse/${c.id}`} className="underline text-xs">{numeroCommessa(c)} {c.cliente.nome}</Link> : <span className="text-xs text-neutral-500">spese generali</span>; })()}</td>
                    <td>{modificabile ? (
                      <select name={`riga_${r.id}`} defaultValue={r.rigaOrdineId ?? ""} className={`${inp} w-72`}><option value="">—</option>{righeOrdine.map((x) => <option key={x.id} value={x.id}>{etichettaRiga(x)}</option>)}</select>
                    ) : <span className="text-xs">{(() => { const x = righeOrdine.find((y) => y.id === r.rigaOrdineId); return x ? etichettaRiga(x) : "—"; })()}</span>}</td>
                    <td>{modificabile && f.origine !== "XML" && f.righe.length > 1 && <button name="rigaId" value={r.id} formAction={togliRigaFattura} className="text-xs text-red-700 underline">togli</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {Math.abs(totRighe - f.imponibile) > 0.05 && <p className="text-xs text-amber-800 mt-1">Le righe sommano {eur(totRighe)}, l&apos;imponibile è {eur(f.imponibile)}{f.origine === "XML" ? " (sconti o arrotondamenti in fattura)" : ": aggiungi o correggi le righe"}.</p>}
          {modificabile && <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5 mt-2">Salva ripartizione</button>}
        </form>
        {modificabile && f.origine !== "XML" && (
          <form action={aggiungiRigaFattura} className="flex flex-wrap gap-2 items-end mt-3 border-t border-neutral-200 pt-3">
            <input type="hidden" name="id" value={f.id} />
            <span className="text-xs font-bold w-full">+ Dividi su più commesse: aggiungi una riga</span>
            <input name="descrizione" placeholder="Descrizione" className={`${inp} flex-1 min-w-48`} />
            <input name="importo" placeholder="Importo €" required className={`${inp} w-28`} />
            <select name="commessaId" defaultValue="" className={`${inp} w-52`}><option value="">— spese generali —</option>{commesse.map((c) => <option key={c.id} value={c.id}>{numeroCommessa(c)} {c.cliente.nome}</option>)}</select>
            <button className="btn-3d btn-3d-purple text-[11px] px-2 py-1">Aggiungi</button>
          </form>
        )}
      </section>

      <section className="bg-white border border-neutral-200 rounded-lg p-4">
        <h3 className="font-bold mb-1">Pagamento</h3>
        {scadenze.length ? (
          <div className="space-y-3">{scadenze.map((s) => (
            <div key={s.id} className="border-t border-neutral-100 pt-2 first:border-0 first:pt-0">
              <p className="text-sm">{dataIt(s.dataScadenza)} · {eur(s.importo)} · {s.descrizione} <span className="text-xs text-neutral-600">({s.stato === "PAGATA" ? "saldata" : s.stato === "PARZIALE" ? "pagata in parte" : s.stato.toLowerCase()})</span></p>
              {(s.pagatoManuale > 0 || s.pagataIl) && (
                <p className="mt-1 rounded border border-green-200 bg-green-50 px-2 py-1 text-xs text-green-900">
                  ✓ {s.pagataIl ? `Pagata il ${dataIt(s.pagataIl)}` : "Pagata"}{s.pagatoManuale > 0 ? ` · ${eur(s.pagatoManuale)}` : ""}
                  {s.metodoPagamento ? ` · ${s.metodoPagamento}` : ""}{s.bancaPagamento ? ` · banca: ${s.bancaPagamento}` : ""}
                  {!s.pagataIl && !s.metodoPagamento && s.note ? ` · ${s.note}` : ""}
                </p>
              )}
              {s.statoEtichetta && <p className="text-xs font-bold text-purple-800">Stato: {s.statoEtichetta}</p>}
              <form action={impostaStatoScadenza} className="mt-1 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={s.id} />
                <label className="text-[11px] font-semibold">Stato (come in BConsole)
                  <select name="stato" defaultValue={s.statoEtichetta ?? (s.stato === "PAGATA" ? "Saldata" : s.stato === "PARZIALE" ? "Saldata parzialmente" : s.stato === "ANNULLATA" ? "Stornata" : "Aperta")} className={`${inp} block w-56`}>
                    {STATI_BCONSOLE.map((x) => <option key={x.nome}>{x.nome}</option>)}
                  </select>
                </label>
                <button className="btn-3d btn-3d-purple text-xs px-3 py-1.5">Cambia stato</button>
                <span className="text-[10px] text-neutral-500 w-full">Saldata, Chiusa, Compensata chiudono la rata; Stornata la annulla (solo senza pagamenti); «Aperta» la riapre. Insoluta, Anticipata… sono solo etichette.</span>
              </form>
              {s.stato !== "ANNULLATA" && <RegistraPagamento conti={contiOrdinati} ritorno={`/amministrazione/fatture-acquisto/${f.id}`} metodoSuggerito={f.modoPagamento}
                scadenza={{ id: s.id, tipo: s.tipo, residuo: residuoScadenza(s), ritenuta: s.ritenuta, pagamenti: s.abbinamenti.map((a) => ({ abbinamentoId: a.id, importo: a.importo, movimento: a.movimento })) }} />}
            </div>
          ))}</div>
        ) : f.totale < 0 ? <p className="text-sm text-neutral-600">Nota di credito: riduce il debito verso il fornitore, nessuna scadenza.</p> : (
          <ul className="text-sm text-neutral-700">{rate.map((r, i) => <li key={i}>{dataIt(r.data)} · {eur(r.importo)}{r.modalita ? ` · ${r.modalita}` : ""} <span className="text-xs text-neutral-500">(entra nello scadenzario alla registrazione)</span></li>)}</ul>
        )}
        <Link href="/amministrazione/scadenzario" className="text-xs underline">Apri lo scadenzario</Link>
      </section>

      {modificabile ? (
        <section className="bg-green-50 border border-green-300 rounded-lg p-4 flex flex-wrap items-center gap-3">
          <form action={registraFatturaAcquisto}><input type="hidden" name="id" value={f.id} /><button className="btn-3d btn-3d-green text-sm px-4 py-2">Registra la fattura</button></form>
          <span className="text-sm text-neutral-700">Mette i costi reali sulle commesse{senzaCommessa.length ? ` (${senzaCommessa.length} righe restano spese generali)` : ""}, segna le bolle come fatturate e crea le scadenze di pagamento.</span>
          <form action={eliminaFatturaAcquisto} className="ml-auto"><input type="hidden" name="id" value={f.id} /><button className="text-xs text-red-700 underline">elimina (caricata per errore)</button></form>
        </section>
      ) : (
        <form action={riapriFatturaAcquisto} className="flex items-center gap-2"><input type="hidden" name="id" value={f.id} /><button className="btn-3d btn-3d-dark text-sm px-3 py-1.5">Riapri per correggere</button><span className="text-xs text-neutral-500">Possibile solo se le scadenze non hanno ancora pagamenti.</span></form>
      )}

      <Documenti entita="FATTURA_ACQUISTO" entitaId={f.id} titolo="Documenti della fattura (PDF, allegati)" />
    </div>
  );
}
