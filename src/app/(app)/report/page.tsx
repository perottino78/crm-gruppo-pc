export const dynamic = "force-dynamic";

import Link from "next/link";
import { periodoDa } from "@/lib/amministrazione/analisi";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { datiReport, datiAnni } from "@/lib/report/server";
import { primeEAltri, variazione, type Voce } from "@/lib/report/calcoli";
import { Barre, Colonne, Tabella, type VoceBarra } from "@/components/report/Grafici";
import { COLORI, eur0, perc1 } from "@/lib/report/formato";
import Simulatore from "@/components/report/Simulatore";

type P = { preset?: string; marchio?: string; confronto?: string; f?: string; tutti?: string };
const MESI_BREVI = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
const MARCHI = ["P&C", "Solaris", "Purafonte"];
const PERIODI: [string, string][] = [["anno", "Anno in corso"], ["trimestre", "Trimestre"], ["mese", "Mese"], ["mese-scorso", "Mese scorso"], ["12mesi", "Ultimi 12 mesi"]];

function Sezione({ titolo, sotto, colore = "#2563eb", children }: { titolo: string; sotto?: string; colore?: string; children: React.ReactNode }) {
  return (
    <section className="card-fase" style={{ ["--fase" as string]: colore }}>
      <h2>{titolo}</h2>
      {sotto && <p className="mt-1 mb-3 text-xs text-neutral-600">{sotto}</p>}
      <div className={sotto ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

function Tessera({ titolo, valore, sotto, avviso }: { titolo: string; valore: string; sotto?: string; avviso?: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-[0_3px_0_rgba(0,0,0,0.06)]">
      <div className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">{titolo}</div>
      <div className="mt-1 text-2xl font-extrabold tabular-nums text-neutral-900">{valore}</div>
      {sotto && <div className="text-xs text-neutral-600">{sotto}</div>}
      {avviso && <div className="mt-0.5 text-xs font-bold text-red-700">⚠ {avviso}</div>}
    </div>
  );
}

const barre = (v: Voce[], extra?: (x: Voce) => [string, string][]): VoceBarra[] =>
  v.map((x) => ({ etichetta: x.chiave, valore: x.valore, nota: perc1(x.quota).replace(",0%", "%"), dettagli: [["Quota sul totale", perc1(x.quota)], ["Documenti", String(x.n)], ...(extra?.(x) ?? [])] }));

export default async function ReportPage({ searchParams }: { searchParams: Promise<P> }) {
  if (!puo(await getCurrentUser(), "report")) {
    return <div className="max-w-xl"><h1 className="mb-3 text-2xl font-bold">Report</h1><p className="text-sm text-neutral-700">I report con fatturato, margini e banche sono visibili all&apos;amministrazione.</p></div>;
  }
  const p = await searchParams;
  const periodo = periodoDa({ preset: p.preset });
  const marchio = MARCHI.includes(p.marchio ?? "") ? p.marchio : undefined;
  const stessoPeriodo = p.confronto === "stesso";
  const [d, an] = await Promise.all([datiReport(periodo, marchio), datiAnni(stessoPeriodo)]);
  const k = d.kpi;
  const qs = (x: Partial<P>) => { const u = new URLSearchParams(); const o = { preset: p.preset, marchio, confronto: p.confronto, f: p.f, tutti: p.tutti, ...x }; Object.entries(o).forEach(([a, b]) => b && u.set(a, b)); const s = u.toString(); return s ? `?${s}` : "?"; };
  const pill = (a: boolean) => `px-3 py-1.5 rounded-full text-xs font-bold border ${a ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"}`;

  const valutabili = d.margini.filter((m) => m.valutabile);
  const piuGuadagno = [...valutabili].sort((a, b) => b.margine - a.margine).slice(0, 8);
  const menoRendimento = [...valutabili].sort((a, b) => (a.perc ?? 0) - (b.perc ?? 0)).slice(0, 8);
  const catMarg = d.marginiCategoria.filter((c) => c.ricavo >= 3000);
  const migliore = [...catMarg].sort((a, b) => (b.perc ?? 0) - (a.perc ?? 0))[0];
  const peggiore = [...catMarg].sort((a, b) => (a.perc ?? 0) - (b.perc ?? 0))[0];
  const minimoCassa = d.cassa.reduce((m, w) => (w.saldo < m.saldo ? w : m), d.cassa[0]);
  const top5Fornitori = d.fornitori.slice(0, 5).reduce((t, f) => t + f.quota, 0);
  const margVend = new Map(d.marginiVenditore.map((m) => [m.chiave, m]));
  const margCat = new Map(d.marginiCategoria.map((m) => [m.chiave, m]));
  const dataBreve = (x: Date) => x.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", timeZone: "Europe/Rome" });

  // in breve: le cose da sapere, scritte per esteso
  const inBreve = [
    d.perVenditore[0] && `${d.perVenditore[0].chiave} ha fatturato di più: ${eur0(d.perVenditore[0].valore)} (${perc1(d.perVenditore[0].quota)} del totale).`,
    d.perCategoria[0] && `Il prodotto più venduto è ${d.perCategoria[0].chiave}: ${eur0(d.perCategoria[0].valore)}.`,
    migliore && `Rende di più ${migliore.chiave}: margine ${perc1(migliore.perc)} sulle commesse con i costi completi.`,
    peggiore && peggiore !== migliore && `Rende di meno ${peggiore.chiave}: margine ${perc1(peggiore.perc)}. Da controllare prezzi, sconti e costi di posa.`,
    k.scaduto > 0 && `Crediti scaduti da incassare: ${eur0(k.scaduto)} su ${eur0(k.crediti)} (${perc1(k.crediti ? k.scaduto / k.crediti : 0)}).`,
    k.dso !== null && `In media i clienti pagano in ${k.dso} giorni dalla fattura.`,
    k.debitiScaduti > k.debiti * 0.3 && `Fatture fornitori scadute e non segnate come pagate: ${eur0(k.debitiScaduti)}. Se sono già pagate, registrale nello scadenzario (o rilancia l'import da BConsole), altrimenti la cassa prevista risulta più bassa del vero.`,
    d.banche[0] && `La banca che costa di più è ${d.banche[0].banca}: ${eur0(d.banche[0].totale)} nel periodo.`,
    minimoCassa && `Cassa prevista: il punto più basso delle prossime 13 settimane è ${eur0(minimoCassa.saldo)} (settimana del ${dataBreve(minimoCassa.inizio)}).`,
  ].filter(Boolean) as string[];

  return (
    <div className="max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-neutral-900">Report</h1>
        <p className="text-sm text-neutral-600">Cosa si vende, chi vende, quanto si guadagna, cassa e banche — {periodo.etichetta}{marchio ? ` · ${marchio}` : ""}. Dati dalle fatture (BConsole e CRM).</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODI.map(([v, l]) => <Link key={v} href={qs({ preset: v })} className={pill(periodo.preset === v)}>{l}</Link>)}
        <span className="mx-1 h-5 w-px bg-neutral-300" />
        <Link href={qs({ marchio: undefined })} className={pill(!marchio)}>Tutti i marchi</Link>
        {MARCHI.map((m) => <Link key={m} href={qs({ marchio: m })} className={pill(marchio === m)}>{m}</Link>)}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tessera titolo="Fatturato (imponibile)" valore={eur0(k.ricavi)} sotto={`${k.nFatture} fatture · ${k.clienti} clienti`} />
        <Tessera titolo="Acquisti (imponibile)" valore={eur0(k.costi)} sotto={k.ricavi ? `${perc1(k.costi / k.ricavi)} del fatturato` : undefined} />
        <Tessera titolo="Margine commesse" valore={perc1(k.margineCommesse)} sotto={`su ${k.commesseValutabili} commesse con costi completi (di ${k.commesse})`} />
        <Tessera titolo="Fattura media" valore={eur0(k.ticketMedio)} sotto="imponibile per fattura" />
        <Tessera titolo="Da incassare" valore={eur0(k.crediti)} sotto={`giorni medi di incasso: ${k.dso ?? "—"}`} avviso={k.scaduto > 0 ? `${eur0(k.scaduto)} già scaduti` : undefined} />
        <Tessera titolo="Da pagare" valore={eur0(k.debiti)} avviso={k.debitiScaduti > 0 ? `${eur0(k.debitiScaduti)} scaduti` : undefined} />
        <Tessera titolo="Saldo banche oggi" valore={d.saldi.length ? eur0(k.saldoOggi) : "—"} sotto={d.saldi.length ? `${d.saldi.length} conti` : "nessun conto in Amministrazione › Banche"} />
        <Tessera titolo="Vendite − acquisti" valore={eur0(k.ricavi - k.costi)} sotto="tutte le fatture d'acquisto: anche stipendi, pubblicità, Work & Services" />
      </div>

      {inBreve.length > 0 && (
        <Sezione titolo="💡 In breve" colore="#7c3aed">
          <ul className="grid gap-x-6 gap-y-1.5 text-sm text-neutral-800 md:grid-cols-2">{inBreve.map((t) => <li key={t} className="flex gap-2"><span className="text-neutral-400">•</span>{t}</li>)}</ul>
        </Sezione>
      )}

      <Sezione titolo="📈 Vendite e acquisti mese per mese" sotto="Imponibile delle fatture di vendita e d'acquisto. Passa col mouse su un mese per i numeri." colore="#2563eb">
        <Colonne etichette={d.mesi.map((m) => m.etichetta)} serie={[{ nome: "Vendite", colore: COLORI[0], valori: d.mesi.map((m) => m.vendite) }, { nome: "Acquisti", colore: COLORI[1], valori: d.mesi.map((m) => m.acquisti) }]} />
        <Tabella intestazioni={["Mese", "Vendite", "Acquisti", "Differenza"]} righe={d.mesi.map((m) => [m.etichetta, eur0(m.vendite), eur0(m.acquisti), eur0(m.vendite - m.acquisti)])} />
      </Sezione>

      <Sezione titolo="🏆 Chi vende" sotto="Fatturato per venditore (dalla sigla in BConsole) e margine delle sue commesse con i costi completi." colore="#ea580c">
        <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Fatturato</h3>
            <Barre voci={barre(primeEAltri(d.perVenditore, 10), (x) => { const m = margVend.get(x.chiave); return m ? [["Margine commesse", perc1(m.perc)], ["Commesse valutate", String(m.n)]] : []; })} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Margine delle commesse</h3>
            <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-xs">
              <thead className="text-neutral-500"><tr><th className="py-1 text-left">Venditore</th><th className="text-right">Ricavo</th><th className="text-right">Margine</th><th className="text-right">%</th><th className="text-right">Commesse</th></tr></thead>
              <tbody>
                {d.marginiVenditore.map((m) => (
                  <tr key={m.chiave} className="border-t border-neutral-100"><td className="py-1 font-medium">{m.chiave}</td><td className="text-right tabular-nums">{eur0(m.ricavo)}</td><td className="text-right tabular-nums">{eur0(m.margine)}</td><td className="text-right font-bold tabular-nums">{perc1(m.perc)}</td><td className="text-right tabular-nums">{m.n}</td></tr>
                ))}
                {!d.marginiVenditore.length && <tr><td colSpan={5} className="py-4 text-center text-neutral-500">Nessuna commessa con i costi completi nel periodo.</td></tr>}
              </tbody>
            </table></div>
          </div>
        </div>
      </Sezione>

      <Sezione titolo="📦 Cosa si vende e quanto rende" sotto="Linea di prodotto riconosciuta dalla descrizione della commessa e dalle righe della fattura. Il margine conta solo le commesse con i costi completi." colore="#16a34a">
        <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Fatturato per prodotto</h3>
            <Barre voci={barre(d.perCategoria, (x) => { const m = margCat.get(x.chiave); return m ? [["Margine", perc1(m.perc)]] : []; })} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Margine % per prodotto</h3>
            <Barre colore={COLORI[2]} unita="perc" vuoto="Servono commesse con costi registrati."
              voci={[...catMarg].sort((a, b) => (b.perc ?? 0) - (a.perc ?? 0)).map((c) => ({ etichetta: c.chiave, valore: c.perc ?? 0, nota: c === migliore ? "▲ top" : c === peggiore ? "▼ ultimo" : undefined, dettagli: [["Ricavo", eur0(c.ricavo)], ["Costi", eur0(c.costo)], ["Margine", eur0(c.margine)], ["Commesse", String(c.n)]] }))} />
          </div>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          {[["💰 Commesse con più guadagno", piuGuadagno], ["🔻 Commesse con meno rendimento", menoRendimento]].map(([titolo, elenco]) => (
            <div key={titolo as string}>
              <h3 className="mb-2 text-sm font-bold text-neutral-900">{titolo as string}</h3>
              <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-xs">
                <thead className="text-neutral-500"><tr><th className="py-1 text-left">Commessa</th><th className="text-left">Prodotto</th><th className="text-right">Ricavo</th><th className="text-right">Margine</th><th className="text-right">%</th></tr></thead>
                <tbody>
                  {(elenco as typeof piuGuadagno).map((m) => (
                    <tr key={m.numero} className="border-t border-neutral-100 align-top">
                      <td className="py-1"><div className="font-semibold">{m.clienteNome}</div><div className="text-[11px] text-neutral-500">{m.numero} · {m.venditoreNome}</div></td>
                      <td className="text-[11px] text-neutral-700">{m.categoria}</td>
                      <td className="text-right tabular-nums">{eur0(m.ricavo)}</td>
                      <td className="text-right tabular-nums">{eur0(m.margine)}</td>
                      <td className={`text-right font-bold tabular-nums ${m.margine < 0 ? "text-red-700" : ""}`}>{m.margine < 0 ? "▼ " : ""}{perc1(m.perc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          ))}
        </div>
        <Tabella titolo={`Tutte le commesse del periodo (${d.margini.length})`} intestazioni={["Commessa", "Cliente", "Prodotto", "Venditore", "Ricavo", "Costi", "Margine", "%", "Valutata"]}
          righe={d.margini.map((m) => [m.numero, m.clienteNome, m.categoria, m.venditoreNome, eur0(m.ricavo), eur0(m.costo), eur0(m.margine), perc1(m.perc), m.valutabile ? "sì" : m.costo ? "costi o fatture parziali" : "senza costi"])} />
      </Sezione>

      <Sezione titolo="👥 Clienti, marchi e marketing" colore="#0d9488">
        <div className="grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Migliori clienti</h3><Barre voci={barre(d.clienti.slice(0, 10))} /></div>
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Per marchio</h3><Barre voci={barre(d.perMarchio)} /></div>
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Da dove arrivano (provenienza)</h3><Barre voci={barre(primeEAltri(d.perOrigine, 8))} /></div>
        </div>
      </Sezione>

      <Sezione titolo="⏳ Crediti e debiti" sotto="Quanto c'è da incassare e da pagare, diviso per ritardo. Contano le rate aperte dello scadenzario." colore="#dc2626">
        <div className="grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Da incassare</h3><Barre voci={d.anzianitaCrediti.map((a) => ({ etichetta: a.fascia, valore: a.importo, dettagli: [["Rate", String(a.n)]] }))} /></div>
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Da pagare</h3><Barre colore={COLORI[1]} voci={d.anzianitaDebiti.map((a) => ({ etichetta: a.fascia, valore: a.importo, dettagli: [["Rate", String(a.n)]] }))} /></div>
          <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Clienti con più scaduto</h3><Barre voci={barre(d.debitori.slice(0, 8))} vuoto="Nessun credito scaduto. 👍" /></div>
        </div>
        <p className="mt-3 text-xs"><Link href="/amministrazione/scadenzario" className="btn-3d btn-3d-outline inline-block px-3 py-1.5">Apri lo scadenzario</Link></p>
      </Sezione>

      <Sezione titolo="🚚 Fornitori" sotto={d.fornitori.length ? `I primi 5 fornitori valgono il ${perc1(top5Fornitori)} degli acquisti${top5Fornitori > 0.5 ? ": dipendenza alta, conviene avere alternative (vedi «fornitore alternativo» negli ordini)." : "."}` : undefined} colore="#ca8a04">
        <Barre colore={COLORI[1]} voci={barre(d.fornitori.slice(0, 12))} />
      </Sezione>

      <Sezione titolo="📅 Anno su anno" sotto={stessoPeriodo ? `Confronto a pari condizioni: ogni anno conta solo dal 1 gennaio al ${an.taglio!.giorno}/${an.taglio!.mese}. Imponibile delle fatture, tutti i marchi.` : "Totale di ogni anno intero (l'anno in corso è ancora a metà). Imponibile delle fatture, tutti i marchi."} colore="#0891b2">
        <div className="mb-3 flex flex-wrap gap-2">
          <Link href={qs({ confronto: undefined })} className={pill(!stessoPeriodo)}>Anno intero</Link>
          <Link href={qs({ confronto: "stesso" })} className={pill(stessoPeriodo)}>Stesso periodo (1 gen → oggi)</Link>
        </div>
        {(() => {
          const ult = an.annoCorrente, pre = ult - 1;
          const V = an.vendite.totali, A = an.acquisti.totali;
          const tess = (titolo: string, cur: number, prec: number) => {
            const v = variazione(cur, prec);
            return <Tessera titolo={titolo} valore={eur0(cur)} sotto={`${pre}: ${eur0(prec)}${v === null ? "" : ` · ${v >= 0 ? "▲" : "▼"} ${perc1(Math.abs(v))}`}`} />;
          };
          const anniV = an.vendite.anni.filter((y, i, a) => i >= a.length - 6);
          const anniA = an.acquisti.anni.filter((y, i, a) => i >= a.length - 6);
          const annoColore = (anniTutti: number[], y: number) => COLORI[anniTutti.indexOf(y) % COLORI.length];
          const tutti = [...new Set([...anniV, ...anniA])].sort((a, b) => a - b);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {tess(`Vendite ${ult}`, V[ult] ?? 0, V[pre] ?? 0)}
                {tess(`Acquisti ${ult}`, A[ult] ?? 0, A[pre] ?? 0)}
                {tess(`Vendite − acquisti ${ult}`, (V[ult] ?? 0) - (A[ult] ?? 0), (V[pre] ?? 0) - (A[pre] ?? 0))}
                <Tessera titolo={`Fornitori attivi ${ult}`} valore={String(an.fornitori.righe.filter((r) => Math.abs(r.perAnno[ult] ?? 0) > 0.004).length)} sotto={`${pre}: ${an.fornitori.righe.filter((r) => Math.abs(r.perAnno[pre] ?? 0) > 0.004).length}`} />
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Vendite e acquisti, anno per anno</h3>
                <Colonne etichette={tutti.map(String)} serie={[{ nome: "Vendite", colore: COLORI[0], valori: tutti.map((y) => V[y] ?? 0) }, { nome: "Acquisti", colore: COLORI[1], valori: tutti.map((y) => A[y] ?? 0) }]} />
                <Tabella intestazioni={["Anno", "Vendite", "Acquisti", "Differenza", "Vendite vs anno prima"]} righe={tutti.map((y) => { const v = variazione(V[y] ?? 0, V[y - 1] ?? 0); return [String(y), eur0(V[y] ?? 0), eur0(A[y] ?? 0), eur0((V[y] ?? 0) - (A[y] ?? 0)), v === null ? "—" : `${v >= 0 ? "▲" : "▼"} ${perc1(Math.abs(v))}`]; })} />
              </div>
              <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Vendite mese per mese, un colore per anno</h3>
                  <Colonne etichette={MESI_BREVI} serie={anniV.map((y) => ({ nome: String(y), colore: annoColore(tutti, y), valori: an.vendite.mesi[y] }))} />
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Acquisti mese per mese, un colore per anno</h3>
                  <Colonne etichette={MESI_BREVI} serie={anniA.map((y) => ({ nome: String(y), colore: annoColore(tutti, y), valori: an.acquisti.mesi[y] }))} />
                </div>
              </div>
            </div>
          );
        })()}
      </Sezione>

      {(() => {
        const ult = an.annoCorrente, pre = ult - 1;
        const anni = an.fornitori.anni.filter((y, i, a) => i >= a.length - 6);
        const cerca = (p.f ?? "").trim().toLowerCase();
        const filtrati = an.fornitori.righe.filter((r) => !cerca || r.fornitore.toLowerCase().includes(cerca));
        const mostrati = p.tutti === "1" ? filtrati.slice(0, 400) : filtrati.slice(0, 25);
        const nuovi = an.fornitori.righe.filter((r) => r.stato === "nuovo").length, persi = an.fornitori.righe.filter((r) => r.stato === "perso").length;
        const freccia = (r: (typeof filtrati)[number]) =>
          r.stato === "nuovo" ? <span className="font-bold text-sky-700">🆕 nuovo nel {ult}</span>
          : r.stato === "perso" ? <span className="font-bold text-neutral-500">non più nel {ult}</span>
          : r.stato === "assente" ? <span className="text-neutral-400">—</span>
          : <span className={`font-bold tabular-nums ${r.delta > 0 ? "text-amber-700" : r.stato === "stabile" ? "text-neutral-600" : "text-emerald-700"}`}>{r.stato === "stabile" ? "≈ " : r.delta > 0 ? "▲ " : "▼ "}{eur0(Math.abs(r.delta))}{r.perc === null ? "" : ` (${perc1(Math.abs(r.perc))})`}</span>;
        return (
          <Sezione titolo="🚚 Fornitori anno per anno" colore="#b45309"
            sotto={`Quanto si è speso con ogni fornitore in ciascun anno (imponibile, note di credito in meno)${stessoPeriodo ? `, solo dal 1 gennaio al ${an.taglio!.giorno}/${an.taglio!.mese} di ogni anno` : ""}. L'ultima colonna confronta il ${ult} con il ${pre}. ${nuovi} fornitori nuovi nel ${ult}, ${persi} non più usati.`}>
            <form method="get" className="mb-3 flex flex-wrap items-center gap-2">
              {p.preset && <input type="hidden" name="preset" value={p.preset} />}
              {marchio && <input type="hidden" name="marchio" value={marchio} />}
              {p.confronto && <input type="hidden" name="confronto" value={p.confronto} />}
              <input name="f" defaultValue={p.f ?? ""} placeholder="Cerca un fornitore…" className="w-64 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm" />
              <button className="btn-3d btn-3d-dark px-3 py-1.5 text-xs">🔍 Cerca</button>
              {p.f && <Link href={qs({ f: undefined })} className="text-xs underline">togli la ricerca</Link>}
            </form>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[44rem] text-xs">
                <thead className="text-neutral-500"><tr><th className="py-1 text-left">Fornitore</th>{anni.map((y) => <th key={y} className="text-right">{y}</th>)}<th className="pl-3 text-left">{ult} rispetto al {pre}</th></tr></thead>
                <tbody>
                  <tr className="border-t-2 border-neutral-300 bg-neutral-50 font-bold"><td className="py-1">Totale acquisti</td>{anni.map((y) => <td key={y} className="text-right tabular-nums">{eur0(an.fornitori.totali[y] ?? 0)}</td>)}<td className="pl-3 tabular-nums">{(() => { const v = variazione(an.fornitori.totali[ult] ?? 0, an.fornitori.totali[pre] ?? 0); return v === null ? "—" : `${v >= 0 ? "▲" : "▼"} ${eur0(Math.abs((an.fornitori.totali[ult] ?? 0) - (an.fornitori.totali[pre] ?? 0)))} (${perc1(Math.abs(v))})`; })()}</td></tr>
                  {mostrati.map((r) => (
                    <tr key={r.fornitore} className="border-t border-neutral-100">
                      <td className="py-1 font-medium">{r.fornitore}</td>
                      {anni.map((y) => <td key={y} className="text-right tabular-nums">{r.perAnno[y] === undefined ? <span className="text-neutral-300">—</span> : eur0(r.perAnno[y])}</td>)}
                      <td className="pl-3">{freccia(r)}</td>
                    </tr>
                  ))}
                  {!mostrati.length && <tr><td colSpan={anni.length + 2} className="py-4 text-center text-neutral-500">Nessun fornitore con questo nome.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-neutral-600">
              {filtrati.length > mostrati.length ? `Mostrati ${mostrati.length} di ${filtrati.length} fornitori (i più grandi). ` : `${filtrati.length} ${filtrati.length === 1 ? "fornitore" : "fornitori"}. `}
              {filtrati.length > 25 && p.tutti !== "1" && <Link href={qs({ tutti: "1" })} className="font-bold underline">Mostra tutti</Link>}
              {p.tutti === "1" && <Link href={qs({ tutti: undefined })} className="font-bold underline">Mostra solo i primi 25</Link>}
            </p>
          </Sezione>
        );
      })()}

      <Sezione titolo="🏦 Banche" sotto="Saldo dei conti e quanto costano: fatture delle banche (interessi, anticipi, servizi) e commissioni registrate sui conti." colore="#334155">
        <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Costo delle banche nel periodo</h3>
            <Barre colore={COLORI[6]} voci={d.banche.map((b) => ({ etichetta: b.banca, valore: b.totale, dettagli: [["Fatture della banca", eur0(b.fatture)], ["Commissioni sui conti", eur0(b.commissioni)]] }))} vuoto="Nessun costo bancario registrato nel periodo." />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Saldo dei conti oggi</h3>
            {d.saldi.length ? (
              <table className="w-full text-xs"><tbody>{d.saldi.map((c) => <tr key={c.nome} className="border-t border-neutral-100"><td className="py-1 font-medium">{c.nome}</td><td className="text-neutral-500">{c.banca ?? c.tipo}</td><td className={`text-right font-bold tabular-nums ${c.saldo < 0 ? "text-red-700" : ""}`}>{eur0(c.saldo)}</td></tr>)}</tbody></table>
            ) : <p className="text-sm text-neutral-500">Nessun conto: aggiungili in Amministrazione › Banche e importa gli estratti conto, così la cassa prevista parte dal saldo vero.</p>}
          </div>
        </div>
      </Sezione>

      <Sezione titolo="🧪 Simulazioni: cosa succede se…" sotto="Sposta i cursori: il margine e la cassa si ricalcolano subito. Parte dai numeri veri del periodo e dalle scadenze aperte; non cambia nessun dato." colore="#7c3aed">
        <Simulatore base={{ ricavi: k.ricavi, costi: k.costi, crediti: k.crediti, fatturatoIvato: k.fatturatoIvato, giorniPeriodo: d.giorniPeriodo }} saldoOggi={k.saldoOggi} scadenze={d.scadenzeCassa} oggi={d.oggi.toISOString()} />
      </Sezione>

      <p className="text-[11px] leading-5 text-neutral-500">
        Come si calcola: fatturato e acquisti sono l&apos;imponibile delle fatture del periodo (note di credito in meno, proforma escluse). Il margine di una commessa è
        il fatturato della commessa meno i costi che BConsole le ha imputato (o le fatture d&apos;acquisto collegate); si giudicano solo le commesse fatturate almeno al 70%
        e, se ancora aperte, con i costi già arrivati. I giorni medi di incasso sono i crediti aperti diviso il fatturato del periodo. La cassa prevista somma al saldo di oggi
        le rate da incassare e da pagare dello scadenzario.
      </p>
    </div>
  );
}
