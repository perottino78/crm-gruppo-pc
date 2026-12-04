export const dynamic = "force-dynamic";

import { puo } from "@/lib/permessi/catalogo";
import PagamentiOrdine from "@/components/ordini/PagamentiOrdine";
import { statiPagamentoOrdini } from "@/lib/ordini/pagamenti-fornitori-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { assicuraModelliPronti } from "@/lib/ordini/schede-server";
import { puoGestireOrdini, fileRilievo, documentiProgetto, cartellaConsentita, nominativoCliente, firmaOrdine, EMAIL_ORDINI } from "@/lib/ordini/server";
import { statoOrdine, numeroOrdine, totaleOrdine, importoRiga } from "@/lib/ordini/calcoli";
import { BRANDS } from "@/lib/brands";
import {
  salvaTestataOrdine, salvaRigaOrdineFornitore, aggiungiRigaAOrdine, togliRigaDaOrdine, segnaOrdineInviatoAMano,
  registraConfermaFornitore, segnaOrdineRicevuto, registraArrivi, annullaOrdine, spostaRigaAFornitore,
} from "@/app/ordini-actions";
import InviaOrdine from "@/components/ordini/InviaOrdine";
import Documenti from "@/components/documenti/Documenti";
import { aggiungiArticoloAOrdine } from "@/app/articoli-actions";
import { creaSchedaProduzione } from "@/app/schede-produzione-actions";
import ModuloScheda from "@/components/ordini/ModuloScheda";
import { assicuraArticoliLegno } from "@/lib/ordini/legno-server";
import { salvaLegnoInOrdine, salvaAngolariInOrdine } from "@/app/schede-produzione-actions";
import { valoriAngolari } from "@/lib/ordini/angolari";
import { misureDaModulo, conMisureDefinitive } from "@/lib/ordini/misure";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const dataIt = (d?: Date | null) => (d ? d.toLocaleDateString("it-IT") : "—");
const iso = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const inp = "border border-neutral-300 rounded px-2 py-1 text-sm";

export default async function OrdineFornitorePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; errore?: string; scheda?: string; passo?: string }> }) {
  const u = await getCurrentUser();
  if (!u || !puoGestireOrdini(u)) notFound();
  const { id } = await params;
  const o = await prisma.ordineFornitore.findUnique({ where: { id }, include: { fornitore: true, commessa: { include: { cliente: true } }, righe: { orderBy: { createdAt: "asc" } } } });
  if (!o) notFound();
  await assicuraModelliPronti();
  await assicuraArticoliLegno();
  // angolari: righe già salvate o proposta dai legni dell'ordine e del materiale della pratica (anche quelli aggiunti dal rilevatore)
  const legniPratica = o.commessaId ? await prisma.rigaOrdine.findMany({ where: { commessaId: o.commessaId, OR: [{ codice: { startsWith: "LEGNO-" } }, { codice: { startsWith: "ANGALL-" } }] }, select: { codice: true, quantita: true, ordineFornitoreId: true } }) : [];
  // legno: le righe LEGNO-… dell'ordine; se non ce ne sono, quello messo nel materiale della pratica (anche dal rilevatore) e non ancora in un ordine
  const righeLegno = o.righe.some((r) => r.codice?.startsWith("LEGNO-")) ? o.righe : legniPratica.filter((r) => !r.ordineFornitoreId);
  const ap = valoriAngolari(o.righe, legniPratica.filter((r) => !r.ordineFornitoreId || r.ordineFornitoreId === o.id));
  const angolariIniziali = { iniziali: ap.valori, proposta: ap.proposta };
  const msg = await searchParams;
  // misure scritte nei moduli compilati della pratica (e di questo ordine): si propongono come misure definitive di ogni riga
  const moduliCompilati = await prisma.documento.findMany({ where: { OR: [...(o.commessaId ? [{ entita: "COMMESSA", entitaId: o.commessaId }] : []), { entita: "ORDINE_FORNITORE", entitaId: o.id }], cartella: { in: ["Schede produzione", "Generale"] }, mime: "text/html", NOT: { dati: { equals: Prisma.DbNull } } }, select: { nome: true, dati: true }, orderBy: { createdAt: "desc" }, take: 5 });
  const misureModulo = moduliCompilati.flatMap((d) => misureDaModulo(d.dati as Record<string, string>).map((m) => ({ ...m, modulo: d.nome })));
  const emailInviate = await prisma.emailOrdine.findMany({ where: { ordineFornitoreId: o.id }, orderBy: { createdAt: "desc" }, take: 20 });
  const docEmail = await prisma.documento.findMany({ where: { id: { in: emailInviate.flatMap((e) => e.allegatiDocIds) } }, select: { id: true, nome: true } });
  const bozzaAperta = o.stato === "BOZZA";
  // per spostare una riga: prima i fornitori che hanno già una bozza per questa commessa, poi tutti gli altri
  const [fornitori, altreBozze] = bozzaAperta ? await Promise.all([
    prisma.soggetto.findMany({ where: { ruoli: { has: "FORNITORE" }, attivo: true, id: { not: o.fornitoreId } }, select: { id: true, ragioneSociale: true }, orderBy: { ragioneSociale: "asc" } }),
    o.commessaId ? prisma.ordineFornitore.findMany({ where: { commessaId: o.commessaId, stato: "BOZZA", id: { not: o.id } }, select: { fornitoreId: true, numero: true, anno: true } }) : Promise.resolve([]),
  ]) : [[], []];
  const conBozza = new Map(altreBozze.map((b) => [b.fornitoreId, numeroOrdine(b)]));
  const catalogo = await prisma.articolo.findMany({ where: { fornitoreId: o.fornitoreId, attivo: true }, select: { codice: true, descrizione: true, codiceFornitore: true }, orderBy: { codice: "asc" }, take: 3000 });
  const [modelliScheda, schedeCreate] = await Promise.all([
    prisma.schedaProduzioneModello.findMany({ where: { attivo: true, OR: [{ fornitoreId: null }, { fornitoreId: o.fornitoreId }] }, orderBy: { nome: "asc" } }),
    o.commessaId
      ? prisma.documento.findMany({ where: { entita: "COMMESSA", entitaId: o.commessaId, cartella: "Schede produzione" }, select: { id: true, nome: true, createdAt: true, caricatoDaNome: true }, orderBy: { createdAt: "desc" }, take: 10 })
      : prisma.documento.findMany({ where: { entita: "ORDINE_FORNITORE", entitaId: o.id, mime: "text/html" }, select: { id: true, nome: true, createdAt: true, caricatoDaNome: true }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const modelloScelto = msg.scheda ? modelliScheda.find((m) => m.id === msg.scheda) ?? null : null;
  const s = statoOrdine(o.stato);
  const bozza = o.stato === "BOZZA", annullato = o.stato === "ANNULLATO";
  // pagamento al fornitore (Ugo 2/12/2026): acconto alla conferma, saldo prima della spedizione
  const statoPag = (await statiPagamentoOrdini([o])).get(o.id)!;
  // pagina a passi (Ugo 21/11/2026): si vede un passo alla volta; ?passo=righe|modulo|invio|conferma|arrivo|documenti
  const PASSI = [
    { k: "righe", n: "Righe e dati", i: "📋", fatto: o.righe.length > 0, attivo: true },
    { k: "modulo", n: "Modulo del fornitore", i: "📐", fatto: schedeCreate.length > 0, attivo: true },
    { k: "invio", n: "Invio", i: "✉️", fatto: !bozza, attivo: o.righe.length > 0 },
    { k: "conferma", n: "Conferma del fornitore", i: "🧾", fatto: o.totaleConfermato !== null || !!o.numeroConfermaFornitore, attivo: !bozza },
    { k: "pagamento", n: "Pagamento", i: "💳", fatto: ["PAGATO", "SALTATO"].includes(statoPag.stato), attivo: !bozza },
    { k: "arrivo", n: "Arrivo merce", i: "🚚", fatto: o.righe.length > 0 && o.righe.every((r) => r.arrivato), attivo: !bozza },
    { k: "documenti", n: "Documenti", i: "📎", fatto: false, attivo: true },
  ];
  const passo = PASSI.find((x) => x.k === msg.passo)?.k ?? (msg.scheda ? "modulo" : bozza ? "righe" : "conferma");
  const viPasso = (k: string) => `/ordini-fornitori/${o.id}?passo=${k}`;
  const attivi = PASSI.filter((x) => x.attivo);
  const posizione = attivi.findIndex((x) => x.k === passo);
  const t = totaleOrdine(o.righe);
  const nr = numeroOrdine(o);
  const emailForn = o.fornitore.emailOrdini ?? o.fornitore.email ?? "";
  const rilievo = await fileRilievo(o.commessaId, false);
  // i file del rilievo salvati anche in cartella («Rilievi misura», «Foto rilievi») compaiono già tra i «file del rilievo»: niente doppioni
  const nomiRilievo = new Set(rilievo.map((f) => f.nome));
  const docProgetto = (await documentiProgetto(o.commessaId, false)).filter((d) => cartellaConsentita(u, d.cartella)).filter((d) => !(["Rilievi misura", "Foto rilievi"].includes(d.cartella) && nomiRilievo.has(d.nome.replace(/[^\w.\- ]+/g, "_"))));
  const oggetto = `Ordine ${nr} - ${o.divisione === "Work & Services" ? "Work & Services S.r.l." : "P&C S.r.l."}${o.clienteFinale ? ` - rif. ${nominativoCliente(o.clienteFinale)}` : o.commessa ? ` - rif. Commessa ${o.commessa.numero}/${o.commessa.anno}` : ""}`;
  const testo = `Buongiorno,\n\nin allegato il nostro ordine n. ${nr}${rilievo.length ? " con il rilievo misure" : ""}${o.consegnaRichiesta ? ` con consegna richiesta entro il ${dataIt(o.consegnaRichiesta)}` : ""}.\nVi chiediamo cortesemente di inviarci conferma d'ordine con prezzi e data di consegna, citando il nostro numero d'ordine, rispondendo a ${EMAIL_ORDINI()}.\n\nGrazie, cordiali saluti`;
  const fo = firmaOrdine(u, o.divisione);

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/ordini-fornitori" className="btn-indietro">← Ordini fornitori</Link>
          <h1 className="text-2xl font-bold text-neutral-900">Ordine fornitore {nr}</h1>
          <p className="text-sm text-neutral-700"><b>{o.fornitore.ragioneSociale}</b> · del {dataIt(o.dataOrdine)} · {o.divisione ?? "P&C"}{o.creatoDaNome ? ` · emesso da ${o.creatoDaNome}` : ""}
            {o.commessa && <> · commessa <Link href={`/commesse/${o.commessaId}#acquisti`} className="underline">{o.commessa.numero}/{o.commessa.anno} ({o.commessa.cliente.nome})</Link></>}</p>
        </div>
        <span className="text-sm px-3 py-1 rounded-full text-white" style={{ background: s.colore }}>{s.nome}</span>
      </div>
      {/* scorciatoie per l'ufficio ordini (richiesta di Ugo 20/11/2026): i moduli di rilievo interattivi e il rilievo della pratica */}
      {!annullato && (
        <div className="flex flex-wrap gap-2">
          {o.commessaId && <Link href={`/commesse/${o.commessaId}?passo=RILIEVO#rilievo`} className="btn-3d btn-3d-outline px-3 py-1.5 text-xs">📏 Rilievo della pratica (misure, PDF, foto)</Link>}
        </div>
      )}
      {msg.ok && <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {msg.ok}</p>}
      {msg.errore && <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{msg.errore}</p>}
      {o.inviatoIl && <p className="text-xs text-neutral-600">Inviato il {o.inviatoIl.toLocaleString("it-IT")} {o.inviatoA ? `a ${o.inviatoA}` : ""} ({o.modalitaInvio === "EMAIL" ? "email dal CRM" : "a mano"}) da {o.inviatoDaNome}</p>}

      {/* passi dell'ordine: si vede solo quello che serve in quel momento */}
      {!annullato && (
        <nav aria-label="Passi dell'ordine" className="flex flex-wrap gap-1.5">
          {PASSI.map((x) => x.attivo ? (
            <Link key={x.k} href={viPasso(x.k)} aria-current={x.k === passo ? "step" : undefined}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${x.k === passo ? "border-blue-600 bg-blue-600 text-white" : x.fatto ? "border-green-400 bg-green-50 text-green-900" : "border-neutral-300 bg-white text-neutral-700"}`}>
              {x.fatto && x.k !== passo ? "✓" : x.i} {x.n}
            </Link>
          ) : (
            <span key={x.k} className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm font-semibold text-neutral-400" title="Disponibile dopo l'invio dell'ordine">{x.i} {x.n}</span>
          ))}
        </nav>
      )}

      {passo === "righe" && (
        <>
      <section className="bg-white border border-neutral-200 rounded-lg p-4">
        <h2 className="font-bold mb-2">Dati dell&apos;ordine</h2>
        <form action={salvaTestataOrdine} className="grid md:grid-cols-3 gap-2">
          <input type="hidden" name="id" value={o.id} />
          <label className="text-xs font-semibold">Consegna richiesta<input type="date" name="consegnaRichiesta" defaultValue={iso(o.consegnaRichiesta)} className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold">Società / divisione<select name="divisione" defaultValue={o.divisione ?? "P&C"} className={`${inp} w-full`}>{BRANDS.map((b) => <option key={b.nome}>{b.nome}</option>)}</select></label>
          <label className="text-xs font-semibold">Trasporto<input name="trasporto" defaultValue={o.trasporto ?? ""} placeholder="es. a cura del fornitore / vettore" className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold md:col-span-2">Cliente finale <span className="font-normal text-neutral-500">(al fornitore va solo il nominativo, non l'indirizzo)</span><input name="clienteFinale" defaultValue={o.clienteFinale ?? ""} className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold">Indirizzo di consegna<input name="indirizzoSpedizione" defaultValue={o.indirizzoSpedizione ?? ""} className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold md:col-span-3">Riferimento<input name="riferimento" defaultValue={o.riferimento ?? ""} className={`${inp} w-full`} /></label>
          <label className="text-xs font-semibold md:col-span-3">Note per il fornitore (stampate sull&apos;ordine)<textarea name="note" defaultValue={o.note ?? ""} rows={2} className={`${inp} w-full`} /></label>
          {!annullato && <div><button className="btn-3d btn-3d-blue text-sm px-3 py-1.5">Salva dati</button></div>}
        </form>
      </section>

      <section className="bg-white border border-neutral-200 rounded-lg p-4">
        <h2 className="font-bold mb-2">Righe ({o.righe.length}){t.totale ? ` · totale imponibile ${eur(t.totale)}` : ""}{t.righeSenzaPrezzo && t.totale ? ` (${t.righeSenzaPrezzo} senza prezzo)` : ""}</h2>
        <div className="space-y-2">
          {o.righe.map((r, i) => (
            <div key={r.id}>
            <form action={salvaRigaOrdineFornitore} className={`border rounded p-2 grid grid-cols-2 md:grid-cols-12 gap-1.5 items-end ${r.arrivato ? "bg-green-50 border-green-300" : "border-neutral-200"}`}>
              <input type="hidden" name="rigaId" value={r.id} />
              <span className="text-xs font-bold text-neutral-500 md:col-span-12">Riga {i + 1}{r.arrivato ? ` · arrivata il ${dataIt(r.arrivatoIl)}` : ""}{r.costoPrevisto !== null ? ` · costo previsto da listino ${eur(r.costoPrevisto)}` : ""}</span>
              <label className="text-[11px] md:col-span-2">Codice<input name="codice" defaultValue={r.codice ?? ""} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-2">Cod. fornitore<input name="codiceFornitore" defaultValue={r.codiceFornitore ?? ""} className={`${inp} w-full`} /></label>
              <label className="text-[11px] col-span-2 md:col-span-8">Descrizione<input name="descrizione" defaultValue={r.descrizione} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-1">Q.tà<input name="quantita" defaultValue={r.quantita} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-1">UM<input name="um" defaultValue={r.um ?? "pz"} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-2">Prezzo unit. €<input name="prezzoAcquisto" defaultValue={r.prezzoAcquisto ?? ""} placeholder="facoltativo" className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-1">Sconto %<input name="scontoAcquisto" defaultValue={r.scontoAcquisto ?? ""} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-4">Note riga<input name="note" defaultValue={r.note ?? ""} className={`${inp} w-full`} /></label>
              <label className="text-[11px] md:col-span-12">📐 Misure definitive di produzione <span className="text-neutral-500">(vanno nell&apos;ordine, nella conferma e in fattura al posto di quelle di preventivo{misureModulo.length ? "; scegli dal modulo o scrivile" : ""})</span>
                <input name="misureDefinitive" list={`misure-${r.id}`} defaultValue={r.misureDefinitive ?? ""} placeholder="es. 1200×1400 mm" className={`${inp} w-full border-sky-300`} />
                <datalist id={`misure-${r.id}`}>{misureModulo.map((m, k) => <option key={k} value={m.misure}>{m.etichetta}{m.quantita ? ` (q.tà ${m.quantita})` : ""}</option>)}</datalist>
                {r.misureDefinitive && <span className="block text-[10px] text-sky-800">✔ {r.misureDefinitiveDa}{r.misureDefinitiveIl ? ` · ${dataIt(r.misureDefinitiveIl)}` : ""}</span>}
              </label>
              <span className="text-xs md:col-span-1">{importoRiga(r) !== null ? eur(importoRiga(r)!) : ""}</span>
              {!annullato && <div className="flex gap-2 md:col-span-2"><button className="btn-3d btn-3d-blue text-[11px] px-2 py-1">salva</button>
                {bozza && <button formAction={togliRigaDaOrdine} className="text-[11px] text-red-700 underline">togli</button>}</div>}
            </form>
            {bozza && fornitori.length > 0 && (
              <details className="ml-2 mt-0.5">
                <summary className="text-[11px] text-blue-800 cursor-pointer">↪ Ordina questa riga da un altro fornitore</summary>
                <form action={spostaRigaAFornitore} className="flex flex-wrap items-center gap-1.5 mt-1">
                  <input type="hidden" name="rigaId" value={r.id} />
                  <select name="nuovoFornitoreId" required defaultValue="" className={`${inp} min-w-64`}>
                    <option value="" disabled>Scegli il fornitore…</option>
                    {conBozza.size > 0 && <optgroup label="Hanno già un ordine in bozza per questa commessa">
                      {fornitori.filter((f) => conBozza.has(f.id)).map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale} (ordine {conBozza.get(f.id)})</option>)}
                    </optgroup>}
                    <optgroup label="Tutti i fornitori">
                      {fornitori.filter((f) => !conBozza.has(f.id)).map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale}</option>)}
                    </optgroup>
                  </select>
                  <button className="btn-3d btn-3d-amber text-[11px] px-2 py-1">Sposta</button>
                  <span className="text-[11px] text-neutral-500">Va nella sua bozza per questa commessa o in un nuovo ordine. Solo per questo ordine: il fornitore abituale del prodotto non cambia.</span>
                </form>
              </details>
            )}
            </div>
          ))}
          {o.righe.length === 0 && <p className="text-sm text-neutral-500">Nessuna riga: aggiungile qui sotto.</p>}
        </div>
        {!annullato && !["EVASO"].includes(o.stato) && catalogo.length > 0 && (
          <form action={aggiungiArticoloAOrdine} className="mt-3 flex flex-wrap gap-1.5 items-end border-t border-neutral-200 pt-3">
            <input type="hidden" name="ordineId" value={o.id} />
            <span className="text-xs font-bold w-full">+ Dal catalogo articoli di {o.fornitore.ragioneSociale} ({catalogo.length})</span>
            <input name="articolo" list={`cat-${o.id}`} required placeholder="Scrivi codice o descrizione e scegli…" className={`${inp} flex-1 min-w-64`} />
            <datalist id={`cat-${o.id}`}>{catalogo.map((a) => <option key={a.codice} value={`${a.codice} — ${a.descrizione}${a.codiceFornitore ? ` [${a.codiceFornitore}]` : ""}`} />)}</datalist>
            <input name="quantita" placeholder="Q.tà" defaultValue="1" className={`${inp} w-16`} />
            <button className="btn-3d btn-3d-purple text-[11px] px-2 py-1">Aggiungi</button>
            <span className="text-[11px] text-neutral-500 w-full">Codice fornitore, prezzo di listino e sconto arrivano dall&apos;anagrafica articoli.</span>
          </form>
        )}
        {!annullato && !["EVASO"].includes(o.stato) && (
          <form action={aggiungiRigaAOrdine} className="mt-3 grid grid-cols-2 md:grid-cols-12 gap-1.5 items-end border-t border-neutral-200 pt-3">
            <input type="hidden" name="ordineId" value={o.id} />
            <span className="text-xs font-bold md:col-span-12">+ Aggiungi riga</span>
            <input name="codice" placeholder="Codice" className={`${inp} md:col-span-2`} />
            <input name="codiceFornitore" placeholder="Cod. fornitore" className={`${inp} md:col-span-2`} />
            <input name="descrizione" required placeholder="Descrizione" className={`${inp} col-span-2 md:col-span-4`} />
            <input name="quantita" placeholder="Q.tà" defaultValue="1" className={`${inp} md:col-span-1`} />
            <input name="um" placeholder="UM" defaultValue="pz" className={`${inp} md:col-span-1`} />
            <input name="prezzoAcquisto" placeholder="Prezzo €" className={`${inp} md:col-span-1`} />
            <button className="btn-3d btn-3d-purple text-[11px] px-2 py-1 md:col-span-1">Aggiungi</button>
          </form>
        )}
      </section>

        </>
      )}

      {passo === "modulo" && !annullato && (
        <section id="scheda-produzione" className="bg-white border border-neutral-200 rounded-lg p-4 scroll-mt-4">
          <h2 className="font-bold mb-1">📐 Modulo di rilievo / scheda di produzione per il fornitore (misure definitive)</h2>
          {msg.scheda && msg.ok && <p className="mb-2 rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {msg.ok}</p>}
          {msg.scheda && msg.errore && <p className="mb-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{msg.errore}</p>}
          <p className="mb-2 text-xs text-neutral-600">Scegli il modulo del fornitore (es. NEW LIPARI, SEEGLASS), compila le misure e salva: la scheda va nella cartella «Schede produzione» della pratica e la alleghi con «Invia ordine».</p>
          {modelliScheda.length === 0 ? (
            <p className="text-sm text-neutral-600">Nessun modello di scheda per questo fornitore. <Link href="/ordini-fornitori/schede?nuovo=1" className="underline text-blue-800">Crea il primo modello</Link>.</p>
          ) : (
            <>
              <form method="get" className="flex flex-wrap items-end gap-2 mb-2">
                <label className="text-xs font-semibold">Modello
                  <select name="scheda" defaultValue={modelloScelto?.id ?? ""} className={`${inp} block`}>
                    <option value="">Scegli…</option>
                    {modelliScheda.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                  </select>
                </label>
                <button className="btn-3d btn-3d-outline text-sm px-3 py-1.5">Apri</button>
                <Link href="/ordini-fornitori/schede" className="text-xs underline text-blue-800">gestisci i modelli</Link>
              </form>
              {modelloScelto && (
                <ModuloScheda azione={creaSchedaProduzione} nascosti={[{ name: "ordineId", value: o.id }]} modello={modelloScelto} righeLegno={righeLegno} angolariIniziali={angolariIniziali}
                  salvaLegno={salvaLegnoInOrdine} salvaAngolari={salvaAngolariInOrdine} modificabile={["BOZZA", "INVIATO", "CONFERMATO"].includes(o.stato)}
                  nota="Il CRM aggiunge da solo ordine, cliente, pratica, consegna, tabella del materiale (senza prezzi) e le misure del rilievo. La scheda finisce tra i documenti da allegare all'invio dell'ordine." />
              )}
            </>
          )}
          {schedeCreate.length > 0 && (
            <ul className="mt-3 text-sm divide-y divide-neutral-100">
              {schedeCreate.map((d) => (
                <li key={d.id} className="py-1 flex flex-wrap items-center gap-3"><a href={`/api/documenti/${d.id}`} target="_blank" rel="noopener" className="text-blue-800 underline">📄 {d.nome}</a><span className="text-xs text-neutral-500">{d.createdAt.toLocaleString("it-IT", { timeZone: "Europe/Rome" })}{d.caricatoDaNome ? ` · ${d.caricatoDaNome}` : ""}</span></li>
              ))}
            </ul>
          )}
        </section>
      )}

      {passo === "invio" && o.righe.length > 0 && (
        <section className="bg-white border border-neutral-200 rounded-lg p-4">
          <h2 className="font-bold mb-1">📐 Riepilogo materiali e misure (come va al fornitore)</h2>
          <ul className="text-sm space-y-0.5">
            {o.righe.map((r) => (
              <li key={r.id}>{r.quantita} × {conMisureDefinitive(r.descrizione, r.misureDefinitive)}{r.misureDefinitive ? <span className="text-xs text-sky-800"> ✔ definitive</span> : misureModulo.length ? <span className="text-xs text-amber-800"> · misure di preventivo (nessuna misura definitiva scelta)</span> : null}</li>
            ))}
          </ul>
          {misureModulo.length > 0 && o.righe.some((r) => !r.misureDefinitive) && <p className="text-xs text-amber-900 mt-1">C&apos;è un modulo compilato con le misure di produzione: nel passo «Righe e dati» scegli per ogni riga le misure definitive, così coincidono con il modulo.</p>}
        </section>
      )}

      {passo === "invio" && emailInviate.length > 0 && (
        <section className="bg-white border border-neutral-200 rounded-lg p-4">
          <h2 className="font-bold mb-2">📨 Email inviate al fornitore</h2>
          <div className="space-y-2">
            {emailInviate.map((e) => (
              <div key={e.id} className={`rounded border p-2 text-sm ${e.stato === "INVIATA" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                <p><b>{e.stato === "INVIATA" ? "✓ Inviata" : "✗ Non partita"}</b> il {e.createdAt.toLocaleString("it-IT", { timeZone: "Europe/Rome" })} da {e.inviataDa ?? "—"} a <b>{e.a}</b>{e.cc ? ` (cc ${e.cc})` : ""}</p>
                <p className="text-xs text-neutral-700">Oggetto: {e.oggetto}</p>
                <p className="text-xs">Allegati ({e.allegati.length}): {e.allegati.map((n, i) => { const d = docEmail.find((x) => x.id === e.allegatiDocIds[i]); return d ? <a key={i} href={`/api/documenti/${d.id}`} target="_blank" className="underline text-blue-800 mr-2">{n}</a> : <span key={i} className="mr-2">{n}</span>; })}</p>
                {e.motivo && <p className="text-xs text-red-800">{e.motivo}</p>}
                <details><summary className="text-xs underline cursor-pointer">testo</summary><pre className="whitespace-pre-wrap text-xs mt-1">{e.testo}</pre></details>
              </div>
            ))}
          </div>
        </section>
      )}

      {passo === "invio" && !annullato && o.righe.length > 0 && (
        <section id="invia" className="bg-white border border-neutral-200 rounded-lg p-4">
          <h2 className="font-bold mb-2">{bozza ? "Invia l'ordine al fornitore" : "Reinvia o scarica l'ordine"}</h2>
          {!emailForn && <p className="text-xs text-amber-800 mb-2">Il fornitore non ha l&apos;email ordini in anagrafica: inseriscila qui sotto (e poi in Impostazioni → Anagrafica per le prossime volte).</p>}
          <InviaOrdine fornitore={o.fornitore.ragioneSociale} ordineId={o.id} a={emailForn} cc="" oggetto={oggetto} testo={testo} pdfUrl={`/api/ordini-fornitori/${o.id}/pdf`} giaInviato={!bozza} fileRilievo={rilievo.map((f) => ({ id: f.id, nome: f.nome }))} documenti={docProgetto.map((d) => ({ id: d.id, nome: d.nome, cartella: d.cartella }))} mittente={EMAIL_ORDINI()} firma={fo.firma} colore={fo.colore} logo={fo.logo} tornaA={o.commessaId ? `/commesse/${o.commessaId}?passo=MATERIALE&fattoMateriale=${encodeURIComponent(`Ordine ${nr} inviato a ${o.fornitore.ragioneSociale}. Puoi inviare gli altri ordini o chiudere la pratica.`)}#materiale-pratica` : "/ordini-fornitori"} tornaTesto={o.commessaId ? "← Torna alla pratica" : "← Torna agli ordini"} />
          {bozza && (
            <form action={segnaOrdineInviatoAMano} className="mt-3 flex flex-wrap gap-2 items-center border-t border-neutral-200 pt-3">
              <input type="hidden" name="id" value={o.id} />
              <span className="text-sm"><b>🌐 Caricato sul portale del fornitore</b> o inviato in altro modo (posta, WhatsApp)?</span>
              <input name="a" defaultValue="portale del fornitore" placeholder="dove / a chi" className={inp} />
              <button className="btn-3d btn-3d-dark text-sm px-3 py-1.5">Segna come inviato</button>
            </form>
          )}
        </section>
      )}

      {passo === "invio" && !bozza && !annullato && (
        <form action={segnaOrdineRicevuto} className={`rounded-lg border p-3 flex flex-wrap items-center gap-3 ${o.ricevutoIl ? "border-green-300 bg-green-50" : "border-amber-300 bg-amber-50"}`}>
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="ricevuto" value={o.ricevutoIl ? "0" : "1"} />
          <span className="text-sm font-bold">{o.ricevutoIl ? `✅ Il fornitore ha ricevuto l'ordine (${o.ricevutoIl.toLocaleString("it-IT", { timeZone: "Europe/Rome" })}${o.ricevutoDaNome ? `, spunta di ${o.ricevutoDaNome}` : ""})` : "📬 Il fornitore ha confermato di aver ricevuto l'ordine?"}</span>
          <button className={`btn-3d ${o.ricevutoIl ? "btn-3d-outline" : "btn-3d-green"} text-sm px-3 py-1.5`}>{o.ricevutoIl ? "Togli la spunta" : "✓ Sì, l'hanno ricevuto"}</button>
        </form>
      )}

      {!bozza && !annullato && (
        <div className="grid gap-4">
          {passo === "conferma" && <section className="bg-white border border-neutral-200 rounded-lg p-4">
            <h2 className="font-bold mb-2">Conferma del fornitore</h2>
            <form action={registraConfermaFornitore} className="space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <label className="text-xs font-semibold block">N° conferma del fornitore<input name="numeroConfermaFornitore" defaultValue={o.numeroConfermaFornitore ?? ""} className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold block">Consegna confermata<input type="date" name="consegnaConfermata" defaultValue={iso(o.consegnaConfermata)} className={`${inp} w-full`} /></label>
              <label className="text-xs font-semibold block">Prezzo confermato dal fornitore € (imponibile) * — serve all&apos;amministrazione per pagarlo
                <input name="totaleConfermato" required inputMode="decimal" defaultValue={o.totaleConfermato ?? ""} placeholder="es. 3.250,00" className={`${inp} w-full border-amber-400`} /></label>
              {o.commessaId && <p className="text-xs text-neutral-700">Il totale confermato va nella <b>scheda costi della commessa</b> al posto dei costi riga per riga di quest&apos;ordine. Quando arriva e si registra la fattura del fornitore, conta la fattura.</p>}
              {o.totaleConfermato !== null && <p className="text-xs text-green-900">✔ Confermato {eur(o.totaleConfermato)}{o.totaleConfermatoIl ? ` il ${dataIt(o.totaleConfermatoIl)}` : ""}{o.totaleConfermatoDaNome ? ` da ${o.totaleConfermatoDaNome}` : ""}{t.totale ? ` · ordine ${eur(t.totale)}, differenza ${eur(o.totaleConfermato - t.totale)}` : ""}</p>}
              <button className="btn-3d btn-3d-purple text-sm px-3 py-1.5">Salva conferma</button>
              <p className="text-xs text-neutral-500">La conferma d&apos;ordine del fornitore (PDF) caricala nei documenti qui sotto, cartella «Conferma del fornitore».</p>
            </form>
          </section>}
          {passo === "pagamento" && <PagamentiOrdine ordineId={o.id} ritorno={`/ordini-fornitori/${o.id}?passo=pagamento`} puoRegistrare={puo(u, "amministrazione")} />}
          {passo === "arrivo" && <section className="bg-white border border-neutral-200 rounded-lg p-4">
            <h2 className="font-bold mb-2">Arrivo merce</h2>
            <form action={registraArrivi} className="space-y-1">
              <input type="hidden" name="id" value={o.id} />
              {o.righe.map((r) => (
                <label key={r.id} className="flex items-start gap-2 text-sm"><input type="checkbox" name="arrivata" value={r.id} defaultChecked={r.arrivato} className="mt-1" />
                  <span>{r.descrizione} <span className="text-neutral-500">× {r.quantita} {r.um ?? ""}</span></span></label>
              ))}
              <button className="btn-3d btn-3d-green text-sm px-3 py-1.5 mt-2">Registra arrivi</button>
            </form>
          </section>}
        </div>
      )}

      {passo === "documenti" && <Documenti entita="ORDINE_FORNITORE" entitaId={o.id} titolo="Documenti dell'ordine (conferma, DDT, fattura)" />}

      {passo === "documenti" && !annullato && (
        <details className="bg-white border border-red-200 rounded-lg p-3">
          <summary className="cursor-pointer text-sm text-red-800">Annulla ordine</summary>
          <form action={annullaOrdine} className="flex flex-wrap gap-2 items-center mt-2">
            <input type="hidden" name="id" value={o.id} />
            <input name="motivo" placeholder="Motivo" className={inp} />
            <button className="btn-3d btn-3d-red text-sm px-3 py-1.5">Annulla l&apos;ordine</button>
            <span className="text-xs text-neutral-600">Le righe della commessa tornano «da ordinare».</span>
          </form>
        </details>
      )}

      {!annullato && attivi.length > 1 && (
        <div className="flex items-center justify-between border-t border-neutral-200 pt-3">
          {posizione > 0 ? <Link href={viPasso(attivi[posizione - 1].k)} className="btn-3d btn-3d-outline text-sm px-4 py-2">← {attivi[posizione - 1].n}</Link> : <span />}
          <span className="text-xs text-neutral-500">Passo {posizione + 1} di {attivi.length}</span>
          {posizione >= 0 && posizione < attivi.length - 1 ? <Link href={viPasso(attivi[posizione + 1].k)} className="btn-3d btn-3d-blue text-sm px-4 py-2">{attivi[posizione + 1].n} →</Link> : <span />}
        </div>
      )}
    </div>
  );
}
