export const dynamic = "force-dynamic";

// Prima nota impaginata come quella di BConsole (richiesta di Ugo 2/12/2026: «così Debora, abituata a farlo di là, non viene
// sconvolta»): a sinistra disponibilità e saldi dei conti, sopra i filtri (data pagamento mese o dal/al, banca, anagrafica, importo,
// movimenti senza documenti, ENTRATE/USCITE), poi Registra Pagamento · Giroconto · Stampa Report · Esporta in Excel; tabella a una
// riga per movimento (Data, Valuta, Banca, FT correlate, Descrizione, Anagrafica, Entrate, Uscite, menù ≡) con i totali in cima,
// spunte per «Registra costo» in blocco. Il menù ≡ apre la scheda del movimento con correlazioni, modifica, duplica, storno.
import Link from "next/link";
import { leggiOrdine, ordina } from "@/lib/ricerca/ordinamento";
import { prisma } from "@/lib/prisma";
import { residuoScadenza, residuoMovimento, mesiChiusi, meseDi, sincronizzaScadenzeCommesse } from "@/lib/amministrazione/server";
import { whereMovimenti, type ParametriMovimenti } from "@/lib/amministrazione/filtri";
import { suggerisci } from "@/lib/amministrazione/abbinamento";
import { cent } from "@/lib/amministrazione/estratto";
import { eur, dataIt, STATI_MOVIMENTO, CATEGORIE_MOVIMENTO } from "@/lib/amministrazione/costanti";
import { BRANDS } from "@/lib/brands";
import { METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import VisteSalvate from "@/components/amministrazione/VisteSalvate";
import MovimentoAMano from "@/components/amministrazione/MovimentoAMano";
import RigaPrimaNota from "@/components/amministrazione/RigaPrimaNota";
import BarraSelezionePrimaNota from "@/components/amministrazione/BarraSelezionePrimaNota";
import BottoneStampa from "@/components/BottoneStampa";
import {
  abbinaMovimento, abbinaSicuri, scollegaAbbinamento, registraMovimento, annullaRegistrazione, nuovoMovimento, stornaMovimento, impostaDivisione,
  collegaFatturaAMovimento, eliminaMovimentoManuale, modificaMovimentoManuale, giroconto, duplicaMovimento, registraMovimentiInBlocco,
} from "@/app/amministrazione-actions";

const inp = "border border-neutral-300 rounded px-2 py-1 text-xs bg-white";
const inpF = "border border-neutral-300 rounded px-2 py-1.5 text-sm bg-white";
const COLONNE = 10;
const viola = "bg-[#A52F65] hover:bg-[#8c2756] text-white";

type Parametri = ParametriMovimenti & { limite?: string; ordine?: string; apri?: string };

export default async function PrimaNotaPage({ searchParams }: { searchParams: Promise<Parametri> }) {
  const p = await searchParams;
  await sincronizzaScadenzeCommesse();
  const ordine = leggiOrdine(p.ordine);
  const limite = p.limite === "tutti" ? 5000 : Math.min(5000, Math.max(10, Number(p.limite) || 100));
  const where = whereMovimenti(p);
  const [conti, movimenti, totali, scadenzeAperte, chiusi, fattureDaCollegare] = await Promise.all([
    prisma.contoFinanziario.findMany({ orderBy: [{ attivo: "desc" }, { ordine: "asc" }, { nome: "asc" }] }),
    prisma.movimentoFinanziario.findMany({
      where, orderBy: [{ data: ordine === "vecchi" ? "asc" : "desc" }, { createdAt: ordine === "vecchi" ? "asc" : "desc" }], take: limite,
      include: { conto: { select: { nome: true } }, abbinamenti: { include: { scadenza: true } } },
    }),
    prisma.movimentoFinanziario.groupBy({ by: ["stato"], where, _count: true }),
    prisma.scadenza.findMany({ where: { stato: { in: ["APERTA", "PARZIALE"] } }, include: { abbinamenti: true } }),
    mesiChiusi(),
    // fatture d'acquisto arrivate ma non ancora registrate: si possono collegare a un pagamento già scritto a mano
    prisma.fatturaAcquisto.findMany({ where: { stato: "DA_VERIFICARE" }, select: { id: true, fornitoreNome: true, numero: true, numeroFornitore: true, tipoDocumento: true, data: true, totale: true }, orderBy: { data: "desc" }, take: 300 }),
  ]);
  const totEntrate = cent((await prisma.movimentoFinanziario.aggregate({ where: { AND: [where, { importo: { gt: 0 } }] }, _sum: { importo: true } }))._sum.importo ?? 0);
  const totUscite = cent((await prisma.movimentoFinanziario.aggregate({ where: { AND: [where, { importo: { lt: 0 } }] }, _sum: { importo: true } }))._sum.importo ?? 0);
  const commissioniDi = new Map((await prisma.movimentoFinanziario.findMany({ where: { commissioneDiId: { in: movimenti.map((x) => x.id) } }, select: { commissioneDiId: true, importo: true } })).map((c) => [c.commissioneDiId!, c.importo]));
  const conteggio = totali.reduce((t, g) => t + g._count, 0);
  const daAbbinare = totali.find((g) => g.stato === "DA_ABBINARE")?._count ?? 0;

  // numeri delle fatture correlate (tag FT come in BConsole)
  const scadenzeRighe = movimenti.flatMap((m) => m.abbinamenti.map((a) => a.scadenza));
  const acqDi = (chiave: string | null) => (chiave?.startsWith("FA:") ? chiave.split(":")[1] : null);
  const idAcq = [...new Set(scadenzeRighe.map((s) => acqDi(s.chiaveImport)).filter((x): x is string => !!x))];
  const idVen = [...new Set(scadenzeRighe.map((s) => s.fatturaVenditaId).filter((x): x is string => !!x))];
  const [fAcq, fVen] = await Promise.all([
    idAcq.length ? prisma.fatturaAcquisto.findMany({ where: { id: { in: idAcq } }, select: { id: true, numero: true, numeroFornitore: true } }) : Promise.resolve([]),
    idVen.length ? prisma.fatturaVendita.findMany({ where: { id: { in: idVen } }, select: { id: true, numero: true } }) : Promise.resolve([]),
  ]);
  const numAcq = new Map(fAcq.map((f) => [f.id, f.numeroFornitore ?? f.numero]));
  const numVen = new Map(fVen.map((f) => [f.id, f.numero]));
  const documentoDi = (s: (typeof scadenzeRighe)[number]) => {
    const acq = acqDi(s.chiaveImport);
    if (acq) return { tag: "FT", tipo: "acq", href: `/amministrazione/fatture-acquisto/${acq}`, nome: `FT n. ${numAcq.get(acq) ?? s.numeroDocumento ?? "?"} (acquisto)` };
    if (s.fatturaVenditaId) return { tag: "FT", tipo: "ven", href: `/amministrazione/fatture-vendita/${s.fatturaVenditaId}`, nome: `FT n. ${numVen.get(s.fatturaVenditaId) ?? s.numeroDocumento ?? "?"}` };
    return { tag: "SC", tipo: "sc", href: `/amministrazione/scadenzario?tipo=${s.tipo}&q=${encodeURIComponent(s.controparte)}`, nome: `Scadenza: ${s.descrizione}` };
  };

  const saldi = await Promise.all(conti.map(async (c) => {
    const s = await prisma.movimentoFinanziario.aggregate({ where: { contoId: c.id, data: { gt: c.dataSaldoIniziale } }, _sum: { importo: true } });
    return { c, saldo: cent(c.saldoIniziale + (s._sum.importo ?? 0)) };
  }));
  const attivi = saldi.filter((s) => s.c.attivo);
  const senzaFido = cent(attivi.reduce((t, s) => t + s.saldo, 0));
  const conFido = cent(attivi.reduce((t, s) => t + s.saldo + s.c.fido, 0));
  const candidati = scadenzeAperte.map((s) => ({ ...s, residuo: residuoScadenza(s) }));
  const filtri = { conto: p.conto, mese: p.mese, dal: p.dal, al: p.al, ana: p.ana, importo: p.importo, doc: p.doc, stato: p.stato, verso: p.verso, q: p.q, ordine: p.ordine, limite: p.limite };
  const qs = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    Object.entries({ ...filtri, ...extra }).forEach(([k, v]) => v && u.set(k, v));
    return `?${u.toString()}`;
  };
  const nascosti = (salta: string[]) => Object.entries(filtri).filter(([k, v]) => v && !salta.includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
  const contiAttivi = conti.filter((c) => c.attivo).map((c) => ({ id: c.id, nome: c.nome }));
  const metodiPagamento = METODI_PAGAMENTO.filter((x) => !("soloIncassi" in x && x.soloIncassi)).map((x) => ({ chiave: x.chiave, nome: x.nome }));
  const oggiIso = new Date().toISOString().slice(0, 10);
  const filtriAttivi = !!(p.mese || p.dal || p.al || p.conto || p.ana || p.importo || p.doc || p.verso || p.stato || p.q);
  const versoLink = (v: string, l: string, cls: string) => (
    <Link href={qs({ verso: p.verso === v ? undefined : v })} className={`px-3 py-1.5 rounded text-xs font-bold border ${p.verso === v ? cls : "bg-white text-neutral-600 border-neutral-300 hover:bg-neutral-50"}`}>{l}</Link>
  );

  return (
    <div className="flex flex-col md:flex-row gap-5 md:items-start pb-20">
      {/* ===== Disponibilità e conti (colonna di sinistra di BConsole) ===== */}
      <aside className="w-full md:w-56 shrink-0 md:sticky md:top-4 grid grid-cols-2 gap-2 md:block md:space-y-2 print:hidden">
        <Link href={qs({ conto: undefined })} className={`block rounded-lg px-3 py-2 shadow-sm ${viola} ${!p.conto ? "ring-2 ring-[#A52F65]/30" : "opacity-90"}`}>
          <p className="text-[11px] font-semibold opacity-90">Disponibilità con fido</p>
          <p className="font-extrabold">{eur(conFido)}</p>
        </Link>
        <Link href={qs({ conto: undefined })} className={`block rounded-lg px-3 py-2 shadow-sm ${viola} ${!p.conto ? "ring-2 ring-[#A52F65]/30" : "opacity-90"}`}>
          <p className="text-[11px] font-semibold opacity-90">Disponibilità senza fido</p>
          <p className="font-extrabold">{eur(senzaFido)}</p>
        </Link>
        <div className="col-span-2 grid grid-cols-2 gap-2 md:block md:space-y-1.5 md:pt-1">
          {saldi.map(({ c, saldo }) => (
            <Link key={c.id} href={qs({ conto: p.conto === c.id ? undefined : c.id })} className={`block rounded-lg border px-3 py-2 transition bg-white ${p.conto === c.id ? "border-[#A52F65] ring-1 ring-[#A52F65]" : "border-neutral-200 hover:border-neutral-400"} ${c.attivo ? "" : "opacity-60"}`}>
              <p className="text-xs font-bold text-neutral-800 leading-tight">{c.nome}</p>
              <p className="flex justify-between items-baseline mt-0.5">
                <span className={`font-bold text-sm ${saldo < 0 ? "text-red-600" : "text-green-700"}`}>{eur(saldo)}</span>
                <span className="text-[10px] text-neutral-500">Saldo c/c</span>
              </p>
              {c.fido > 0 && <p className="text-[10px] text-neutral-500">con fido {eur(cent(saldo + c.fido))}</p>}
            </Link>
          ))}
        </div>
        {conti.length === 0 && <p className="text-xs text-neutral-500">Crea i conti in «Banche e importazioni».</p>}
      </aside>

      <div className="flex-1 min-w-0 space-y-3">
        <h1 className="text-2xl font-extrabold text-neutral-900">Prima Nota</h1>

        {/* ===== Filtri (riquadro grigio di BConsole) ===== */}
        <form className="bg-neutral-100 border border-neutral-200 rounded-lg px-3 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm print:hidden">
          {nascosti(["mese", "dal", "al", "conto", "ana", "importo", "doc"])}
          <span className="font-semibold text-neutral-700">Data pagamento:</span>
          <label className="flex items-center gap-1 text-xs text-neutral-600">Mese/Anno <input type="month" name="mese" defaultValue={p.mese} className={inpF} /></label>
          <span className="text-xs text-neutral-400">oppure</span>
          <label className="flex items-center gap-1 text-xs text-neutral-600">dal <input type="date" name="dal" defaultValue={p.dal} className={inpF} /></label>
          <label className="flex items-center gap-1 text-xs text-neutral-600">al <input type="date" name="al" defaultValue={p.al} className={inpF} /></label>
          <span className="w-px h-6 bg-neutral-300" />
          <label className="flex items-center gap-1 text-xs text-neutral-600">Banca/Conto
            <select name="conto" defaultValue={p.conto ?? ""} className={inpF}><option value="">Tutte</option>{conti.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          </label>
          <input name="ana" defaultValue={p.ana} placeholder="Anagrafica" className={`${inpF} w-40`} />
          <input name="importo" defaultValue={p.importo} placeholder="Importo" inputMode="decimal" className={`${inpF} w-28`} />
          <select name="doc" defaultValue={p.doc ?? ""} className={inpF} title="Documento correlato">
            <option value="">Tipo doc.: tutti</option><option value="con">Con fattura/scadenza</option><option value="senza">Movimenti senza documenti</option>
          </select>
          <div className="ml-auto flex items-center gap-2">
            {versoLink("uscite", "USCITE", "bg-orange-600 text-white border-orange-600")}
            {versoLink("entrate", "ENTRATE", "bg-green-700 text-white border-green-700")}
            <button className="btn-3d btn-3d-dark text-xs px-4">Filtra</button>
            {filtriAttivi && <Link href="?" className="text-xs underline text-neutral-600">Azzera</Link>}
          </div>
        </form>

        {/* ===== Barra comandi ===== */}
        <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 print:hidden">
          <form className="flex items-center gap-1.5 text-xs text-neutral-600">
            {nascosti(["limite"])}
            Visualizza
            <select name="limite" defaultValue={p.limite ?? "100"} className={inp} title="Quanti movimenti mostrare">
              {["10", "25", "100", "250", "1000"].map((x) => <option key={x}>{x}</option>)}<option value="tutti">Tutti</option>
            </select>
            records <button className="underline">ok</button>
          </form>
          <form className="flex items-center gap-1.5">
            {nascosti(["q"])}
            <label className="text-xs text-neutral-600" htmlFor="pn-q">Cerca descrizione</label>
            <input id="pn-q" type="search" name="q" defaultValue={p.q ?? ""} className={`${inpF} w-56`} placeholder="Causale o importo" />
          </form>
          <Link href={qs({ ordine: ordine === "vecchi" ? undefined : "vecchi" })} className="text-xs underline text-neutral-600" title="Cambia l'ordine per data">{ordine === "vecchi" ? "↑ dal più vecchio" : "↓ dal più recente"}</Link>

          <div className="ml-auto flex flex-wrap gap-1.5 items-center">
            <details>
              <summary className={`list-none cursor-pointer text-xs font-semibold px-3 py-1.5 rounded shadow-sm ${viola}`}>Registra Pagamento</summary>
              <div className="absolute right-0 left-0 top-full mt-2 z-30 bg-white border border-neutral-200 shadow-2xl rounded-xl p-4">
                <p className="font-bold text-neutral-900">Registra Pagamento</p>
                <p className="text-xs text-neutral-500">Entrata o uscita, anagrafica (con le sue fatture da correlare), data, importo, tipo incasso, banca, descrizione, spese bancarie aggiuntive e note.</p>
                <MovimentoAMano azione={nuovoMovimento} conti={contiAttivi} contoPredefinito={p.conto ?? conti.find((c) => c.tipo === "CASSA")?.id}
                  categorie={[...CATEGORIE_MOVIMENTO]} divisioni={BRANDS.map((b) => b.nome)} metodi={metodiPagamento} />
              </div>
            </details>
            <details>
              <summary className={`list-none cursor-pointer text-xs font-semibold px-3 py-1.5 rounded shadow-sm ${viola}`}>Giroconto</summary>
              <form action={giroconto} className="absolute right-0 top-full mt-2 z-30 w-[min(560px,95vw)] bg-white border border-neutral-200 shadow-2xl rounded-xl p-4 grid grid-cols-2 gap-2 text-xs">
                <p className="col-span-2 font-bold text-sm text-neutral-900">Giroconto</p>
                <label className="space-y-0.5"><span className="text-neutral-600">Data</span><input type="date" name="data" required defaultValue={oggiIso} className={`${inpF} w-full`} /></label>
                <label className="space-y-0.5"><span className="text-neutral-600">Importo €</span><input name="importo" required inputMode="decimal" placeholder="0,00" className={`${inpF} w-full`} /></label>
                <label className="space-y-0.5"><span className="text-neutral-600">Banca uscita</span><select name="contoUscita" required className={`${inpF} w-full`}>{contiAttivi.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
                <label className="space-y-0.5"><span className="text-neutral-600">Banca entrata</span><select name="contoEntrata" required defaultValue={contiAttivi[1]?.id} className={`${inpF} w-full`}>{contiAttivi.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
                <label className="space-y-0.5"><span className="text-neutral-600">Pagamento</span><select name="metodo" defaultValue={metodiPagamento.find((x) => /bonifico/i.test(x.nome))?.chiave ?? ""} className={`${inpF} w-full`}><option value="">—</option>{metodiPagamento.map((x) => <option key={x.chiave} value={x.chiave}>{x.nome}</option>)}</select></label>
                <label className="space-y-0.5"><span className="text-neutral-600">Descrizione</span><input name="descrizione" defaultValue="giroconto" className={`${inpF} w-full`} /></label>
                <p className="col-span-2 text-[11px] text-neutral-500">Si creano due movimenti: l&apos;uscita dalla prima banca e l&apos;entrata nella seconda, già registrati come «Giroconto fra conti».</p>
                <button className="col-span-2 btn-3d btn-3d-green text-xs py-1.5">Salva</button>
              </form>
            </details>
            <BottoneStampa />
            <a href={`/api/amministrazione/export${qs({ vista: "movimenti" })}`} className={`text-xs font-semibold px-3 py-1.5 rounded shadow-sm ${viola}`}>Esporta in Excel</a>
            <form action={abbinaSicuri}><button className="btn-3d btn-3d-green text-xs px-3 py-1.5" title="Correla da solo quando importo e nome (o n° fattura) coincidono senza ambiguità">⚡ Abbina i sicuri</button></form>
          </div>
        </div>

        {/* ===== Stato (aiuto per l'estratto conto, in più rispetto a BConsole) ===== */}
        <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
          {[["", `Tutti (${conteggio})`], ["DA_ABBINARE", `Da abbinare${daAbbinare ? ` (${daAbbinare})` : ""}`], ["ABBINATO", "Abbinati"], ["REGISTRATO", "Registrati"]].map(([v, l]) => (
            <Link key={v} href={qs({ stato: v || undefined })} className={`px-2.5 py-1 rounded-full font-semibold border ${(p.stato ?? "") === v ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"}`}>{l}</Link>
          ))}
          <details className="ml-1">
            <summary className="cursor-pointer text-neutral-600 underline">ℹ️ Cosa vogliono dire i segni?</summary>
            <ul className="mt-2 space-y-1.5 bg-white border border-neutral-200 rounded-lg p-3 max-w-3xl">
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px] font-bold text-white px-1.5 rounded bg-sky-700">FT</span><span>fattura correlata (passa sopra per il numero, clic per aprirla).</span></li>
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px] font-bold text-white px-1.5 rounded bg-neutral-500">SC</span><span>scadenza correlata senza fattura (acconto, rata…).</span></li>
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px] font-bold text-white px-1.5 rounded bg-amber-500">?</span><span>movimento senza documento: apri ≡ per correlarlo o registrarlo; <b>💡</b> = ci sono fatture suggerite (verde se sicura).</span></li>
              {Object.entries(STATI_MOVIMENTO).map(([k, st]) => (
                <li key={k} className="flex gap-2 items-start"><span className={`shrink-0 inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${st.cls}`}>{st.label}</span><span>{st.spiega}</span></li>
              ))}
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px] text-purple-700 font-semibold">a mano / storno</span><span>scritto in prima nota da una persona (non arriva dall&apos;estratto conto della banca); lo storno annulla un movimento a mano.</span></li>
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px]">🔒</span><span>il mese è chiuso: il movimento non si cambia più.</span></li>
              <li className="flex gap-2 items-start"><span className="shrink-0 text-[10px]">☐</span><span>spunta più uscite senza documento e, nella barra in basso, «Registra costo» le registra tutte insieme.</span></li>
            </ul>
          </details>
          <div className="ml-auto"><VisteSalvate pagina="/amministrazione/prima-nota" query={qs({})} /></div>
        </div>

        {/* ===== Tabella ===== */}
        <div className="bg-white border border-neutral-200 rounded-lg overflow-x-auto shadow-sm">
          <table className="w-full text-[13px] min-w-[980px]">
            <thead className="bg-neutral-600 text-white text-[11px] font-semibold">
              <tr>
                <th className="w-8 px-2 py-2 print:hidden"><input type="checkbox" id="pn-tutti" title="Seleziona tutti i movimenti senza documento" className="accent-[#A52F65]" /></th>
                <th className="text-left px-2 py-2 w-[84px]">Data</th>
                <th className="text-left px-2 py-2 w-[84px]">Valuta</th>
                <th className="text-left px-2 py-2 w-[170px]">Banca</th>
                <th className="text-left px-1 py-2 w-[64px]"></th>
                <th className="text-left px-2 py-2">Descrizione</th>
                <th className="text-left px-2 py-2 w-[200px]">Anagrafica</th>
                <th className="text-right px-2 py-2 w-[100px]">ENTRATE €</th>
                <th className="text-right px-2 py-2 w-[100px]">USCITE €</th>
                <th className="w-10 print:hidden"></th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-neutral-100 font-bold">
                <td colSpan={7} className="px-2 py-1.5 text-xs text-neutral-600">{conteggio} movimenti{conteggio > movimenti.length ? ` (ne vedi ${movimenti.length})` : ""} · netto <span className={cent(totEntrate + totUscite) < 0 ? "text-red-600" : "text-green-700"}>{eur(cent(totEntrate + totUscite))}</span></td>
                <td className="px-2 py-1.5 text-right text-green-700 whitespace-nowrap">{eur(totEntrate)}</td>
                <td className="px-2 py-1.5 text-right text-red-600 whitespace-nowrap">{eur(Math.abs(totUscite))}</td>
                <td className="print:hidden" />
              </tr>
              {movimenti.length === 0 && <tr><td colSpan={COLONNE} className="px-3 py-8 text-center text-neutral-500">Nessun movimento. Importa un estratto conto da «Banche e importazioni» o usa «Registra Pagamento».</td></tr>}
              {ordina(movimenti, ordine, (m) => m.data, (m) => m.descrizione).map((m) => {
                const { anno, mese } = meseDi(m.data);
                const chiuso = chiusi.has(`${anno}-${mese}`);
                const st = STATI_MOVIMENTO[m.stato];
                const residuo = residuoMovimento(m);
                const tipo = m.importo > 0 ? "INCASSO" : "PAGAMENTO";
                const sugg = m.stato === "DA_ABBINARE" && !chiuso ? suggerisci(m, candidati) : [];
                const altre = m.stato === "DA_ABBINARE" && !chiuso
                  ? candidati.filter((c) => c.tipo === tipo && c.residuo > 0.004).sort((a, b) => Math.abs(a.residuo - residuo) - Math.abs(b.residuo - residuo)).slice(0, 60)
                  : [];
                const chiNota = (m.note ?? "").match(/Chi: ([^·]+)/)?.[1]?.trim();
                const anagrafiche = [...new Set(m.abbinamenti.map((a) => a.scadenza.controparte))];
                const anagrafica = anagrafiche.length ? anagrafiche.join(", ") : chiNota ?? "";
                const selezionabile = m.stato === "DA_ABBINARE" && m.abbinamenti.length === 0 && !chiuso;
                const modificabile = m.origine === "MANUALE" && !m.stornatoDaId && !m.commissioneDiId && !m.confermatoIl && !chiuso;
                const sottotitolo = [
                  m.stato === "REGISTRATO" && m.categoria ? m.categoria : null,
                  m.divisione,
                  m.daConfermare && !m.confermatoIl ? "da confermare con l'estratto" : null,
                  m.stato === "DA_ABBINARE" && m.abbinamenti.length > 0 ? `restano da correlare ${eur(residuo)}` : null,
                  m.stornatoDaId ? "stornato" : null,
                ].filter(Boolean).join(" · ");
                const celle = (
                  <>
                    <td className="px-2 py-1.5 print:hidden">
                      {selezionabile && <input type="checkbox" name="ids" value={m.id} form="pn-blocco" data-importo={m.importo} className="accent-[#A52F65]" title="Seleziona per «Registra costo»" />}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{dataIt(m.data)}{chiuso && <span title="Mese chiuso" className="ml-0.5 text-[10px]">🔒</span>}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap text-neutral-600">{m.dataValuta ? dataIt(m.dataValuta) : ""}</td>
                    <td className="px-2 py-1.5 text-xs text-neutral-700 truncate max-w-[170px]" title={m.conto.nome}>{m.conto.nome}{m.origine !== "IMPORT" && <span className="ml-1 text-[10px] text-purple-700 font-semibold">{m.origine === "STORNO" ? "storno" : m.origine === "BCONSOLE" ? "BConsole" : "a mano"}</span>}</td>
                    <td className="px-1 py-1.5 whitespace-nowrap">
                      {m.abbinamenti.map((a) => {
                        const d = documentoDi(a.scadenza);
                        return <Link key={a.id} href={d.href} title={`${d.nome} · ${eur(a.importo)}`} className={`inline-block mr-0.5 text-[10px] font-bold text-white px-1.5 py-px rounded ${d.tipo === "acq" ? "bg-sky-700" : d.tipo === "ven" ? "bg-sky-500" : "bg-neutral-500"}`}>{d.tag}</Link>;
                      })}
                      {m.stato === "DA_ABBINARE" && !chiuso && (
                        <span title={sugg.length ? `${sugg.length} fatture suggerite: apri ≡ per correlarle` : st.spiega} className={`inline-block text-[10px] font-bold text-white px-1.5 py-px rounded ${sugg.some((s) => s.sicuro) ? "bg-green-600" : "bg-amber-500"}`}>{sugg.length ? `💡${sugg.length}` : "?"}</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 max-w-[380px]">
                      <span className="block truncate text-neutral-900" title={[m.descrizione, m.note].filter(Boolean).join("\n")}>{m.descrizione}</span>
                      {sottotitolo && <span className="block text-[10px] text-neutral-500 truncate">{sottotitolo}</span>}
                    </td>
                    <td className="px-2 py-1.5 text-xs font-bold text-neutral-800 truncate max-w-[200px] uppercase" title={anagrafica}>{anagrafica}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap text-green-700 font-bold">{m.importo > 0 ? eur(m.importo).replace(/\s?€/, "") : ""}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap text-red-600 font-bold">{m.importo < 0 ? eur(-m.importo).replace(/\s?€/, "") : ""}</td>
                  </>
                );
                const dettaglio = (
                  <div className="grid lg:grid-cols-2 gap-4 text-xs pt-1">
                    {/* --- colonna 1: Ft correlate --- */}
                    <div className="space-y-1.5">
                      <p className="flex flex-wrap items-center gap-2"><span title={st.spiega} className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${st.cls}`}>{st.label}{m.stato === "REGISTRATO" && m.categoria ? ` · ${m.categoria}` : ""}</span>
                        {m.metodo && <span className="text-neutral-600">Tipo incasso: {METODI_PAGAMENTO.find((x) => x.chiave === m.metodo)?.nome ?? m.metodo}</span>}
                        {m.creatoDaNome && <span className="text-neutral-500">· scritto da {m.creatoDaNome}</span>}
                      </p>
                      {m.note && <p className="text-neutral-600">Note: {m.note}</p>}
                      <p className="font-semibold text-neutral-800 pt-1">Ft correlate</p>
                      {m.abbinamenti.length === 0 && <p className="text-neutral-500">Nessuna.</p>}
                      {m.abbinamenti.map((a) => {
                        const d = documentoDi(a.scadenza);
                        return (
                          <div key={a.id} className="flex items-start justify-between gap-2 bg-green-50 border border-green-200 rounded px-2 py-1">
                            <span>✓ <b>{a.scadenza.controparte}</b> · {a.scadenza.descrizione} · {eur(a.importo)} · <Link href={d.href} className="underline text-blue-800">{d.tipo === "sc" ? "apri lo scadenzario" : `apri ${d.nome}`}</Link></span>
                            {!chiuso && <form action={scollegaAbbinamento}><input type="hidden" name="id" value={a.id} /><button className="text-red-600 hover:underline" title="Togli la correlazione">✕</button></form>}
                          </div>
                        );
                      })}
                      {m.stato === "DA_ABBINARE" && !chiuso && (
                        <>
                          {sugg.length > 0 && <p className="font-semibold text-neutral-800 pt-1">💡 Suggerite</p>}
                          {sugg.map((s) => {
                            const sc = candidati.find((c) => c.id === s.scadenzaId)!;
                            return (
                              <form key={s.scadenzaId} action={abbinaMovimento} className="flex items-center justify-between gap-2 border border-neutral-200 rounded px-2 py-1 bg-white">
                                <input type="hidden" name="movimentoId" value={m.id} /><input type="hidden" name="scadenzaId" value={s.scadenzaId} />
                                <span><b>{sc.controparte}</b> · {sc.descrizione} · {eur(sc.residuo)}<span className="block text-[10px] text-neutral-500">{s.motivi.join(", ")}</span></span>
                                <button className={`btn-3d ${s.sicuro ? "btn-3d-green" : "btn-3d-blue"} text-[11px] px-2 py-0.5 whitespace-nowrap`}>Correla</button>
                              </form>
                            );
                          })}
                          {altre.length > 0 && (
                            <form action={abbinaMovimento} className="space-y-1 pt-1">
                              <input type="hidden" name="movimentoId" value={m.id} />
                              <p className="font-semibold text-neutral-800">🔍 Correla un&apos;altra fattura/scadenza</p>
                              <select name="scadenzaId" required className={`${inp} w-full`}>
                                {altre.map((c) => <option key={c.id} value={c.id}>{c.controparte} · {c.descrizione} · {eur(c.residuo)}{c.dataScadenza ? ` · ${dataIt(c.dataScadenza)}` : ""}</option>)}
                              </select>
                              <div className="flex gap-1">
                                <input name="importo" placeholder={`Importo (max ${residuo.toFixed(2).replace(".", ",")})`} className={`${inp} flex-1`} />
                                <button className="btn-3d btn-3d-blue text-[11px] px-2">Correla</button>
                              </div>
                            </form>
                          )}
                          <Link href={`/amministrazione/scadenzario?tipo=${tipo}`} className="text-[11px] underline text-neutral-600">La scadenza non c&apos;è? Creala nello scadenzario</Link>
                        </>
                      )}
                      {modificabile && m.importo < 0 && m.stato === "DA_ABBINARE" && fattureDaCollegare.length > 0 && (() => {
                        const chi = (chiNota ?? "").toLowerCase();
                        const ord = [...fattureDaCollegare].sort((x, y) => Number(chi && y.fornitoreNome.toLowerCase().includes(chi)) - Number(chi && x.fornitoreNome.toLowerCase().includes(chi)) || Math.abs(Math.abs(x.totale) - residuo) - Math.abs(Math.abs(y.totale) - residuo)).slice(0, 80);
                        return (
                          <form action={collegaFatturaAMovimento} className="space-y-1 border border-sky-200 bg-white rounded p-1.5">
                            <input type="hidden" name="movimentoId" value={m.id} />
                            <p className="font-semibold text-sky-900">🧾 È arrivata la fattura? Collegala: si registra e risulta pagata</p>
                            <select name="fatturaId" required defaultValue="" className={`${inp} w-full`}>
                              <option value="" disabled>Scegli la fattura ricevuta…</option>
                              {ord.map((x) => <option key={x.id} value={x.id}>{x.fornitoreNome} · {x.tipoDocumento === "SPESE" ? "spese " : ""}n. {x.numeroFornitore ?? x.numero} del {dataIt(x.data)} · {eur(x.totale)}</option>)}
                            </select>
                            <button className="btn-3d btn-3d-blue text-[11px] px-2 py-0.5">Collega e segna pagata</button>
                          </form>
                        );
                      })()}
                    </div>

                    {/* --- colonna 2: registra / modifica / duplica / cancella / storna / divisione --- */}
                    <div className="space-y-2">
                      {m.stato === "DA_ABBINARE" && !chiuso && (
                        <form action={registraMovimento} className="flex gap-1">
                          <input type="hidden" name="id" value={m.id} />
                          <select name="categoria" required className={`${inp} flex-1`} defaultValue="">
                            <option value="" disabled>Registra senza documento come…</option>
                            {CATEGORIE_MOVIMENTO.map((c) => <option key={c}>{c}</option>)}
                          </select>
                          <select name="divisione" className={inp} defaultValue={m.divisione ?? ""}><option value="">Divisione…</option>{BRANDS.map((b) => <option key={b.nome}>{b.nome}</option>)}</select>
                          <button className="btn-3d btn-3d-dark text-[11px] px-2" disabled={m.abbinamenti.length > 0}>Registra</button>
                        </form>
                      )}
                      {m.stato === "REGISTRATO" && !chiuso && m.origine === "IMPORT" && (
                        <form action={annullaRegistrazione}><input type="hidden" name="id" value={m.id} /><button className="text-[11px] underline text-neutral-600">Annulla registrazione</button></form>
                      )}
                      {m.stato !== "DA_ABBINARE" && !chiuso && !m.stornatoDaId && m.origine !== "STORNO" && (
                        <form action={impostaDivisione} className="flex gap-1 items-center">
                          <input type="hidden" name="id" value={m.id} />
                          <select name="divisione" defaultValue={m.divisione ?? ""} className={inp}><option value="">Divisione: —</option>{BRANDS.map((b) => <option key={b.nome} value={b.nome}>Divisione: {b.nome}</option>)}</select>
                          <button className="text-[11px] underline text-neutral-600">ok</button>
                        </form>
                      )}
                      {modificabile && (
                        <div className="border border-neutral-200 bg-white rounded p-2 space-y-1">
                          <p className="font-semibold text-neutral-800">✏️ Modifica pagamento</p>
                          <form action={modificaMovimentoManuale} className="grid grid-cols-2 gap-1">
                            <input type="hidden" name="id" value={m.id} />
                            <label className="text-[10px] text-neutral-500">Data movimento<input type="date" name="data" defaultValue={m.data.toISOString().slice(0, 10)} className={`${inp} w-full`} /></label>
                            <label className="text-[10px] text-neutral-500">Banca/Conto<select name="contoId" defaultValue={m.contoId} className={`${inp} w-full`}>{conti.filter((c) => c.attivo || c.id === m.contoId).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
                            <label className="text-[10px] text-neutral-500">Importo €<input name="importo" defaultValue={Math.abs(m.importo).toFixed(2).replace(".", ",")} className={`${inp} w-full`} /></label>
                            <label className="text-[10px] text-neutral-500">Spese bancarie aggiuntive €<input name="commissione" defaultValue={commissioniDi.has(m.id) ? Math.abs(commissioniDi.get(m.id)!).toFixed(2).replace(".", ",") : ""} placeholder="0" className={`${inp} w-full`} /></label>
                            <label className="text-[10px] text-neutral-500 col-span-2">Descrizione<input name="descrizione" defaultValue={m.descrizione} className={`${inp} w-full`} /></label>
                            <label className="text-[10px] text-neutral-500 col-span-2">Note<input name="note" defaultValue={m.note ?? ""} className={`${inp} w-full`} /></label>
                            <button className="btn-3d btn-3d-blue text-[11px] px-2 py-0.5 col-span-2">Salva</button>
                            {m.abbinamenti.length > 0 && <p className="col-span-2 text-[10px] text-neutral-500">L&apos;importo non può scendere sotto quanto già correlato alle fatture ({eur(cent(Math.abs(m.importo) - residuo))}): per cambiarlo di più togli prima la fattura (✕).</p>}
                          </form>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 items-center">
                        {m.origine === "MANUALE" && !m.commissioneDiId && (
                          <form action={duplicaMovimento}><input type="hidden" name="id" value={m.id} /><button className="btn-3d btn-3d-outline text-[11px] px-2 py-0.5">⧉ Duplica</button></form>
                        )}
                        {modificabile && (
                          <form action={eliminaMovimentoManuale} className="flex items-center gap-1">
                            <input type="hidden" name="id" value={m.id} />
                            <button className="btn-3d btn-3d-red text-[11px] px-2 py-0.5">🗑 Cancella</button>
                            <span className="text-[10px] text-neutral-500">{m.abbinamenti.length > 0 ? "le fatture correlate tornano da pagare" : "sparisce anche la commissione"}</span>
                          </form>
                        )}
                      </div>
                      {m.origine === "MANUALE" && !m.stornatoDaId && m.abbinamenti.length === 0 && (
                        <form action={stornaMovimento} className="flex gap-1">
                          <input type="hidden" name="id" value={m.id} />
                          <input name="motivo" placeholder="Motivo storno" className={`${inp} flex-1`} />
                          <button className="btn-3d btn-3d-red text-[11px] px-2">Storna</button>
                        </form>
                      )}
                      {m.origine === "IMPORT" && <p className="text-[10px] text-neutral-500">Arriva dall&apos;estratto conto della banca: data e importo non si cambiano.</p>}
                    </div>
                  </div>
                );
                return <RigaPrimaNota key={m.id} celle={celle} dettaglio={dettaglio} colonne={COLONNE} evidenzia={m.stato === "DA_ABBINARE" && !chiuso} apertaSubito={p.apri === m.id} />;
              })}
            </tbody>
          </table>
        </div>
        {movimenti.length >= limite && p.limite !== "tutti" && <Link href={qs({ limite: String(limite + 250) })} className="text-sm underline print:hidden">Mostra altri movimenti</Link>}
      </div>

      <BarraSelezionePrimaNota azione={registraMovimentiInBlocco} categorie={[...CATEGORIE_MOVIMENTO]} divisioni={BRANDS.map((b) => b.nome)} />
    </div>
  );
}
