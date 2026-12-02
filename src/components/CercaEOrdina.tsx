"use client";
// Ricerca rapida + tendina dell'ordine, uguale in tutti gli elenchi dell'amministrazione (Ugo 2/12/2026).
// Modulo GET: cambiare l'ordine aggiorna subito l'elenco, la ricerca parte con Invio o «Cerca».
import { ORDINAMENTI, type Ordine } from "@/lib/ricerca/ordinamento";

export default function CercaEOrdina({ q, ordine, mantieni = {}, segnaposto = "Cerca…", conRicerca = true, className = "" }: {
  q?: string; ordine: Ordine; mantieni?: Record<string, string | undefined>; segnaposto?: string; conRicerca?: boolean; className?: string;
}) {
  return (
    <form className={`flex flex-wrap items-center gap-2 ${className}`}>
      {Object.entries(mantieni).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      {conRicerca && <input type="search" name="q" defaultValue={q ?? ""} placeholder={`🔍 ${segnaposto}`} className="w-56 rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm sm:w-64" />}
      <label className="flex items-center gap-1 text-xs text-neutral-600">Ordine
        <select name="ordine" defaultValue={ordine} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900">
          {ORDINAMENTI.map((o) => <option key={o.valore} value={o.valore}>{o.nome}</option>)}
        </select>
      </label>
      {conRicerca && <button className="btn-3d btn-3d-dark px-3 py-1.5 text-xs">Cerca</button>}
    </form>
  );
}
