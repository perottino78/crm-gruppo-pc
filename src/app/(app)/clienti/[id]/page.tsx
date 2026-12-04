import { Fragment } from "react";
export const dynamic = "force-dynamic";

import { commercialiAttivi } from "@/lib/utenti/stato";
import FormAppuntamento from "@/components/calendario/FormAppuntamento";
import { nomeTipoAppuntamento, vedeTutti } from "@/lib/calendario/eventi";
import { aggiungiGiorni, chiaveGiorno } from "@/lib/calendario/tempo";
import { mailConfigurata } from "@/lib/mail/invio";
import { prisma } from "@/lib/prisma";
import Documenti from "@/components/documenti/Documenti";
import DocumentiCorrelati from "@/components/documenti/DocumentiCorrelati";
import { correlatiCliente } from "@/lib/documenti/correlati";
import { creaAttivita, completaAttivita, creaPreventivo } from "@/app/actions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { puoVedereReportEconomico } from "@/lib/commesse/report-economico";
import { scopeClienteWhere } from "@/lib/scope";
import SchedaClienteTabs from "@/components/SchedaClienteTabs";
import PraticaCard from "@/components/clienti/PraticaCard";
import TaskCard from "@/components/TaskCard";
import { praticheCliente, diarioCliente } from "@/lib/clienti/scheda";
import { STATI_CHIUSI, nomeUfficio } from "@/lib/flusso";
import { eur, numeroCommessa, statoConsegna, STATI_COMMESSA } from "@/lib/commesse";
import { statoOrdine } from "@/lib/ordini/calcoli";
import { storicoBConsole } from "@/lib/clienti/storico-bconsole";
import { prendiInCaricoOrdineBC } from "@/app/commesse-actions";
import { puo } from "@/lib/permessi/catalogo";
import BottoneConferma from "@/components/BottoneConferma";
import { eliminaCliente, bloccaEliminazioneCliente } from "@/app/elimina-contatti-actions";
import ScegliPersone from "@/components/task/ScegliPersone";
import AllegatiTask from "@/components/task/AllegatiTask";
import { creaTaskCliente, completaTaskCliente } from "@/app/task-clienti-actions";
import { registraConsensoCliente } from "@/app/privacy-actions";
import { FONTI_CONSENSO } from "@/lib/privacy/consensi";

const TIPI = [
  { v: "NOTA", label: "Nota", icon: "📝" },
  { v: "CHIAMATA", label: "Chiamata", icon: "📞" },
  { v: "EMAIL", label: "Email", icon: "✉️" },
  { v: "TASK", label: "Task / scadenza", icon: "✅" },
];

type Sezione = "pratiche" | "progetti" | "attivita" | "task" | "appuntamenti" | "acquisti" | "file" | "bconsole" | "anagrafica";

const iniziali = (nome: string) =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

export default async function SchedaClientePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sez?: string; chiuse?: string; fissa?: string; errore?: string; fatto?: string; inviata?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const utenteCorrente = await getCurrentUser();
  const vedeReport = puoVedereReportEconomico(utenteCorrente);
  const utentiCal = await prisma.utente.findMany({ where: { stato: "ATTIVO" }, select: { id: true, nome: true }, orderBy: { nome: "asc" } });
  if (!utenteCorrente) notFound();

  const cliente = await prisma.cliente.findFirst({
    where: { id, ...scopeClienteWhere(utenteCorrente) },
    include: {
      brand: true,
      leadOrigine: true,
      responsabile: true,
      appuntamenti: { include: { utente: true }, orderBy: { dataOra: "desc" } },
      attivita: { include: { utente: true }, orderBy: { dataOra: "desc" } },
      referenti: { orderBy: { createdAt: "desc" } },
      indirizziAltri: { orderBy: { createdAt: "desc" } },
      correlazioniDa: { include: { correlato: true }, orderBy: { createdAt: "desc" } },
      correlazioniA: { include: { cliente: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!cliente) notFound();

  const dati = await praticheCliente(utenteCorrente, cliente.id);
  const { pratiche, commesse, ordini, vediAcquisti } = dati;
  const storico = await storicoBConsole(cliente);
  const prendeInCarico = puo(utenteCorrente, "amministrazione") || puo(utenteCorrente, "provvigioni");
  const fasiFlusso = (storico.ordini.some((d) => !d.commessaId) || storico.progetti.length > 0) && prendeInCarico
    ? await prisma.flussoFase.findMany({ orderBy: { ordine: "asc" }, select: { chiave: true, nome: true, ufficio: true } })
    : [];
  const praticheBC = new Map((await prisma.commessa.findMany({ where: { id: { in: storico.ordini.map((d) => d.commessaId).filter((x): x is string => !!x) } }, select: { id: true, numero: true, anno: true } })).map((c) => [c.id, `C${c.anno}-${String(c.numero).padStart(3, "0")}`]));
  // progetti (come in BConsole): ogni offerta confermata è un progetto con i suoi ordini, la sua consegna e il suo stato
  // pratiche nate dai lavori BConsole di questo cliente (anche se la pratica è finita su un'altra scheda con lo stesso nome)
  const numeriBC = storico.progetti.map((p) => p.numero);
  const fattBC = numeriBC.length ? await prisma.fatturaVendita.findMany({ where: { progetto: { in: numeriBC }, commessaId: { not: null } }, select: { progetto: true, commessaId: true } }) : [];
  const idOrdiniBC = storico.ordini.map((d) => d.commessaId).filter((x): x is string => !!x);
  const progetti = await prisma.commessa.findMany({
    where: { OR: [{ clienteId: cliente.id }, ...(numeriBC.length ? [{ progettoBC: { in: numeriBC } }] : []), { id: { in: [...idOrdiniBC, ...fattBC.map((f) => f.commessaId!)] } }] },
    include: { preventivo: { select: { oggetto: true, numeroOfferta: true } }, brand: { select: { nome: true } }, responsabile: { select: { nome: true } }, _count: { select: { ordiniFornitore: true } } },
    orderBy: [{ anno: "desc" }, { numero: "desc" }],
  });
  // progetto BConsole → pratica del CRM (presa dal progetto, dal suo ordine o con le sue fatture agganciate)
  const praticaDelProgetto = new Map<string, (typeof progetti)[number]>();
  for (const pr of storico.progetti) {
    const id = progetti.find((c) => c.progettoBC === pr.numero)?.id
      ?? storico.ordini.find((d) => d.progetto === pr.numero && d.commessaId)?.commessaId
      ?? fattBC.find((f) => f.progetto === pr.numero)?.commessaId;
    const c = id ? progetti.find((x) => x.id === id) : undefined;
    if (c) praticaDelProgetto.set(pr.numero, c);
  }
  const nStorico = storico.offerte.length + storico.ordini.length + storico.fatture.length + storico.progetti.length;

  const taskCommesse = commesse.filter((c) => !["CHIUSA", "LAVORI_ESEGUITI", "ANNULLATA"].includes(c.stato)).flatMap((c) => c.tasks.filter((t) => !STATI_CHIUSI.includes(t.stato)).map((t) => ({ t, c })));
  const taskAttivita = cliente.attivita.filter((a) => a.tipo === "TASK" && !a.completata);
  const offerteAperte = pratiche.filter((p) => p.esito === "TRATTATIVA");
  const inCorso = pratiche.filter((p) => p.esito === "IN_CORSO");
  const attive = pratiche.filter((p) => p.esito === "IN_CORSO" || p.esito === "TRATTATIVA");
  const chiuse = pratiche.filter((p) => !(p.esito === "IN_CORSO" || p.esito === "TRATTATIVA"));
  const nTask = taskCommesse.length + taskAttivita.length;

  const sezioniTutte: { id: Sezione; label: string; n?: number; colore: string; visibile: boolean }[] = [
    { id: "progetti", label: "📁 Progetti", n: progetti.length + storico.progetti.length - praticaDelProgetto.size, colore: "bg-orange-500", visibile: true },
    { id: "pratiche", label: "Offerte e pratiche", n: pratiche.length, colore: "bg-blue-600", visibile: true },
    { id: "attivita", label: "Attività recenti", colore: "bg-slate-500", visibile: true },
    { id: "task", label: "Task", n: nTask, colore: "bg-amber-500", visibile: true },
    { id: "appuntamenti", label: "Appuntamenti", n: cliente.appuntamenti.length, colore: "bg-pink-600", visibile: true },
    { id: "acquisti", label: "Ordini e bolle", n: ordini.length, colore: "bg-purple-600", visibile: vediAcquisti },
    { id: "file", label: "File", n: dati.fileTotali, colore: "bg-red-700", visibile: true },
    { id: "bconsole", label: "Storico BConsole", n: nStorico, colore: "bg-stone-600", visibile: nStorico > 0 },
    { id: "anagrafica", label: "Anagrafica", colore: "bg-teal-600", visibile: true },
  ];
  const sezioni = sezioniTutte.filter((s) => s.visibile);
  const sez: Sezione = (sezioni.find((s) => s.id === sp.sez)?.id ?? "pratiche") as Sezione;
  const href = (s: Sezione) => (s === "pratiche" ? `/clienti/${cliente.id}` : `/clienti/${cliente.id}?sez=${s}`);

  const indirizzo = [cliente.indirizzo, [cliente.cap, cliente.comune].filter(Boolean).join(" "), cliente.provincia && `(${cliente.provincia})`]
    .filter(Boolean)
    .join(" ");
  const telefono = cliente.cellulare || cliente.telefono;

  return (
    <div className="max-w-6xl">
      <Link href="/clienti" className="btn-indietro">← Clienti</Link>

      {/* ── Testata ─────────────────────────────────────────────── */}
      <section className="mt-2 bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-blue-600 via-teal-500 to-amber-400" />
        <div className="p-5 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 shrink-0 rounded-2xl bg-neutral-900 text-white flex items-center justify-center text-xl font-black tracking-tight">
              {iniziali(cliente.nome)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-neutral-900 tracking-tight">{cliente.nome}</h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-900 text-white font-semibold">{cliente.brand.nome}</span>
                {cliente.leadOrigine && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">lead {cliente.leadOrigine.fonte}</span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-700">
                {telefono && <a href={`tel:${telefono}`} className="hover:underline">📞 {telefono}</a>}
                {cliente.email && <a href={`/clienti/${cliente.id}/email`} className="hover:underline" title="Scrivi l'email da P&C ONE">✉️ {cliente.email}</a>}
                {cliente.email && cliente.emailRimbalzata && cliente.email.toLowerCase() === cliente.emailRimbalzata.toLowerCase() && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800" title={cliente.emailRimbalzataIl ? `rimbalzata il ${cliente.emailRimbalzataIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}` : undefined}>📭 email non recapitata ({cliente.rimbalzoMotivo ?? "rimbalzata"}): correggila, finché resta questa non riceve email</span>
                )}
                {indirizzo && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(indirizzo)}`}
                    target="_blank"
                    className="hover:underline"
                  >
                    📍 {indirizzo}
                  </a>
                )}
                {cliente.responsabile && <span>👤 {cliente.responsabile.nome}</span>}
              </div>
            </div>
          </div>

        </div>

        {/* azioni rapide: pulsanti grandi 3D */}
        <div className="px-4 pb-4 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {[
            { ico: "➕", t: "Nuova offerta", h: `${href("pratiche")}#nuova-offerta`, c: "btn-3d-green" },
            { ico: "📝", t: "Nota / chiamata", h: `${href("attivita")}#nuova-attivita`, c: "btn-3d-blue" },
            { ico: "📅", t: "Appuntamento", h: `${href("appuntamenti")}#nuovo-appuntamento`, c: "btn-3d-purple" },
            { ico: "✅", t: "Task", h: `${href("task")}#nuovo-task`, c: "btn-3d-amber" },
            { ico: "📎", t: "Carica file", h: href("file"), c: "btn-3d-teal" },
            { ico: "📞", t: "Chiama", h: telefono ? `tel:${telefono}` : null, c: "btn-3d-dark" },
            { ico: "✉️", t: "Email", h: `/clienti/${cliente.id}/email`, c: "btn-3d-pink" },
            { ico: "📍", t: "Naviga", h: indirizzo ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(indirizzo)}` : null, c: "btn-3d-orange" },
            { ico: "✎", t: "Anagrafica", h: href("anagrafica"), c: "btn-3d-outline" },
          ].map((b) =>
            b.h ? (
              <a key={b.t} href={b.h} target={b.h.startsWith("https://") ? "_blank" : undefined} className={`btn-3d tile-3d ${b.c}`}>
                <span className="text-xl leading-none">{b.ico}</span>
                <span>{b.t}</span>
              </a>
            ) : (
              <span key={b.t} className="btn-3d tile-3d btn-3d-outline opacity-40 cursor-not-allowed" title="dato mancante in anagrafica">
                <span className="text-xl leading-none">{b.ico}</span>
                <span>{b.t}</span>
              </span>
            ),
          )}
        </div>

        {/* indicatori */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-t border-neutral-100 divide-x divide-neutral-100">
          {[
            { label: "Offerte aperte", valore: `${offerteAperte.length}`, sotto: eur(offerteAperte.reduce((s, p) => s + p.totale, 0)), s: "pratiche" as Sezione, c: "text-amber-600" },
            { label: "Pratiche in corso", valore: `${inCorso.length}`, sotto: eur(inCorso.reduce((s, p) => s + p.totale, 0)), s: "pratiche" as Sezione, c: "text-blue-700" },
            { label: "Da fare", valore: `${nTask}`, sotto: nTask ? "task aperti" : "nessun task", s: "task" as Sezione, c: nTask ? "text-red-600" : "text-neutral-400" },
            { label: "File", valore: `${dati.fileTotali}`, sotto: "cliente e pratiche", s: "file" as Sezione, c: "text-neutral-800" },
          ].map((k) => (
            <Link key={k.label} href={href(k.s)} className="px-5 py-3 hover:bg-neutral-50">
              <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">{k.label}</p>
              <p className={`text-2xl font-black tabular-nums ${k.c}`}>{k.valore}</p>
              <p className="text-xs text-neutral-500 tabular-nums">{k.sotto}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Prossima azione ─────────────────────────────────────── */}
      {nTask === 0 && attive.length > 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-red-300 bg-red-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-red-800">⚠ Nessuna azione pianificata per le pratiche aperte</p>
          <Link href={`${href("attivita")}#nuova-attivita`} className="btn-3d btn-3d-outline text-xs px-3 py-1.5">+ Pianifica la prossima attività</Link>
        </div>
      ) : nTask > 0 ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Prossime azioni</p>
            <Link href={href("task")} className="text-xs font-semibold text-amber-900 underline">tutti i task ({nTask})</Link>
          </div>
          <ul className="mt-1 space-y-0.5">
            {taskCommesse.slice(0, 3).map(({ t, c }) => (
              <li key={t.id} className="text-sm text-neutral-800">
                <strong className="text-amber-900">{nomeUfficio(t.ufficio)}</strong> · {t.titolo}{" "}
                <Link href={`/commesse/${c.id}`} className="text-xs text-blue-700 underline">{c.numeroTxt}</Link>
              </li>
            ))}
            {taskAttivita.slice(0, Math.max(0, 3 - taskCommesse.length)).map((t) => (
              <li key={t.id} className="text-sm text-neutral-800">
                <strong className="text-amber-900">Task</strong> · {t.oggetto}
                {t.scadenza && <span className="text-xs text-amber-700"> — entro {t.scadenza.toLocaleDateString("it-IT")}</span>}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* ── Barra sezioni (stile Bconsole) ──────────────────────── */}
      <nav className="mt-5 flex flex-wrap gap-1.5 sticky top-0 z-10 bg-white/90 backdrop-blur py-2">
        {sezioni.map((s) => {
          const attiva = s.id === sez;
          return (
            <Link
              key={s.id}
              href={href(s.id)}
              scroll={false}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                attiva ? `${s.colore} text-white shadow-md` : "bg-white text-neutral-700 border border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {!attiva && <span className={`w-2 h-2 rounded-full ${s.colore}`} />}
              {s.label}
              {s.n !== undefined && (
                <span className={`text-[11px] px-1.5 rounded-full ${attiva ? "bg-white/25" : "bg-neutral-100 text-neutral-600"}`}>{s.n}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 mb-10">
        {/* ── Offerte e pratiche ── */}
        {sez === "pratiche" && (
          <div className="space-y-4">
            {nStorico > 0 && pratiche.length === 0 && (
              <Link href={href("bconsole")} className="block rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm hover:border-stone-500">
                📚 In BConsole questo cliente ha <b>{storico.offerte.length} offerte</b>, <b>{storico.ordini.length} ordini</b> e <b>{storico.fatture.length} fatture</b>
                {storico.totali.fatturato ? <> per {eur(storico.totali.fatturato)}</> : null}: <span className="underline">vedi lo storico BConsole</span>
              </Link>
            )}
            <details id="nuova-offerta" className="bg-white rounded-xl border border-neutral-200 group">
              <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-bold text-neutral-900">+ Nuova offerta per {cliente.nome}</span>
                <span className="text-xs text-neutral-500 group-open:hidden">apri</span>
              </summary>
              <form action={creaPreventivo} className="px-4 pb-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="clienteId" value={cliente.id} />
                <div className="flex gap-3 flex-wrap">
                  {(await prisma.brand.findMany({ orderBy: { nome: "asc" } })).map((b) => (
                    <label key={b.id} className="text-sm inline-flex items-center gap-1 border border-neutral-200 rounded-lg px-2.5 py-1.5 has-[:checked]:border-green-600 has-[:checked]:bg-green-50">
                      <input type="radio" name="brandId" value={b.id} defaultChecked={b.id === cliente.brandId} required />
                      {b.nome}
                    </label>
                  ))}
                </div>
                <select name="commercialeId" required className="border border-neutral-200 rounded-lg px-2 py-1.5 text-sm">
                  <option value="">Commerciale…</option>
                  {(await commercialiAttivi()).map((u) => (
                    <option key={u.id} value={u.id}>{u.nome}</option>
                  ))}
                </select>
                <button className="btn-3d btn-3d-green text-sm px-4 py-2">Apri offerta →</button>
              </form>
            </details>

            {attive.map((p) => <PraticaCard key={p.id} p={p} vediAcquisti={vediAcquisti} />)}
            {attive.length === 0 && (
              <p className="text-sm text-neutral-500 bg-white rounded-xl border border-neutral-200 px-4 py-6 text-center">
                Nessuna offerta aperta o pratica in corso per questo cliente.
              </p>
            )}

            {chiuse.length > 0 && (
              <details open={sp.chiuse === "1"} className="rounded-xl">
                <summary className="cursor-pointer text-sm font-semibold text-neutral-600 py-2">
                  Storico: offerte concluse, non accettate o annullate ({chiuse.length})
                </summary>
                <div className="space-y-4 mt-2 opacity-90">
                  {chiuse.map((p) => <PraticaCard key={p.id} p={p} vediAcquisti={vediAcquisti} />)}
                </div>
              </details>
            )}
          </div>
        )}

        {/* ── Progetti (come la prima videata di BConsole) ── */}
        {sez === "progetti" && (
          <div className="space-y-3">
            {sp.errore && <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">{sp.errore}</p>}
            <p className="text-xs text-neutral-600">Ogni offerta confermata è un progetto a sé (serramenti, clima, fotovoltaico…): dentro ci sono rilievo, materiale, ordini ai fornitori, fatture, costi e file. La consegna prevista si scrive e si sposta nel progetto.</p>
            <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200">
                  <th className="px-3 py-2">N. progetto</th><th>Data</th><th>Descrizione</th><th>Tipologia</th><th>Consegna</th><th className="text-right pr-3">Ordini forn.</th><th className="text-right pr-3">Totale</th><th>Stato</th>{vedeReport && <th className="pr-3 text-right">Costi</th>}
                </tr></thead>
                <tbody>
                  {progetti.map((p) => {
                    const st = STATI_COMMESSA[p.stato] ?? { label: p.stato, cls: "bg-neutral-100" };
                    const cons = statoConsegna(p.consegnaPrevista, p.stato);
                    return (
                      <tr key={p.id} className="border-b border-neutral-100 hover:bg-orange-50/40">
                        <td className="px-3 py-1.5 font-bold"><Link href={`/commesse/${p.id}`} className="text-blue-800 underline">{numeroCommessa(p)}</Link>{(p.ordineBC || p.progettoBC) && <span className="ml-1 text-[10px] font-bold px-1 rounded bg-stone-200 text-stone-800" title="Pratica presa da BConsole">da BConsole{p.progettoBC ? ` ${p.progettoBC}` : ""}</span>}</td>
                        <td className="py-1.5">{p.createdAt.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}</td>
                        <td className="py-1.5 pr-2">{p.preventivo.oggetto || "—"}{p.preventivo.numeroOfferta ? <span className="text-xs text-neutral-500"> · rif. offerta n. {p.preventivo.numeroOfferta}</span> : null}</td>
                        <td className="py-1.5">{p.brand.nome}</td>
                        <td className={`py-1.5 ${cons.cls}`}>{cons.testo}</td>
                        <td className="py-1.5 text-right pr-3">{p._count.ordiniFornitore}</td>
                        <td className="py-1.5 text-right pr-3">{eur(p.totaleVendita)}</td>
                        <td className="py-1.5"><span className={`text-[11px] font-bold px-2 py-0.5 rounded ${st.cls}`}>{st.label}</span></td>
                        {vedeReport && <td className="py-1.5 pr-3 text-right whitespace-nowrap"><Link href={`/commesse/${p.id}/report`} className="btn-3d btn-3d-teal px-2.5 py-1 text-[11px] whitespace-nowrap" title="Venduto, costi e margine">📊 Report economico</Link></td>}
                      </tr>
                    );
                  })}
                  {storico.progetti.filter((pr) => !praticaDelProgetto.has(pr.numero)).map((pr) => (
                    <Fragment key={`bc-${pr.numero}`}>
                    <tr className="border-b border-neutral-100 text-neutral-700">
                      <td className="px-3 py-1.5 font-semibold">{pr.numero} <span className="text-[10px] font-bold px-1 rounded bg-stone-200 text-stone-800">BConsole</span></td>
                      <td className="py-1.5">{pr.creatoIl ? pr.creatoIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—"}</td>
                      <td className="py-1.5 pr-2">{pr.descrizione ?? "—"}</td>
                      <td className="py-1.5">{pr.tipologia ?? "—"}</td>
                      <td className="py-1.5 text-neutral-400">—</td>
                      <td className="py-1.5 text-right pr-3 text-neutral-400">—</td>
                      <td className="py-1.5 text-right pr-3">{pr.totaleOfferto ? eur(pr.totaleOfferto) : "—"}</td>
                      <td className="py-1.5"><span className="text-[11px] font-bold px-2 py-0.5 rounded bg-stone-100 text-stone-800">{pr.stato ?? "—"}</span></td>
                      {vedeReport && <td className="py-1.5 pr-3 text-right whitespace-nowrap"><Link href={`/clienti/${cliente.id}/progetto-bc/${pr.id}`} className="btn-3d btn-3d-teal px-2.5 py-1 text-[11px] whitespace-nowrap" title="Venduto, costi e margine dai dati di BConsole">📊 Report economico</Link></td>}
                    </tr>
                    {fasiFlusso.length > 0 && (
                      <tr className="border-b border-neutral-100">
                        <td colSpan={vedeReport ? 9 : 8} className="px-3 pb-2">
                          <form action={prendiInCaricoOrdineBC} className="flex flex-wrap items-end gap-2 rounded-md border border-orange-200 bg-orange-50 p-2 text-xs">
                            <input type="hidden" name="progettoId" value={pr.id} /><input type="hidden" name="clienteId" value={cliente.id} />
                            <input type="hidden" name="ritorno" value={`/clienti/${cliente.id}?sez=progetti`} />
                            <span className="font-semibold text-orange-900">Questo progetto è solo in BConsole: per aprirlo, segnare il fine lavori e vedere la parte economica, prendilo in carico.</span>
                            <label className="font-semibold">A che punto è il lavoro? Riparte da
                              <select name="fase" defaultValue="POSA" className="mt-0.5 block rounded border border-neutral-300 px-2 py-1 text-xs">
                                {fasiFlusso.map((f) => <option key={f.chiave} value={f.chiave}>{f.nome}</option>)}
                              </select>
                            </label>
                            <button className="btn-3d btn-3d-orange px-3 py-1.5 text-xs">🛠️ Prendi in carico nel CRM</button>
                          </form>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  ))}
                  {progetti.length + storico.progetti.length === 0 && (
                    <tr><td colSpan={vedeReport ? 9 : 8} className="px-3 py-6 text-center text-neutral-500">Nessun progetto: nasce quando si conferma un&apos;offerta.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Attività recenti ── */}
        {sez === "attivita" && (
          <div className="space-y-4">
            {sp.inviata && <p className="rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-900">✅ Email inviata a {sp.inviata}: la trovi qui sotto nelle attività.</p>}
            <form id="nuova-attivita" action={creaAttivita} className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-end gap-2">
              <input type="hidden" name="clienteId" value={cliente.id} />
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-700">Tipo</label>
                <select name="tipo" defaultValue="NOTA" className="border border-neutral-200 rounded px-2 py-1.5 text-sm">
                  {TIPI.map((t) => <option key={t.v} value={t.v}>{t.icon} {t.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
                <label className="text-xs text-neutral-700">Oggetto</label>
                <input name="oggetto" required placeholder="es. Chiamato per confermare misure" className="border border-neutral-200 rounded px-2 py-1.5 text-sm w-full" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-700">Scadenza (solo task)</label>
                <input name="scadenza" type="date" className="border border-neutral-200 rounded px-2 py-1.5 text-sm" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-700">Chi</label>
                <select name="utenteId" className="border border-neutral-200 rounded px-2 py-1.5 text-sm">
                  <option value="">—</option>
                  {(await prisma.utente.findMany({ where: { stato: "ATTIVO" }, orderBy: { nome: "asc" } })).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1 w-full">
                <label className="text-xs text-neutral-700">Note</label>
                <textarea name="descrizione" rows={2} className="border border-neutral-200 rounded px-2 py-1.5 text-sm w-full" />
              </div>
              <button className="btn-3d btn-3d-blue text-sm px-4 py-2">Registra attività</button>
            </form>

            <div className="bg-white rounded-xl border border-neutral-200 px-4 py-3">
              <h2 className="text-base font-bold text-neutral-900 mb-2">Attività recenti</h2>
              <ol className="relative border-l-2 border-neutral-100 ml-2">
                {diarioCliente({ attivita: cliente.attivita, appuntamenti: cliente.appuntamenti, pratiche, commesse: commesse.map((c) => ({ ...c })) })
                  .slice(0, 80)
                  .map((v, i) => (
                    <li key={i} className="ml-4 py-1.5">
                      <span className="absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full border-2 border-white" style={{ background: v.colore }} />
                      <div className="flex flex-wrap items-baseline gap-2 text-sm">
                        <span className="text-xs text-neutral-500 tabular-nums w-[92px] shrink-0">
                          {v.data.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "2-digit" })}{" "}
                          {v.data.toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide font-bold px-1.5 py-px rounded text-white" style={{ background: v.colore }}>{v.tipo}</span>
                        {v.link ? <Link href={v.link} className="text-neutral-900 hover:underline">{v.testo}</Link> : <span className="text-neutral-900">{v.testo}</span>}
                        {v.chi && <span className="text-xs text-neutral-500">· {v.chi}</span>}
                      </div>
                      {v.dettaglio && (
                        <details className="ml-[100px] text-xs text-neutral-700">
                          <summary className="cursor-pointer text-neutral-500">mostra il testo</summary>
                          <p className="mt-1 whitespace-pre-line rounded bg-neutral-50 px-2 py-1">{v.dettaglio}</p>
                        </details>
                      )}
                    </li>
                  ))}
              </ol>
              {cliente.attivita.length + pratiche.length + cliente.appuntamenti.length === 0 && (
                <p className="text-sm text-neutral-500 py-4">Nessuna attività registrata ancora.</p>
              )}
            </div>
          </div>
        )}

        {/* ── Task ── */}
        {sez === "task" && (
          <div id="task" className="space-y-3 scroll-mt-4">
            {sp.fatto && <p className="rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-900">✅ {sp.fatto}</p>}
            {sp.errore && <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">{sp.errore}</p>}
            {/* nuovo task (richiesta di Ugo): a chiunque del team, con l'avviso via email */}
            <section id="nuovo-task" className="card-fase scroll-mt-4" style={{ "--fase": "#d97706" } as React.CSSProperties}>
              <h2>✅ Nuovo task su {cliente.nome}</h2>
              <form action={creaTaskCliente} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="clienteId" value={cliente.id} />
                <label className="text-xs font-semibold text-neutral-700 sm:col-span-2">Cosa c&apos;è da fare
                  <input name="oggetto" required placeholder="es. richiamare per la scelta dei colori" className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
                </label>
                <ScegliPersone utenti={utentiCal.map((x) => ({ id: x.id, nome: x.nome }))} ioId={utenteCorrente.id} />
                <label className="text-xs font-semibold text-neutral-700">Entro (facoltativo)
                  <input name="scadenza" type="date" className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-neutral-700 sm:col-span-2">Dettagli (facoltativi)
                  <textarea name="descrizione" rows={2} className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
                </label>
                <AllegatiTask />
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                  <button className="btn-3d btn-3d-amber px-5 py-2 text-sm">✅ Dai il task</button>
                  <span className="text-xs text-neutral-600">Lo trovano in «Task» e sulla Dashboard; ai colleghi arriva anche un&apos;email.</span>
                </div>
              </form>
            </section>
            {taskAttivita.length > 0 && (
              <div className="bg-white rounded-xl border border-neutral-200 p-4">
                <h2 className="text-sm font-bold text-neutral-900 mb-2">Task sul cliente ({taskAttivita.length})</h2>
                {taskAttivita.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 text-sm py-1.5 border-b border-neutral-50 last:border-0">
                    <span className="min-w-0">
                      <Link href={`/task/${t.id}`} className="font-bold text-blue-800 underline decoration-blue-300 underline-offset-2">{t.oggetto}</Link>
                      {t.scadenza && <span className={`text-xs ${t.scadenza < new Date() ? "text-red-700 font-semibold" : "text-amber-700"}`}> — entro {t.scadenza.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}</span>}
                      {t.utente && <span className="text-xs text-neutral-600"> · per {t.utente.nome}</span>}
                      {t.creatoDaNome && t.creatoDaId !== t.utenteId && <span className="text-xs text-neutral-500"> · da {t.creatoDaNome}</span>}
                      {t.descrizione && <span className="block text-xs text-neutral-600 whitespace-pre-line">{t.descrizione}</span>}
                    </span>
                    <form action={completaTaskCliente}>
                      <input type="hidden" name="id" value={t.id} />
                      <button className="btn-3d btn-3d-green text-[11px] px-2 py-1">✓ fatto</button>
                    </form>
                  </div>
                ))}
              </div>
            )}
            {taskCommesse.map(({ t, c }) => (
              <TaskCard key={t.id} task={t} pratica={{ numero: c.numeroTxt, cliente: cliente.nome }} />
            ))}
            {nTask === 0 && (
              <p className="text-sm text-neutral-500 bg-white rounded-xl border border-neutral-200 px-4 py-6 text-center">Nessun task aperto per questo cliente.</p>
            )}
          </div>
        )}

        {/* ── Appuntamenti ── */}
        {sez === "appuntamenti" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Link href={`/clienti/${cliente.id}?sez=appuntamenti&fissa=1#nuovo-appuntamento`} scroll={false} className="btn-3d btn-3d-green px-5 py-3 text-base">📅 Fissa un appuntamento</Link>
              <Link href={`/calendario?cliente=${cliente.id}`} className="btn-3d btn-3d-purple px-5 py-3 text-base">🗓 Apri il calendario</Link>
            </div>
            <div className="bg-white rounded-xl border border-neutral-200 divide-y divide-neutral-100">
              {[
                ...cliente.appuntamenti.map((a) => ({ id: a.id, data: a.dataOra, titolo: a.titolo || nomeTipoAppuntamento(a.tipo), chi: a.utente.nome, stato: a.stato, link: `/calendario/appuntamento/${a.id}`, esito: a.esito })),
                ...commesse.flatMap((c) => c.rilievi.map((r) => ({ id: r.id, data: r.dataOra, titolo: `Rilievo misure · ${c.numeroTxt}`, chi: null as string | null, stato: r.stato, link: `/commesse/${c.id}`, esito: null as string | null }))),
              ]
                .sort((a, b) => b.data.getTime() - a.data.getTime())
                .map((a) => (
                  <Link key={a.id} href={a.link} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm hover:bg-neutral-50">
                    <span>
                      <strong className="tabular-nums">{a.data.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "medium", timeStyle: "short" })}</strong> · <span className="underline">{a.titolo}</span>
                      {a.chi && <span className="text-neutral-500"> · {a.chi}</span>}
                      {a.esito && <span className="block text-xs text-neutral-600">esito: {a.esito}</span>}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">{a.stato.toLowerCase()}</span>
                  </Link>
                ))}
              {cliente.appuntamenti.length === 0 && commesse.every((c) => c.rilievi.length === 0) && (
                <p className="px-4 py-6 text-sm text-neutral-500 text-center">Nessun appuntamento.</p>
              )}
            </div>
            {/* il modulo si apre solo con «Fissa un appuntamento» */}
            {sp.fissa === "1" && (
            <section id="nuovo-appuntamento" className="card-fase scroll-mt-4" style={{ "--fase": "#7c3aed" } as React.CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2>📅 Fissa un appuntamento con {cliente.nome}</h2>
                <span className="flex items-center gap-3">
                  <Link href={`/calendario?cliente=${cliente.id}`} className="text-xs font-bold text-blue-800 underline">guarda prima il calendario →</Link>
                  <Link href={`/clienti/${cliente.id}?sez=appuntamenti`} scroll={false} className="text-xs font-bold text-neutral-600 underline">✕ chiudi</Link>
                </span>
              </div>
              <FormAppuntamento
                utenti={utentiCal} utenteId={cliente.responsabileId ?? utenteCorrente!.id} puoAssegnare={vedeTutti(utenteCorrente!)}
                data={`${aggiungiGiorni(chiaveGiorno(new Date()), 1)}T09:00`}
                cliente={{ id: cliente.id, nome: cliente.nome, email: cliente.email }} ritorno={`/clienti/${cliente.id}?sez=appuntamenti`} mailAttiva={await mailConfigurata()}
              />
            </section>
            )}
          </div>
        )}

        {/* ── Ordini e bolle ── */}
        {sez === "acquisti" && vediAcquisti && (
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-xs text-neutral-600">
                <tr><th className="text-left px-4 py-2">Ordine</th><th className="text-left px-2">Fornitore</th><th className="text-left px-2">Commessa</th><th className="text-left px-2">Data</th><th className="text-left px-2">Stato</th></tr>
              </thead>
              <tbody>
                {ordini.map((o) => {
                  const st = statoOrdine(o.stato);
                  const c = commesse.find((x) => x.id === o.commessaId);
                  return (
                    <tr key={o.id} className="border-t border-neutral-100 hover:bg-neutral-50">
                      <td className="px-4 py-2 font-semibold"><Link href={`/ordini-fornitori/${o.id}`} className="underline">{o.numero}/{o.anno}</Link></td>
                      <td className="px-2">{o.fornitore.ragioneSociale}</td>
                      <td className="px-2">{c && <Link href={`/commesse/${c.id}`} className="text-blue-700 underline">{c.numeroTxt}</Link>}</td>
                      <td className="px-2 tabular-nums">{o.dataOrdine.toLocaleDateString("it-IT")}</td>
                      <td className="px-2"><span className="text-[11px] px-2 py-0.5 rounded text-white font-semibold" style={{ background: st.colore }}>{st.nome}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {ordini.length === 0 && <p className="px-4 py-6 text-sm text-neutral-500 text-center">Nessun ordine fornitore sulle pratiche di questo cliente.</p>}
            <p className="px-4 py-2 text-xs text-neutral-500 border-t border-neutral-100">Bolle e fatture dei fornitori collegate sono nella sezione File e nella scheda di ogni commessa.</p>
          </div>
        )}

        {/* ── Storico BConsole ── */}
        {sez === "bconsole" && (
          <div className="space-y-4">
            <p className="text-xs text-neutral-600">Dati portati da BConsole (offerte, ordini e fatture del 2026, progetti/commesse). Sono in sola lettura: il lavoro nuovo si fa nelle offerte e pratiche del CRM.</p>
            <div className="grid grid-cols-3 gap-2 [&>*]:min-w-0">
              {([["Fatturato", storico.totali.fatturato], ["Pagato", storico.totali.incassato], ["Da incassare", storico.totali.residuo]] as const).map(([t, v]) => (
                <div key={t} className="rounded-lg border border-neutral-200 bg-white px-3 py-2"><p className="text-xs text-neutral-600">{t}</p><p className="truncate text-lg font-extrabold">{eur(v)}</p></div>
              ))}
            </div>
            {([["📄 Offerte BConsole", storico.offerte], ["🤝 Ordini clienti BConsole", storico.ordini]] as const).map(([titolo, elenco]) => elenco.length > 0 && (
              <div key={titolo} className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <p className="border-b border-neutral-100 px-4 py-2 text-sm font-bold">{titolo}</p>
                <div className="divide-y divide-neutral-100">
                  {elenco.map((d) => (
                    <details key={d.id} className="group">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-0.5 px-4 py-1.5 text-sm hover:bg-neutral-50 md:grid md:grid-cols-[110px_90px_minmax(0,1fr)_110px_110px] md:gap-2">
                        <span className="font-semibold"><span className="mr-1 inline-block text-neutral-400 transition-transform group-open:rotate-90">▶</span>{d.numero}</span>
                        <span className="tabular-nums">{d.data ? d.data.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—"}</span>
                        <span className="truncate">{[d.riferimento, d.marchio].filter(Boolean).join(" · ") || "—"}</span>
                        <span className="text-xs text-neutral-600">{d.stato ?? "—"}</span>
                        <span className="text-right tabular-nums">{eur(d.totale || d.imponibile)}</span>
                      </summary>
                      <div className="bg-neutral-50/70 px-4 pb-3 pt-1 text-xs">
                        <p className="mb-1 text-neutral-600">
                          {[d.agente && `venditore ${d.agente}`, d.pagamento && `pagamento: ${d.pagamento}`, d.offertaRif && `dall'offerta ${d.offertaRif}`, d.progetto && `progetto ${d.progetto}`, `imponibile ${eur(d.imponibile)}`].filter(Boolean).join(" · ")}
                        </p>
                        {d.righe.length > 0 ? (
                          <table className="w-full">
                            <tbody>
                              {d.righe.map((r, i) => (
                                <tr key={i} className="border-t border-neutral-200 align-top">
                                  <td className="py-1 pr-2 whitespace-pre-line">{r.dsc}</td>
                                  <td className="py-1 pr-2 text-right tabular-nums">{r.qta ?? ""}</td>
                                  <td className="py-1 pr-2 text-right tabular-nums">{r.imponibile ? eur(r.imponibile) : ""}</td>
                                  <td className="py-1 text-right">{r.iva ?? ""}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : <p className="text-neutral-500">Righe non disponibili.</p>}
                        {d.tipo === "ORDINE" && (d.commessaId ? (
                          <p className="mt-2"><Link href={`/commesse/${d.commessaId}`} className="font-semibold text-blue-800 underline">✓ Preso in carico nel CRM: pratica {praticheBC.get(d.commessaId) ?? ""}</Link></p>
                        ) : fasiFlusso.length > 0 ? (
                          <form action={prendiInCaricoOrdineBC} className="mt-2 flex flex-wrap items-end gap-2 rounded-md border border-orange-200 bg-orange-50 p-2">
                            <input type="hidden" name="docId" value={d.id} /><input type="hidden" name="ritorno" value={`/clienti/${cliente.id}?sez=bconsole`} />
                            <label className="font-semibold">A che punto è il lavoro? Riparte da
                              <select name="fase" defaultValue="FATT_ACCONTO" className="mt-0.5 block rounded border border-neutral-300 px-2 py-1 text-xs">
                                {fasiFlusso.map((f) => <option key={f.chiave} value={f.chiave}>{f.nome}</option>)}
                              </select>
                            </label>
                            <button className="btn-3d btn-3d-orange px-3 py-1.5 text-xs">🛠️ Prendi in carico nel CRM</button>
                            <span className="text-[11px] text-neutral-600">Crea la pratica con le fatture BConsole del progetto{d.progetto ? ` ${d.progetto}` : ""} e manda il task all&apos;ufficio di quella fase. Se l&apos;acconto è già pagato, la «Fattura acconto» si chiude da sola.</span>
                          </form>
                        ) : null)}
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            ))}
            {storico.progetti.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <p className="border-b border-neutral-100 px-4 py-2 text-sm font-bold">📁 Progetti / commesse BConsole</p>
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-600"><tr><th className="px-4 py-1.5 text-left">N.</th><th className="px-2 text-left">Lavoro</th><th className="px-2 text-left">Marchio</th><th className="px-2 text-left">Iniziato</th><th className="px-2 text-left">Stato</th><th className="px-2 text-right">Valore</th></tr></thead>
                  <tbody>
                    {storico.progetti.map((pr) => (
                      <tr key={pr.numero} className="border-t border-neutral-100">
                        <td className="px-4 py-1.5 font-semibold">{pr.numero}</td><td className="px-2">{pr.descrizione ?? "—"}</td><td className="px-2">{pr.tipologia ?? "—"}</td>
                        <td className="px-2 tabular-nums">{pr.creatoIl ? pr.creatoIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—"}</td><td className="px-2">{pr.stato ?? "—"}</td>
                        <td className="px-2 text-right tabular-nums">{pr.totaleOfferto ? eur(pr.totaleOfferto) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {storico.fatture.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <p className="border-b border-neutral-100 px-4 py-2 text-sm font-bold">🧾 Fatture di vendita</p>
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-600"><tr><th className="px-4 py-1.5 text-left">Fattura</th><th className="px-2 text-left">Data</th><th className="px-2 text-left">Riferimento</th><th className="px-2 text-right">Totale</th><th className="px-2 text-right">Pagato</th><th className="px-2 text-right">Resta</th></tr></thead>
                  <tbody>
                    {storico.fatture.map((f) => (
                      <tr key={f.id} className="border-t border-neutral-100">
                        <td className="px-4 py-1.5 font-semibold">{f.numero}{f.tipo === "TD04" ? " (nota di credito)" : ""}</td>
                        <td className="px-2 tabular-nums">{f.data.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}</td>
                        <td className="px-2">{[f.descrizione, f.progetto && `progetto ${f.progetto}`].filter(Boolean).join(" · ") || "—"}</td>
                        <td className="px-2 text-right tabular-nums">{eur(f.totale)}</td>
                        <td className="px-2 text-right tabular-nums text-green-800">{f.incassato ? eur(f.incassato) : "—"}</td>
                        <td className={`px-2 text-right tabular-nums ${f.residuo > 0.5 ? "font-semibold text-red-700" : ""}`}>{f.residuo > 0.5 ? eur(f.residuo) : "✓"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── File ── */}
        {sez === "file" && (
          <div>
            <Documenti entita="CLIENTE" entitaId={cliente.id} titolo="Documenti del cliente" />
            <DocumentiCorrelati
              gruppi={(await correlatiCliente(utenteCorrente, cliente.id)).filter((g) => g.entita !== "CLIENTE")}
              titolo="Documenti delle pratiche (offerte, commesse, ordini, bolle, fatture)"
            />
          </div>
        )}

        {/* ── Anagrafica ── */}
        {sez === "anagrafica" && (
          <SchedaClienteTabs
            cliente={cliente}
            utenti={await prisma.utente.findMany({ where: { OR: [{ stato: "ATTIVO" }, ...(cliente.responsabileId ? [{ id: cliente.responsabileId }] : [])] }, orderBy: { nome: "asc" } })}
            altriClienti={await prisma.cliente.findMany({
              where: { id: { not: cliente.id } },
              select: { id: true, nome: true, comune: true },
              orderBy: { nome: "asc" },
              take: 500,
            })}
          />
        )}
        {sez === "anagrafica" && puo(utenteCorrente, "clienti") && (async () => {
          const consensi = await prisma.consensoMarketing.findMany({ where: { clienteId: cliente.id }, orderBy: { createdAt: "desc" }, take: 20 });
          const attivo = !!cliente.consensoMarketingIl && !cliente.disiscritto;
          const quando = (d: Date) => d.toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
          return (
            <div id="consenso" className="card-fase p-4 mt-4 space-y-3">
              <h2 className="text-lg font-black">🔒 Consenso al marketing</h2>
              <p className="text-sm">
                {attivo ? <span className="font-bold text-emerald-700">✓ Consenso dato il {quando(cliente.consensoMarketingIl!)}</span>
                  : cliente.disiscritto ? <span className="font-bold text-red-700">✕ Si è disiscritto: niente email promozionali</span>
                  : <span className="font-bold text-amber-700">Nessun consenso registrato: niente aperture/clic tracciati</span>}
              </p>
              {consensi.length > 0 && (
                <ul className="text-xs text-neutral-600 space-y-1">
                  {consensi.map((c) => (
                    <li key={c.id}>{quando(c.createdAt)} — <b>{c.stato === "CONCESSO" ? "Consenso" : "Revoca"}</b> ({FONTI_CONSENSO[c.fonte] ?? c.fonte}){c.utenteNome ? ` · ${c.utenteNome}` : ""}{c.versioneInformativa ? ` · informativa ${c.versioneInformativa}` : ""}</li>
                  ))}
                </ul>
              )}
              <form action={registraConsensoCliente} className="flex flex-wrap items-end gap-2 text-sm">
                <input type="hidden" name="clienteId" value={cliente.id} />
                <label className="flex flex-col text-xs font-bold">Cosa registro
                  <select name="stato" className="border rounded px-2 py-1 font-normal"><option value="CONCESSO">Ha dato il consenso</option><option value="REVOCATO">Ha revocato il consenso</option></select>
                </label>
                <label className="flex flex-col text-xs font-bold">Come
                  <select name="fonte" className="border rounded px-2 py-1 font-normal">
                    <option value="CONTRATTO">Firmato nel contratto</option><option value="MODULO_CARTACEO">Modulo cartaceo</option><option value="A_VOCE">A voce (annotato)</option><option value="MANUALE">Altro</option>
                  </select>
                </label>
                <button className="btn-3d btn-3d-green px-4 py-2">Registra</button>
              </form>
              <p className="text-xs text-neutral-500">Informativa pubblica: <Link href="/privacy" className="underline" target="_blank">/privacy</Link></p>
            </div>
          );
        })()}
        {sez === "anagrafica" && puo(utenteCorrente, "clienti.elimina") && (async () => {
          const blocchi = await bloccaEliminazioneCliente(cliente.id);
          return (
            <div id="elimina" className="mt-6 rounded-lg border border-red-200 bg-red-50/50 p-4 text-sm">
              <p className="font-semibold text-red-900">🗑 Elimina il cliente</p>
              {sp.errore && <p className="mt-1 text-red-800">⚠️ {sp.errore}</p>}
              {blocchi.length > 0 ? (
                <p className="mt-1 text-neutral-700">Non si può eliminare: ha {blocchi.join(", ")}. Si elimina solo un cliente senza lavoro collegato.</p>
              ) : (
                <form action={eliminaCliente} className="mt-2 flex flex-wrap items-center gap-3">
                  <input type="hidden" name="id" value={cliente.id} />
                  <input type="hidden" name="ritorno" value={`/clienti/${cliente.id}?sez=anagrafica#elimina`} />
                  <BottoneConferma messaggio={`Eliminare il cliente «${cliente.nome}»? Spariscono anche contatti, indirizzi, attività e appuntamenti. Non si può annullare.`} className="btn-3d btn-3d-red px-4 py-1.5 text-sm">Elimina definitivamente</BottoneConferma>
                  <span className="text-xs text-neutral-600">Spariscono anche contatti, indirizzi, attività e appuntamenti. Il lead da cui è nato resta.</span>
                </form>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
