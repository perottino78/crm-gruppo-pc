"use client";

// Materiale di un intervento (Ugo 1/12/2026): lo stesso «cerca nel listino / articoli / testo libero / angolari / legni» del «Carica rilievo».
// Si compone la lista qui e si salva in un colpo: le righe vanno all'ufficio ordini con il bollino dell'intervento, il costo sul progetto.
import { useState } from "react";
import ScegliMateriale, { type MaterialeInLista } from "./ScegliMateriale";

export default function MaterialeIntervento({ azione, assistenzaId, brandId, fornitori }: {
  azione: (fd: FormData) => Promise<void>; assistenzaId: string; brandId: string; fornitori: { id: string; ragioneSociale: string }[];
}) {
  const [lista, setLista] = useState<MaterialeInLista[]>([]);
  return (
    <div className="mt-2 rounded border border-amber-200 bg-amber-50/40 p-2">
      <p className="text-xs font-bold text-amber-950">➕ Materiale da ordinare per l&apos;intervento</p>
      {lista.length > 0 && (
        <ul className="my-2 space-y-1 text-sm">
          {lista.map((m, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span>🧩 {m.etichetta}</span>{m.note && <span className="text-xs text-neutral-600">({m.note})</span>}
              <button type="button" onClick={() => setLista(lista.filter((_, j) => j !== i))} className="text-xs text-red-700 underline">togli</button>
            </li>
          ))}
        </ul>
      )}
      <ScegliMateriale brandId={brandId} fornitori={fornitori} onAggiungi={(m) => setLista([...lista, m])} />
      <form action={azione} className="mt-2">
        <input type="hidden" name="assistenzaId" value={assistenzaId} />
        <input type="hidden" name="complementi" value={JSON.stringify(lista.map(({ etichetta: _e, base: _b, fornDefault: _f, fuori: _u, ...x }) => x))} />
        <button disabled={!lista.length} className="btn-3d btn-3d-amber text-sm px-4 py-2 disabled:opacity-50">💾 Salva il materiale dell&apos;intervento{lista.length ? ` (${lista.length})` : ""}</button>
        <span className="ml-2 text-[11px] text-neutral-600">Aggiungi alla lista uno o più pezzi, poi salva: vanno all&apos;ufficio ordini (ordine, conferma, arrivo in magazzino) e il costo resta sul progetto.</span>
      </form>
    </div>
  );
}
