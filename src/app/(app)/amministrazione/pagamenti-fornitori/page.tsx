export const dynamic = "force-dynamic";

// Amministrazione › Pagamenti fornitori (Ugo 2/12/2026), per Debora.
// Correzione di Ugo (stesso giorno): ci sono solo gli ordini che Laura ha confermato scrivendo il prezzo del fornitore
// (senza prezzo l'amministrazione non sa quanto pagare) e i pagamenti si vedono come in uno scadenzario: una riga per rata,
// raggruppate per mese di scadenza, con «Registra pagamento» su ogni riga. In cima gli ordini confermati con le rate ancora da impostare.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { residuoScadenza } from "@/lib/amministrazione/server";
import { oggiUtc } from "@/lib/amministrazione/filtri";
import { METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { MOMENTI, STATI_PAGAMENTO, ivaFornitore, ordineDaPagare } from "@/lib/ordini/pagamenti-fornitori";
import { statiPagamentoOrdini } from "@/lib/ordini/pagamenti-fornitori-server";
import { leggiOrdine, ordina, corrisponde, alfabetico } from "@/lib/ricerca/ordinamento";
import CercaEOrdina from "@/components/CercaEOrdina";
import RegistraPagamento from "@/components/amministrazione/RegistraPagamento";
import { ModificaRata } from "@/components/ordini/PagamentiOrdine";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const giorno = (d: Date | null) => (d ? d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—");
const cent = (n: number) => Math.round(n * 100) / 100;
const CONFERMATI = ["CONFERMATO", "EVASO_PARZIALE", "EVASO"];

type P = { vista?: string; commessa?: string; q?: string; ordine?: string; ok?: string; errore?: string };

export default async function PagamentiFornitoriPage({ searchParams }: { searchParams: Promise<P> }) {
  const p = await searchParams;
  const tuttiOrdini = (await prisma.ordineFornitore.findMany({
    where: { stato: { notIn: ["BOZZA", "ANNULLATO"] }, ...(p.commessa ? { commessaId: p.commessa } : {}) },
    select: { id: true, numero: true, anno: true, stato: true, totaleConfermato: true, consegnaConfermata: true, pagamentoSaltatoIl: true, dataOrdine: true, totaleConfermatoDaNome: true, fornitore: { select: { ragioneSociale: true, partitaIva: true, ivaAcquisti: true } }, commessa: { select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } } } } },
    orderBy: [{ anno: "desc" }, { numero: "desc" }],
    take: 1000,
  })).filter((o) => ordineDaPagare(o.stato));
  // solo gli ordini confermati con il prezzo del fornitore
  const ordini = tuttiOrdini.filter((o) => CONFERMATI.includes(o.stato) && o.totaleConfermato !== null);
  const senzaPrezzo = tuttiOrdini.filter((o) => CONFERMATI.includes(o.stato) && o.totaleConfermato === null);
  const ordineDi = new Map(ordini.map((o) => [o.id, o]));
  const [stati, rateDb, conti] = await Promise.all([
    statiPagamentoOrdini(ordini),
    ordini.length ? prisma.scadenza.findMany({
      where: { ordineFornitoreId: { in: ordini.map((o) => o.id) }, tipo: "PAGAMENTO", stato: { not: "ANNULLATA" } },
      include: { abbinamenti: { select: { id: true, importo: true, movimento: { select: { id: true, data: true, metodo: true, origine: true, confermatoIl: true, daConfermare: true, conto: { select: { nome: true } } } } } } },
    }) : Promise.resolve([]),
    prisma.contoFinanziario.findMany({ where: { attivo: true }, select: { id: true, nome: true, tipo: true }, orderBy: [{ ordine: "asc" }, { nome: "asc" }] }),
  ]);
  const oggi = oggiUtc();
  const fra7 = new Date(oggi.getTime() + 7 * 86_400_000);
  const rate = rateDb.map((r) => {
    const o = ordineDi.get(r.ordineFornitoreId!)!;
    const residuo = residuoScadenza(r);
    return { ...r, o, residuo, pagata: residuo <= 0.004, scaduta: residuo > 0.004 && !!r.dataScadenza && r.dataScadenza < oggi };
  });
  const daPagare = rate.filter((r) => !r.pagata);
  const somma = (l: typeof rate) => cent(l.reduce((t, r) => t + r.residuo, 0));
  const totScaduto = somma(daPagare.filter((r) => r.scaduta));
  const tot7 = somma(daPagare.filter((r) => !r.scaduta && r.dataScadenza && r.dataScadenza <= fra7));
  const totPrima = somma(daPagare.filter((r) => r.momentoPagamento !== "DOPO_CONSEGNA"));
  const totTutto = somma(daPagare);

  const vista = p.vista === "pagate" || p.vista === "tutte" ? p.vista : "da-pagare";
  const ordine = leggiOrdine(p.ordine, "vecchi");
  const cerca = (o: (typeof ordini)[number]) => corrisponde(p.q, [`${o.numero}/${o.anno}`, o.fornitore.ragioneSociale, o.commessa ? `${o.commessa.numero}/${o.commessa.anno}` : "", o.commessa?.cliente.nome]);
  const visibili = ordina(rate.filter((r) => (vista === "tutte" || (vista === "pagate" ? r.pagata : !r.pagata)) && cerca(r.o)), ordine, (r) => r.dataScadenza, (r) => r.o.fornitore.ragioneSociale);
  const daImpostare = ordina(ordini.filter((o) => stati.get(o.id)?.stato === "DA_IMPOSTARE" && cerca(o)), ordine, (o) => o.dataOrdine, (o) => o.fornitore.ragioneSociale);

  // come lo scadenzario: gruppi per mese di scadenza (in ordine alfabetico un solo gruppo)
  const gruppi = new Map<string, typeof visibili>();
  for (const r of visibili) {
    const k = alfabetico(ordine) ? "alfabetico" : r.dataScadenza ? r.dataScadenza.toISOString().slice(0, 7) : "senza-data";
    gruppi.set(k, [...(gruppi.get(k) ?? []), r]);
  }
  const nomeGruppo = (k: string) => k === "alfabetico" ? (ordine === "az" ? "Fornitori dalla A alla Z" : "Fornitori dalla Z alla A") : k === "senza-data" ? "Senza data" : new Date(`${k}-15T12:00:00Z`).toLocaleDateString("it-IT", { month: "long", year: "numeric" });
  const link = (x: Partial<P>) => `/amministrazione/pagamenti-fornitori?${new URLSearchParams(Object.entries({ vista: p.vista, commessa: p.commessa, q: p.q, ordine: p.ordine, ...x }).filter(([, v]) => v) as [string, string][])}`;
  const ritorno = link({});
  const pill = (a: boolean) => `rounded-full border px-3 py-1 text-xs font-semibold ${a ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white text-neutral-700"}`;
  const metodi = METODI_PAGAMENTO.filter((m) => !("soloIncassi" in m));
  const pratica = p.commessa ? tuttiOrdini[0]?.commessa : null;

  return (
    <div className="space-y-4">
      {p.ok && <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {p.ok}</p>}
      {p.errore && <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{p.errore}</p>}
      <div>
        <h2 className="text-xl font-bold">💳 Pagamenti ai fornitori</h2>
        <p className="text-sm text-neutral-600">Qui arrivano gli ordini che l&apos;ufficio ordini ha confermato <b>con il prezzo del fornitore</b>. Per ognuno si impostano le rate (acconto, saldo prima della spedizione, a fattura) e poi si pagano come nello scadenzario.</p>
        {pratica && <p className="mt-1 text-sm">Solo la pratica <b>{pratica.numero}/{pratica.anno}</b> di {pratica.cliente.nome} · <Link href="/amministrazione/pagamenti-fornitori" className="underline">vedi tutte</Link> · <Link href={`/commesse/${pratica.id}`} className="underline">apri la pratica</Link></p>}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tot titolo="Scaduto" valore={totScaduto} cls="text-red-700" />
        <Tot titolo="Entro 7 giorni" valore={tot7} cls="text-orange-700" />
        <Tot titolo="Da pagare prima della spedizione" valore={totPrima} cls="text-red-700" />
        <Tot titolo="Totale da pagare" valore={totTutto} cls="text-neutral-900" />
      </div>

      {senzaPrezzo.length > 0 && (
        <details className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <summary className="cursor-pointer font-semibold">⚠️ {senzaPrezzo.length} ordini confermati senza il prezzo del fornitore: non sono qui finché l&apos;ufficio ordini non lo scrive</summary>
          <ul className="mt-2 list-disc pl-5">
            {senzaPrezzo.map((o) => <li key={o.id}><Link href={`/ordini-fornitori/${o.id}?passo=conferma`} className="underline">Ordine {o.numero}/{o.anno} · {o.fornitore.ragioneSociale}</Link>{o.commessa ? ` · ${o.commessa.cliente.nome}` : ""}</li>)}
          </ul>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Link href={link({ vista: undefined })} className={pill(vista === "da-pagare")}>Da pagare ({daPagare.length})</Link>
        <Link href={link({ vista: "pagate" })} className={pill(vista === "pagate")}>Pagate ({rate.length - daPagare.length})</Link>
        <Link href={link({ vista: "tutte" })} className={pill(vista === "tutte")}>Tutte ({rate.length})</Link>
        <CercaEOrdina className="sm:ml-auto" q={p.q} ordine={ordine} mantieni={{ vista: p.vista, commessa: p.commessa }} segnaposto="Fornitore, ordine, cliente, pratica…" />
      </div>
      {p.q && <p className="text-xs text-neutral-600">Ricerca «{p.q}» · <Link href={link({ q: undefined })} className="underline">togli la ricerca</Link></p>}

      {daImpostare.length > 0 && (
        <section className="rounded-lg border border-amber-300 bg-white">
          <h3 className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">📝 Confermati da Laura: imposta le rate ({daImpostare.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs text-neutral-600 [&>th]:px-3 [&>th]:py-1.5"><th>Fornitore</th><th>Ordine</th><th>Pratica</th><th>Consegna</th><th className="text-right">Prezzo del fornitore</th><th /></tr></thead>
              <tbody>
                {daImpostare.map((o) => (
                  <tr key={o.id} className="border-b [&>td]:px-3 [&>td]:py-1.5">
                    <td className="font-semibold">{o.fornitore.ragioneSociale}</td>
                    <td className="whitespace-nowrap">{o.numero}/{o.anno}<div className="text-[11px] text-neutral-500">del {giorno(o.dataOrdine)}</div></td>
                    <td>{o.commessa ? <Link href={`/commesse/${o.commessa.id}`} className="underline">{o.commessa.numero}/{o.commessa.anno} · {o.commessa.cliente.nome}</Link> : "—"}</td>
                    <td className="whitespace-nowrap">{giorno(o.consegnaConfermata)}</td>
                    <td className="whitespace-nowrap text-right font-semibold">{eur(o.totaleConfermato!)}<div className="text-[11px] font-normal text-neutral-500">{ivaFornitore(o.fornitore).iva === 0 ? <span className="font-semibold text-sky-800">🌍 senza IVA</span> : `+ IVA ${ivaFornitore(o.fornitore).iva}%`}{o.totaleConfermatoDaNome ? ` · da ${o.totaleConfermatoDaNome}` : ""}</div></td>
                    <td className="text-right"><Link href={`/amministrazione/pagamenti-fornitori/${o.id}`} className="btn-3d btn-3d-amber whitespace-nowrap px-3 py-1 text-xs">📝 Imposta le rate</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full min-w-[980px] text-sm">
          <thead><tr className="border-b bg-neutral-50 text-left text-xs text-neutral-600 [&>th]:px-2 [&>th]:py-2"><th>Scadenza</th><th>Fornitore</th><th>Ordine e pratica</th><th>Rata</th><th>Modalità prevista</th><th className="text-right">Importo</th><th className="text-right">Da pagare</th><th className="text-right">Pagamento</th></tr></thead>
          {[...gruppi.entries()].map(([k, lista]) => (
            <tbody key={k}>
              <tr className="bg-neutral-100 text-xs font-bold uppercase tracking-wide text-neutral-700"><td colSpan={6} className="px-2 py-1.5">{nomeGruppo(k)}</td><td className="px-2 py-1.5 text-right">{eur(somma(lista))}</td><td /></tr>
              {lista.map((r) => {
                const m = r.momentoPagamento && r.momentoPagamento in MOMENTI ? MOMENTI[r.momentoPagamento as keyof typeof MOMENTI] : null;
                const prevista = (r.note ?? "").split("\n").find((x) => x.startsWith("Modalità prevista: "))?.slice(19) ?? "—";
                const st = STATI_PAGAMENTO[stati.get(r.o.id)?.stato ?? "DA_PAGARE"];
                return (
                  <tr key={r.id} className={`border-b align-top [&>td]:px-2 [&>td]:py-1.5 ${r.scaduta ? "bg-red-50/60" : ""}`}>
                    <td className={`whitespace-nowrap ${r.scaduta ? "font-bold text-red-700" : ""}`}>{giorno(r.dataScadenza)}{r.scaduta && <div className="text-[11px]">scaduta</div>}</td>
                    <td className="font-semibold">{r.o.fornitore.ragioneSociale}{ivaFornitore(r.o.fornitore).iva === 0 && <div className="text-[10px] font-semibold text-sky-800">🌍 estero, senza IVA</div>}</td>
                    <td>
                      <Link href={`/amministrazione/pagamenti-fornitori/${r.o.id}`} className="underline">Ordine {r.o.numero}/{r.o.anno}</Link>
                      {r.o.commessa && <div className="text-[11px] text-neutral-600"><Link href={`/commesse/${r.o.commessa.id}`} className="underline">{r.o.commessa.numero}/{r.o.commessa.anno} · {r.o.commessa.cliente.nome}</Link></div>}
                      <span className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.nome}</span>
                    </td>
                    <td>{m?.nome ?? r.descrizione}</td>
                    <td className="text-xs">{prevista}</td>
                    <td className="whitespace-nowrap text-right">{eur(r.importo)}</td>
                    <td className={`whitespace-nowrap text-right font-semibold ${r.pagata ? "text-green-700" : "text-red-700"}`}>{r.pagata ? "✓ pagata" : eur(r.residuo)}</td>
                    <td className="text-right">
                      {r.pagataIl && <div className="text-[11px] text-green-800">pagata il {giorno(r.pagataIl)}</div>}
                      {r.abbinamenti.map((a) => <div key={a.id} className="text-[11px] text-green-800">✓ {giorno(a.movimento.data)} · {eur(a.importo)} · {a.movimento.conto.nome}</div>)}
                      <details className="relative">
                        <summary className={`btn-3d ${r.pagata ? "btn-3d-outline" : "btn-3d-green"} inline-block cursor-pointer list-none px-3 py-1 text-xs`}>{r.pagata ? "Gestisci" : "💶 Paga"}</summary>
                        <div className="absolute right-0 z-20 mt-1 w-[26rem] max-w-[90vw] rounded-lg border border-neutral-300 bg-white p-3 shadow-lg">
                          <RegistraPagamento compatto conti={conti} ritorno={ritorno} metodoSuggerito={metodi.find((x) => x.nome === prevista)?.chiave ?? null}
                            scadenza={{ id: r.id, tipo: r.tipo, residuo: r.residuo, ritenuta: r.ritenuta, pagamenti: r.abbinamenti.map((a) => ({ abbinamentoId: a.id, importo: a.importo, movimento: a.movimento })) }} />
                        </div>
                      </details>
                      <ModificaRata id={r.id} importo={r.importo} data={r.dataScadenza ? r.dataScadenza.toISOString().slice(0, 10) : ""} ritorno={ritorno} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
          {visibili.length === 0 && <tbody><tr><td colSpan={8} className="px-3 py-6 text-center text-neutral-500">{p.q ? "Nessuna rata trovata con questa ricerca." : vista === "da-pagare" ? "Nessuna rata da pagare. 👍" : "Nessuna rata."}</td></tr></tbody>}
        </table>
      </div>
    </div>
  );
}

function Tot({ titolo, valore, cls }: { titolo: string; valore: number; cls: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <p className="text-xs text-neutral-500">{titolo}</p>
      <p className={`text-xl font-extrabold ${cls}`}>{eur(valore)}</p>
    </div>
  );
}
