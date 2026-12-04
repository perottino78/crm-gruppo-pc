// Riquadro «💳 Pagamento» di un ordine al fornitore (Ugo 2/12/2026): rate (acconto, saldo prima della spedizione, a fattura), pagamenti registrati
// come nello scadenzario, «Prosegui senza pagamento». Usato nella pagina dell'ordine e in Amministrazione › Pagamenti fornitori.
import { prisma } from "@/lib/prisma";
import RegistraPagamento from "@/components/amministrazione/RegistraPagamento";
import { METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { MODELLI_RATE, MOMENTI, STATI_PAGAMENTO, ivaFornitore, statoPagamentoOrdine, totaleConIva } from "@/lib/ordini/pagamenti-fornitori";
import { rateOrdine } from "@/lib/ordini/pagamenti-fornitori-server";
import { impostaRateOrdine, aggiungiRataOrdine, togliRataOrdine, saltaPagamentoOrdine, modificaRataOrdine, modificaPrezzoOrdine, impostaIvaFornitore } from "@/app/pagamenti-fornitori-actions";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const giorno = (d: Date | null) => (d ? d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "—");
const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const inp = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function PagamentiOrdine({ ordineId, ritorno, puoRegistrare }: { ordineId: string; ritorno: string; puoRegistrare: boolean }) {
  const o = await prisma.ordineFornitore.findUnique({ where: { id: ordineId }, select: { id: true, numero: true, anno: true, stato: true, totaleConfermato: true, consegnaConfermata: true, pagamentoSaltatoIl: true, pagamentoSaltatoMotivo: true, pagamentoSaltatoDaNome: true, fornitore: { select: { id: true, ragioneSociale: true, partitaIva: true, ivaAcquisti: true } }, righe: { select: { costoPrevisto: true } } } });
  if (!o) return null;
  const [rate, conti] = await Promise.all([
    rateOrdine(o.id),
    puoRegistrare ? prisma.contoFinanziario.findMany({ where: { attivo: true }, select: { id: true, nome: true, tipo: true }, orderBy: [{ ordine: "asc" }, { nome: "asc" }] }) : Promise.resolve([]),
  ]);
  const st = statoPagamentoOrdine({ stato: o.stato, saltato: !!o.pagamentoSaltatoIl }, rate.map((r) => ({ momento: r.momentoPagamento, importo: r.importo, residuo: r.residuo, stato: r.stato })));
  const stato = STATI_PAGAMENTO[st.stato];
  const iva = ivaFornitore(o.fornitore);
  const imponibile = o.totaleConfermato ?? o.righe.reduce((t, r) => t + (r.costoPrevisto ?? 0), 0);
  const nessunPagamento = rate.every((r) => r.abbinamenti.length === 0 && r.pagatoManuale === 0);
  const hidden = (<><input type="hidden" name="ordineId" value={o.id} /><input type="hidden" name="ritorno" value={ritorno} /></>);
  const metodi = METODI_PAGAMENTO.filter((m) => !("soloIncassi" in m));
  return (
    <section className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">💳 Pagamento al fornitore {o.fornitore.ragioneSociale}</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${stato.cls}`}>{stato.nome}</span>
      </div>
      <p className="text-xs text-neutral-600">
        Imponibile {o.totaleConfermato !== null ? "confermato" : "previsto (manca il totale confermato)"}: <b>{eur(imponibile)}</b> · {iva.iva === 0 ? <b className="text-sky-800">🌍 senza IVA ({iva.motivo})</b> : <>con IVA {iva.iva}% {eur(totaleConIva(imponibile, iva.iva))}</>}
        {o.consegnaConfermata ? <> · consegna confermata <b>{giorno(o.consegnaConfermata)}</b></> : null}
        {st.totale > 0 ? <> · rate {eur(st.totale)}, pagato <b>{eur(st.pagato)}</b>{st.daPagarePrima > 0 ? <>, <span className="font-bold text-red-700">da pagare prima della spedizione {eur(st.daPagarePrima)}</span></> : null}</> : null}
      </p>
      {st.stato === "DA_CONFERMARE" && <p className="rounded bg-neutral-50 px-3 py-2 text-sm text-neutral-700">Il fornitore non ha ancora confermato l&apos;ordine: puoi già impostare le rate, ma il passaggio resta aperto finché non arriva la conferma.</p>}
      {o.pagamentoSaltatoIl && <p className="rounded bg-violet-50 px-3 py-2 text-sm text-violet-900">⏭ Prosegue senza pagamento dal {giorno(o.pagamentoSaltatoIl)}{o.pagamentoSaltatoDaNome ? ` (${o.pagamentoSaltatoDaNome})` : ""}: {o.pagamentoSaltatoMotivo}</p>}

      {rate.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-neutral-600"><th className="py-1">Quando</th><th>Scadenza</th><th>Modalità prevista</th><th className="text-right">Importo</th><th className="text-right">Da pagare</th><th className="pl-3">Pagamento</th></tr></thead>
            <tbody>
              {rate.map((r) => {
                const m = r.momentoPagamento && r.momentoPagamento in MOMENTI ? MOMENTI[r.momentoPagamento as keyof typeof MOMENTI] : null;
                const prevista = (r.note ?? "").split("\n").find((x) => x.startsWith("Modalità prevista: "))?.slice(19) ?? "—";
                const pagata = r.residuo <= 0.004;
                return (
                  <tr key={r.id} className="border-b align-top">
                    <td className="py-1.5 pr-2"><b>{m?.nome ?? r.descrizione}</b>{m && <div className="text-[11px] text-neutral-500">{m.spiega}</div>}</td>
                    <td className="pr-2 whitespace-nowrap">{giorno(r.dataScadenza)}</td>
                    <td className="pr-2">{prevista}</td>
                    <td className="text-right whitespace-nowrap">{eur(r.importo)}</td>
                    <td className={`text-right whitespace-nowrap font-semibold ${pagata ? "text-green-700" : "text-red-700"}`}>{pagata ? "✓ pagata" : eur(r.residuo)}</td>
                    <td className="pl-3">
                      {r.pagataIl && <div className="text-[11px] text-green-800">pagata il {giorno(r.pagataIl)}</div>}
                      {puoRegistrare && r.stato !== "ANNULLATA" && (
                        <RegistraPagamento compatto conti={conti} ritorno={ritorno} metodoSuggerito={metodi.find((x) => x.nome === prevista)?.chiave ?? null}
                          scadenza={{ id: r.id, tipo: r.tipo, residuo: r.residuo, ritenuta: r.ritenuta, pagamenti: r.abbinamenti.map((a) => ({ abbinamentoId: a.id, importo: a.importo, movimento: a.movimento })) }} />
                      )}
                      {puoRegistrare && r.stato !== "ANNULLATA" && <ModificaRata id={r.id} importo={r.importo} data={iso(r.dataScadenza)} ritorno={ritorno} />}
                      {r.abbinamenti.length === 0 && r.pagatoManuale === 0 && (
                        <form action={togliRataOrdine} className="mt-1"><input type="hidden" name="scadenzaId" value={r.id} /><input type="hidden" name="ritorno" value={ritorno} /><button className="text-xs text-red-700 underline">🗑 togli la rata</button></form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {nessunPagamento && (
        <details open={rate.length === 0} className="rounded border border-blue-200 bg-blue-50/50 p-3">
          <summary className="cursor-pointer text-sm font-bold text-blue-900">{rate.length ? "↺ Rifai le rate con uno schema pronto" : "① Come si paga questo fornitore?"}</summary>
          <form action={impostaRateOrdine} className="mt-2 space-y-2">
            {hidden}
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(MODELLI_RATE).map(([k, m], i) => (
                <label key={k} className="flex cursor-pointer items-start gap-2 rounded border border-neutral-300 bg-white p-2 text-sm has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50">
                  <input type="radio" name="modello" value={k} defaultChecked={i === 0} className="mt-1" />
                  <span><b>{m.nome}</b>{m.spiega && <span className="block text-[11px] text-neutral-600">{m.spiega}</span>}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2 text-xs font-semibold text-neutral-700">
              <label className="flex flex-col gap-0.5">Imponibile €<input name="imponibile" inputMode="decimal" defaultValue={imponibile ? String(imponibile).replace(".", ",") : ""} className={`${inp} w-32`} /></label>
              <label className="flex flex-col gap-0.5">IVA %<input name="iva" inputMode="decimal" defaultValue={String(iva.iva)} className={`${inp} w-16`} /></label>
              <label className="flex flex-col gap-0.5">Come si paga<select name="metodo" defaultValue="BONIFICO" className={inp}>{metodi.map((m) => <option key={m.chiave} value={m.chiave}>{m.nome}</option>)}</select></label>
              <button className="btn-3d btn-3d-blue px-3 py-1.5 text-sm">💳 Crea le rate</button>
            </div>
            <p className="text-[11px] text-neutral-600">Le rate vanno nello scadenzario come pagamenti al fornitore, con le date proposte (acconto oggi, saldo una settimana prima della consegna confermata, a fattura 30 giorni dopo la consegna): si cambiano dallo scadenzario.</p>
          </form>
        </details>
      )}

      <div className="flex flex-wrap gap-3">
        <details className="rounded border border-amber-300 bg-amber-50/40 p-2">
          <summary className="cursor-pointer text-sm font-semibold text-amber-900">✏️ Modifica il prezzo del fornitore</summary>
          <form action={modificaPrezzoOrdine} className="mt-2 flex flex-wrap items-end gap-2 text-xs font-semibold text-neutral-700">
            {hidden}
            <label className="flex flex-col gap-0.5">Nuovo prezzo € (imponibile)<input name="totale" required inputMode="decimal" defaultValue={o.totaleConfermato !== null ? String(o.totaleConfermato).replace(".", ",") : ""} className={`${inp} w-32`} /></label>
            <label className="flex min-w-[14rem] flex-1 flex-col gap-0.5">Perché cambia<input name="motivo" required placeholder="es. sconto sul trasporto, nuova offerta" className={inp} /></label>
            <button className="btn-3d btn-3d-amber px-3 py-1.5 text-sm">💾 Salva il prezzo</button>
          </form>
          <p className="mt-1 text-[11px] font-normal text-neutral-600">Il prezzo va nei costi della pratica. Poi sistema le rate con «✏️ Modifica» o rifalle.</p>
        </details>
        <details className="rounded border border-sky-200 p-2">
          <summary className="cursor-pointer text-sm font-semibold text-sky-900">🌍 IVA del fornitore: {iva.iva === 0 ? "senza IVA" : `${iva.iva}%`}</summary>
          <form action={impostaIvaFornitore} className="mt-2 flex flex-wrap items-end gap-2 text-xs font-semibold text-neutral-700">
            <input type="hidden" name="soggettoId" value={o.fornitore.id} /><input type="hidden" name="ritorno" value={ritorno} />
            <label className="flex flex-col gap-0.5">Per {o.fornitore.ragioneSociale}
              <select name="iva" defaultValue={o.fornitore.ivaAcquisti == null ? "auto" : String(o.fornitore.ivaAcquisti)} className={inp}>
                <option value="auto">Automatica (ora: {iva.iva === 0 ? "senza IVA" : `${iva.iva}%`}, {iva.motivo})</option>
                <option value="0">Senza IVA (fornitore estero)</option><option value="22">22%</option><option value="10">10%</option><option value="4">4%</option>
              </select></label>
            <button className="btn-3d btn-3d-outline px-3 py-1.5 text-sm">Salva</button>
          </form>
          <p className="mt-1 text-[11px] font-normal text-neutral-600">Vale per tutti gli ordini di questo fornitore. In automatico: P.IVA estera o società estera (S.L., GmbH, Ltd…) = senza IVA.</p>
        </details>
        <details className="rounded border border-neutral-200 p-2">
          <summary className="cursor-pointer text-sm font-semibold">➕ Aggiungi una rata a mano</summary>
          <form action={aggiungiRataOrdine} className="mt-2 flex flex-wrap items-end gap-2 text-xs font-semibold text-neutral-700">
            {hidden}
            <label className="flex flex-col gap-0.5">Quando<select name="momento" className={inp}>{Object.entries(MOMENTI).map(([k, m]) => <option key={k} value={k}>{m.nome}</option>)}</select></label>
            <label className="flex flex-col gap-0.5">Importo € (IVA compresa)<input name="importo" inputMode="decimal" required className={`${inp} w-28`} /></label>
            <label className="flex flex-col gap-0.5">Scadenza<input type="date" name="data" defaultValue={iso(o.consegnaConfermata)} className={inp} /></label>
            <label className="flex flex-col gap-0.5">Come si paga<select name="metodo" defaultValue="BONIFICO" className={inp}>{metodi.map((m) => <option key={m.chiave} value={m.chiave}>{m.nome}</option>)}</select></label>
            <label className="flex flex-col gap-0.5">Nota<input name="nota" className={`${inp} w-48`} placeholder="es. proforma n. 123" /></label>
            <button className="btn-3d btn-3d-outline px-3 py-1.5 text-sm">Aggiungi</button>
          </form>
        </details>
        <details className="rounded border border-violet-200 p-2">
          <summary className="cursor-pointer text-sm font-semibold text-violet-900">⏭ {o.pagamentoSaltatoIl ? "Prosegue senza pagamento" : "Prosegui senza pagamento"}</summary>
          <form action={saltaPagamentoOrdine} className="mt-2 flex flex-wrap items-end gap-2 text-xs font-semibold text-neutral-700">
            {hidden}
            {o.pagamentoSaltatoIl ? (
              <><input type="hidden" name="annulla" value="1" /><span className="font-normal">Il pagamento non blocca questo ordine.</span><button className="btn-3d btn-3d-outline px-3 py-1.5 text-sm">↺ Rimetti il pagamento richiesto</button></>
            ) : (
              <><label className="flex min-w-[16rem] flex-1 flex-col gap-0.5">Perché? (resta scritto)<input name="motivo" required placeholder="es. conto aperto col fornitore, si paga a fine mese" className={inp} /></label>
                <button className="btn-3d btn-3d-purple px-3 py-1.5 text-sm">⏭ Prosegui senza pagamento</button></>
            )}
          </form>
        </details>
      </div>
    </section>
  );
}

/** ✏️ Modifica di una rata: importo, scadenza e motivo (usato anche nell'elenco dei pagamenti ai fornitori). */
export function ModificaRata({ id, importo, data, ritorno }: { id: string; importo: number; data: string; ritorno: string }) {
  return (
    <details className="mt-1 text-left">
      <summary className="cursor-pointer text-xs font-semibold text-amber-800 underline">✏️ Modifica</summary>
      <form action={modificaRataOrdine} className="mt-1 flex flex-wrap items-end gap-2 rounded border border-amber-200 bg-amber-50 p-2 text-xs font-semibold text-neutral-700">
        <input type="hidden" name="scadenzaId" value={id} /><input type="hidden" name="ritorno" value={ritorno} />
        <label className="flex flex-col gap-0.5">Importo €<input name="importo" required inputMode="decimal" defaultValue={String(importo).replace(".", ",")} className={`${inp} w-28`} /></label>
        <label className="flex flex-col gap-0.5">Scadenza<input type="date" name="data" defaultValue={data} className={inp} /></label>
        <label className="flex min-w-[12rem] flex-1 flex-col gap-0.5">Perché (facoltativo)<input name="motivo" placeholder="es. sconto sul trasporto" className={inp} /></label>
        <button className="btn-3d btn-3d-amber px-3 py-1 text-xs">💾 Salva</button>
      </form>
    </details>
  );
}
