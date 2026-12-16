export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puoMarketing } from "@/lib/utenti/stato";
import { provenienzaDaFonte } from "@/lib/clienti/provenienza";
import { inizioGiorno } from "@/lib/calendario/tempo";
import { salvaReportLead, mandaReportLeadAdesso } from "@/app/report-lead-actions";
import { impostazioniReportLead, leadPerReport } from "@/lib/marketing/lead-report-server";
import { arriviPerPeriodo, doppiLead, intervallo, perCanale, periodoValido, PERIODI, STATI, type LeadRiga, type RigaPeriodo } from "@/lib/marketing/lead-report";

const perc = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const dataRoma = (d: Date) => d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", year: "numeric" });

function TabellaArrivi({ titolo, righe, canali }: { titolo: string; righe: RigaPeriodo[]; canali: string[] }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
      <h3 className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-sm font-bold text-neutral-800">{titolo}</h3>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-100">
          <th className="p-2">Periodo</th><th className="text-right">Totale</th>
          {canali.map((c) => <th key={c} className="text-right px-1 font-semibold">{c}</th>)}
        </tr></thead>
        <tbody>
          {righe.map((r) => (
            <tr key={r.chiave} className="border-b border-neutral-100 last:border-0">
              <td className="p-2 whitespace-nowrap">{r.etichetta}</td>
              <td className="text-right tabular-nums font-bold">{r.totale || <span className="text-neutral-400 font-normal">0</span>}</td>
              {canali.map((c) => <td key={c} className="text-right tabular-nums px-1">{r.perCanale[c] || <span className="text-neutral-300">·</span>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Report dei lead (richiesta di Ugo 16/12/2026): quanti arrivano al giorno, alla settimana, al mese, da dove, e a che punto sono. */
export default async function ReportLeadPage({ searchParams }: { searchParams: Promise<{ periodo?: string; salvato?: string; prova?: string }> }) {
  const u = await getCurrentUser();
  if (!u || !puoMarketing(u)) notFound();
  const p = await searchParams;
  const periodo = periodoValido(p.periodo);
  const adesso = new Date();
  const { dal, al } = intervallo(periodo, adesso);

  // gli ultimi 7 mesi bastano per giorni, settimane e mesi; l'ultimo arrivo per canale guarda tutta la storia
  const da = inizioGiorno(intervallo("mese", adesso).dal);
  da.setUTCMonth(da.getUTCMonth() - 6);
  const [grezzi, ultimi] = await Promise.all([
    prisma.lead.findMany({ where: { createdAt: { gte: da } }, select: { createdAt: true, fonte: true, fase: true, appuntamentoIl: true, richiamoIl: true, scadenzaAzione: true } }),
    prisma.lead.groupBy({ by: ["fonte"], _max: { createdAt: true } }),
  ]);
  const lead: LeadRiga[] = grezzi.map((l) => ({ creatoIl: l.createdAt, canale: provenienzaDaFonte(l.fonte), fase: l.fase, appuntamentoIl: l.appuntamentoIl, richiamoIl: l.richiamoIl, scadenzaAzione: l.scadenzaAzione }));

  const conteggioCanali = new Map<string, number>();
  for (const l of lead) conteggioCanali.set(l.canale, (conteggioCanali.get(l.canale) ?? 0) + 1);
  const canali = [...conteggioCanali.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 7);
  const giorni = arriviPerPeriodo(lead, "giorno", 14, adesso);
  const settimane = arriviPerPeriodo(lead, "settimana", 8, adesso);
  const mesi = arriviPerPeriodo(lead, "mese", 6, adesso);
  const { righe, totale } = perCanale(lead, dal, al, adesso);
  const [imp, tuttiLead] = await Promise.all([impostazioniReportLead(), leadPerReport()]);
  const doppi = doppiLead(tuttiLead.perDoppi, dal, al);

  const ultimoPerCanale = new Map<string, Date>();
  for (const x of ultimi) {
    const c = provenienzaDaFonte(x.fonte);
    if (x._max.createdAt && (!ultimoPerCanale.has(c) || x._max.createdAt > ultimoPerCanale.get(c)!)) ultimoPerCanale.set(c, x._max.createdAt);
  }
  const giorniDaUltimo = (d: Date) => Math.floor((adesso.getTime() - d.getTime()) / 86400000);
  const tutti: [string, typeof totale][] = [...righe.map((r) => [r.canale, r] as [string, typeof totale]), ["TOTALE", totale]];

  return (
    <div className="max-w-6xl space-y-5">
      <div>
        <Link href="/marketing" className="btn-indietro">← Marketing</Link>
        <h1 className="text-2xl font-extrabold text-neutral-900">📊 Report lead</h1>
        <p className="text-sm text-neutral-600">Quanti lead arrivano in ONE, da dove, e a che punto sono: da lavorare, da ricontattare, con appuntamento o chiusi. I giorni sono quelli di Roma.</p>
      </div>

      <section className="space-y-2">
        <h2 className="font-bold text-neutral-900">Quanti ne arrivano</h2>
        <div className="space-y-3">
          <TabellaArrivi titolo="Per giorno (ultimi 14)" righe={giorni} canali={canali} />
          <TabellaArrivi titolo="Per settimana (ultime 8)" righe={settimane} canali={canali} />
          <TabellaArrivi titolo="Per mese (ultimi 6)" righe={mesi} canali={canali} />
        </div>
        <p className="text-xs text-neutral-600">Ogni colonna è una provenienza (le più numerose). «·» = nessun lead. Se una provenienza che di solito porta lead resta a zero per giorni, guarda «Ultimo arrivo» qui sotto: può essere il collegamento che si è fermato.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-neutral-900">A che punto sono i lead arrivati nel periodo</h2>
        <div className="flex flex-wrap gap-1.5">
          {PERIODI.map((x) => (
            <Link key={x.chiave} href={`/marketing/lead?periodo=${x.chiave}`} className={`rounded-full border px-3 py-1 text-sm ${x.chiave === periodo ? "border-blue-600 bg-blue-600 font-semibold text-white" : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"}`}>{x.nome}</Link>
          ))}
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200 bg-neutral-50">
              <th className="p-2">Provenienza</th><th className="text-right">Arrivati</th>
              {STATI.map((s) => <th key={s.chiave} className="text-right px-1">{s.nome}</th>)}
              <th className="text-right px-1">Hanno avuto un appuntamento</th>
              <th className="text-right px-1">Appuntamenti ancora da fare</th>
              <th className="text-right px-1">Richiami scaduti</th>
              <th className="p-2 text-right">Ultimo arrivo</th>
            </tr></thead>
            <tbody>
              {tutti.map(([nome, r]) => {
                const ultimo = nome === "TOTALE" ? null : ultimoPerCanale.get(nome);
                return (
                  <tr key={nome} className={`border-b border-neutral-100 last:border-0 ${nome === "TOTALE" ? "bg-neutral-50 font-bold" : ""}`}>
                    <td className="p-2 font-semibold">{nome}</td>
                    <td className="text-right tabular-nums">{r.arrivati}</td>
                    {STATI.map((s) => <td key={s.chiave} className="text-right tabular-nums px-1">{r.perStato[s.chiave]}</td>)}
                    <td className="text-right tabular-nums px-1">{r.conAppuntamento}<span className="text-[11px] font-normal text-neutral-500"> ({perc(r.conAppuntamento, r.arrivati)})</span></td>
                    <td className="text-right tabular-nums px-1">{r.appuntamentiFuturi}</td>
                    <td className={`text-right tabular-nums px-1 ${r.richiamiScaduti ? "text-red-700" : ""}`}>{r.richiamiScaduti}</td>
                    <td className="p-2 text-right whitespace-nowrap text-xs">{ultimo ? <>{dataRoma(ultimo)}<span className={`ml-1 ${giorniDaUltimo(ultimo) > 7 ? "font-semibold text-red-700" : "text-neutral-500"}`}>({giorniDaUltimo(ultimo) === 0 ? "oggi" : `${giorniDaUltimo(ultimo)} g fa`})</span></> : nome === "TOTALE" ? "" : "—"}</td>
                  </tr>
                );
              })}
              {righe.length === 0 && <tr><td colSpan={STATI.length + 6} className="p-4 text-center text-neutral-500">Nessun lead arrivato in questo periodo.</td></tr>}
            </tbody>
          </table>
        </div>
        <ul className="space-y-0.5 text-xs text-neutral-600">
          <li><b>Da lavorare</b>: ancora da classificare, da chiamare o che non hanno risposto. <b>Da ricontattare</b>: richiamo concordato, da recuperare o appuntamento annullato da rifissare.</li>
          <li><b>Chiusi</b> = appuntamento svolto, non interessato, fuori regione. Ogni lead sta in una sola colonna, quindi i numeri sommano sempre agli arrivati.</li>
          <li><b>Hanno avuto un appuntamento</b> conta anche chi l&apos;ha già fatto o poi l&apos;ha annullato. <b>Richiami scaduti</b>: da ricontattare con la data già passata.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-neutral-900">⚠️ Possibili lead doppi del periodo ({doppi.length})</h2>
        {doppi.length === 0 ? <p className="rounded-lg border border-neutral-200 bg-white p-3 text-sm text-neutral-600">Nessun doppio fra i lead arrivati nel periodo: stesso telefono o stessa email non compaiono due volte.</p> : (
          <div className="rounded-lg border border-amber-300 bg-amber-50 divide-y divide-amber-200">
            {doppi.slice(0, 40).map((g, i) => (
              <div key={i} className="p-3 text-sm">
                <p className="text-xs font-semibold text-amber-800">{g.motivo}</p>
                <ul className="mt-1 space-y-0.5">
                  {g.lead.map((l) => (
                    <li key={l.id}><Link href={`/lead/${l.id}`} className="font-semibold text-blue-700 underline">{l.nome}</Link>
                      <span className="text-neutral-600"> · {l.canale} · {dataRoma(l.creatoIl)}{l.telefono ? ` · ${l.telefono}` : ""}{l.email ? ` · ${l.email}` : ""}</span></li>
                  ))}
                </ul>
              </div>
            ))}
            {doppi.length > 40 && <p className="p-3 text-xs text-neutral-600">… e altri {doppi.length - 40}.</p>}
          </div>
        )}
        <p className="text-xs text-neutral-600">I doppi vengono solo segnalati, mai cancellati da soli. Quando un lead diventa cliente si controlla se è già un cliente (stessa partita IVA, associazione ecc.) e allora si elimina il doppione.</p>
      </section>

      <section id="email" className="space-y-2">
        <h2 className="font-bold text-neutral-900">📬 Report per email</h2>
        {p.salvato && <p className="rounded bg-green-50 border border-green-300 p-2 text-sm text-green-800">✓ Impostazioni salvate.</p>}
        {p.prova && <p className="rounded bg-blue-50 border border-blue-300 p-2 text-sm text-blue-900">Prova — {p.prova}</p>}
        <form action={salvaReportLead} className="rounded-lg border border-neutral-200 bg-white p-3 space-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="giornaliero" defaultChecked={imp.giornaliero} /> Ogni mattina dalle 8: i lead di ieri</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="mensile" defaultChecked={imp.mensile} /> Il primo del mese: il riepilogo del mese scorso</label>
          <label className="block"><span className="text-xs text-neutral-600">A chi arriva (più indirizzi separati da virgola)</span>
            <input name="destinatari" defaultValue={imp.destinatari.join(", ")} className="mt-0.5 w-full rounded border border-neutral-300 px-2 py-1" /></label>
          <button className="btn-3d btn-3d-green">💾 Salva</button>
        </form>
        <div className="flex flex-wrap gap-2">
          <form action={mandaReportLeadAdesso}><input type="hidden" name="tipo" value="GIORNALIERO" /><button className="btn-3d btn-3d-blue">✉️ Prova adesso: giornaliero (ieri)</button></form>
          <form action={mandaReportLeadAdesso}><input type="hidden" name="tipo" value="MENSILE" /><button className="btn-3d btn-3d-blue">✉️ Prova adesso: mensile (mese scorso)</button></form>
        </div>
        <p className="text-xs text-neutral-600">Le email dicono quanti lead sono arrivati, da dove, a che punto sono, quali provenienze sono ferme e i possibili doppi. Partono dalla posta aziendale.</p>
      </section>
    </div>
  );
}
