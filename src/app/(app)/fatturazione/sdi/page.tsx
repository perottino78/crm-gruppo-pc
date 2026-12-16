export const dynamic = "force-dynamic";

import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ambienteSdi, chiaveSdi, creditiRimasti, elencoRicevute, ultimiInvii } from "@/lib/sdi/server";
import { chiaveNascosta, infoStato, NOMI_AMBIENTE } from "@/lib/sdi/regole";
import { aggiornaStatoSdi, salvaChiaveSdi, togliChiaveSdi } from "@/app/sdi-actions";

const dataOra = (d: Date | null) => (d ? d.toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });

export default async function SdiPage({ searchParams }: { searchParams: Promise<{ errore?: string; ok?: string }> }) {
  const msg = await searchParams;
  const u = await getCurrentUser();
  const admin = u?.ruolo === "AMMINISTRATORE";
  const [chiave, ambiente, invii] = await Promise.all([chiaveSdi(), ambienteSdi(), ultimiInvii()]);
  const [conto, ricevute] = chiave ? await Promise.all([creditiRimasti(), elencoRicevute()]) : [{ crediti: null, errore: null }, { ricevute: [], errore: null }];
  const colore = ambiente === "REALE" ? "border-green-400 bg-green-50" : "border-violet-300 bg-violet-50";

  return (
    <div className="space-y-5">
      {msg.errore && <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">⚠️ {msg.errore}</p>}
      {msg.ok && <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✓ {msg.ok}</p>}

      <section className={`rounded-lg border-2 p-4 ${colore}`}>
        <h2 className="text-lg font-bold text-neutral-900">📤 Invio delle fatture allo SDI</h2>
        <p className="text-sm text-neutral-800 mt-1">Intermediario: <b>Invoicetronic</b> (invia l&apos;XML allo SDI e riporta qui l&apos;esito: consegnata, scartata con il motivo, non recapitabile).</p>
        <p className="text-sm mt-2"><b>Adesso:</b> {NOMI_AMBIENTE[ambiente]}</p>
        {chiave && <p className="text-xs text-neutral-700 mt-1">Chiave collegata: <code>{chiaveNascosta(chiave)}</code>{conto.crediti !== null && <> · crediti rimasti: <b>{conto.crediti}</b></>}{conto.errore && <span className="text-red-700"> · {conto.errore}</span>}</p>}
        {ambiente !== "REALE" && <p className="text-xs text-violet-900 mt-2">In prova le fatture <b>non arrivano allo SDI</b> né ai clienti, e non risultano «inviate»: si può provare tutto, anche con le fatture di prova, quante volte si vuole.</p>}
      </section>

      <section className="card-fase space-y-3">
        <h3 className="font-bold text-neutral-900">🔑 Collegamento</h3>
        {admin ? (
          <>
            <form action={salvaChiaveSdi} className="flex flex-wrap gap-2 items-end">
              <label className="text-xs text-neutral-700 grow min-w-64">Chiave API di Invoicetronic («ik_test_…» per la prova, «ik_live_…» per partire davvero)
                <input name="chiave" type="password" autoComplete="off" required className="border border-neutral-300 rounded px-2 py-1.5 text-sm w-full" placeholder="ik_test_…" />
              </label>
              <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5">Prova e salva</button>
            </form>
            {chiave && <form action={togliChiaveSdi}><button className="text-xs underline text-neutral-600">Togli la chiave e torna al simulatore</button></form>}
            <p className="text-xs text-neutral-600">La chiave si salva cifrata e non si rivede più per intero. Il CRM la prova prima di salvarla.</p>
          </>
        ) : <p className="text-sm text-neutral-700">Il collegamento lo imposta l&apos;amministratore.</p>}
      </section>

      <section className="card-fase space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-neutral-900">📨 Ultimi invii</h3>
          <form action={aggiornaStatoSdi}><input type="hidden" name="torna" value="/fatturazione/sdi" /><button className="btn-3d btn-3d-outline text-sm px-3 py-1.5">🔄 Aggiorna stato</button></form>
        </div>
        <p className="text-xs text-neutral-600">Gli stati si aggiornano da soli ogni pochi minuti. Per mandare una fattura: aprila e usa il riquadro «📤 Invio allo SDI».</p>
        {invii.length === 0 ? <p className="text-sm text-neutral-600">Ancora nessun invio.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-neutral-600 border-b"><th className="py-1 pr-2">Fattura</th><th className="pr-2">Cliente</th><th className="pr-2 text-right">Totale</th><th className="pr-2">Ambiente</th><th className="pr-2">Stato SDI</th><th className="pr-2">Inviata</th><th>Ultimo controllo</th></tr></thead>
              <tbody>
                {invii.map((f) => {
                  const st = infoStato(f.sdiStato);
                  return (
                    <tr key={f.id} className="border-b last:border-0 align-top">
                      <td className="py-1.5 pr-2"><Link href={`/fatturazione/fatture/${f.id}`} className="underline">{f.numero ?? "bozza"}</Link></td>
                      <td className="pr-2">{f.clienteNome}</td>
                      <td className="pr-2 text-right">{eur(f.totale)}</td>
                      <td className="pr-2 text-xs">{f.sdiAmbiente === "REALE" ? "✅ reale" : f.sdiAmbiente === "PROVA" ? "🧪 prova" : "🧪 simulatore"}</td>
                      <td className="pr-2"><span className="font-semibold" style={{ color: st.colore }}>{st.etichetta}</span>{f.sdiDescrizione && <div className="text-xs text-red-800">{f.sdiDescrizione}</div>}</td>
                      <td className="pr-2 text-xs">{dataOra(f.sdiInviataIl)}{f.sdiInviataDaNome && <div className="text-neutral-500">{f.sdiInviataDaNome}</div>}</td>
                      <td className="text-xs">{dataOra(f.sdiAggiornataIl)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {chiave && (
        <section className="card-fase space-y-2">
          <h3 className="font-bold text-neutral-900">📥 Fatture dei fornitori arrivate all&apos;intermediario</h3>
          {ambiente === "PROVA" && <p className="text-xs text-violet-900">In prova sono fatture finte create dalla sandbox (spariscono dopo 24 ore): qui si vedono soltanto, non entrano nel CRM.</p>}
          {ricevute.errore ? <p className="text-sm text-red-700">{ricevute.errore}</p> : ricevute.ricevute.length === 0 ? <p className="text-sm text-neutral-600">Nessuna.</p> : (
            <ul className="text-sm space-y-1">
              {ricevute.ricevute.slice(0, 20).map((r) => (
                <li key={r.id}>{r.nome_prestatore ?? r.prestatore ?? "—"} · {r.documents?.map((d) => `n. ${d.number ?? "?"} del ${d.date?.slice(0, 10) ?? "?"}${typeof d.amount === "number" ? ` · ${eur(d.amount)}` : ""}`).join(", ") || r.file_name}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="card-fase space-y-2 text-sm text-neutral-800">
        <h3 className="font-bold text-neutral-900">🧭 Come si prova e come si parte</h3>
        <ol className="list-decimal pl-5 space-y-1">
          <li><b>Subito, senza account:</b> il simulatore del CRM. Apri una fattura (anche di prova), scegli l&apos;esito e premi «Manda allo SDI»: dopo un minuto arriva l&apos;esito.</li>
          <li><b>Prova vera con Invoicetronic (gratis):</b> registrati su invoicetronic.com, prendi la chiave di prova «ik_test_…» e incollala qui sopra. Le fatture passano dai controlli veri dell&apos;intermediario; l&apos;esito arriva entro circa 2 ore.</li>
          <li><b>Per partire (dal 1° gennaio):</b> compra un pacchetto di crediti (1.000 fatture = 100 €, non scadono), metti la chiave «ik_live_…» e accendi l&apos;emissione vera in «Numerazione e impostazioni».</li>
          <li><b>Per ricevere le fatture dei fornitori:</b> sul portale «Fatture e Corrispettivi» dell&apos;Agenzia delle Entrate registrare il codice destinatario <b>7HD37X0</b> (lo fa il titolare o il commercialista). Finché non si cambia, le fatture dei fornitori continuano ad arrivare dove arrivano oggi.</li>
          <li><b>Conservazione a norma:</b> Invoicetronic non la fa: attivare il servizio gratuito dell&apos;Agenzia delle Entrate nello stesso portale (va rinnovato ogni 3 anni).</li>
        </ol>
      </section>
    </div>
  );
}
