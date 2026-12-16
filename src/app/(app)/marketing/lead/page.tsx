export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puoMarketing } from "@/lib/utenti/stato";
import { provenienzaDaFonte } from "@/lib/clienti/provenienza";
import { inizioGiorno } from "@/lib/calendario/tempo";
import { arriviPerPeriodo, intervallo, perCanale, periodoValido, PERIODI, STATI, type LeadRiga, type RigaPeriodo } from "@/lib/marketing/lead-report";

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
export default async function ReportLeadPage({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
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
    </div>
  );
}
