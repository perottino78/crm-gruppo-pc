"use client";

// Lista del materiale da aggiungere con «modifica», «duplica» e «togli» su ogni riga (anche angolari e legni):
// la usano il «Carica rilievo» e il materiale degli interventi (Ugo 1/12/2026).
import { useState } from "react";
import { etichettaMateriale, type MaterialeInLista } from "./ScegliMateriale";
import ConfiguraAngolare from "@/components/ordini/ConfiguraAngolare";
import ConfiguraLegno from "@/components/ordini/ConfiguraLegno";

const inp = "border border-neutral-300 rounded px-2 py-1 text-sm";

export default function ListaMateriale({ lista, setLista, fornitori }: {
  lista: MaterialeInLista[]; setLista: (l: MaterialeInLista[]) => void; fornitori: { id: string; ragioneSociale: string }[];
}) {
  // riga in modifica (indice) e valori che si stanno scrivendo
  const [inModifica, setInModifica] = useState<number | null>(null);
  const [bozza, setBozza] = useState<{ quantita: string; fornitoreId: string; note: string; descrizione: string }>({ quantita: "1", fornitoreId: "", note: "", descrizione: "" });
  function apriModifica(i: number) {
    const m = lista[i];
    setBozza({ quantita: String(m.quantita ?? 1), fornitoreId: m.fornitoreId ?? "", note: m.note ?? "", descrizione: m.tipo === "T" ? (m.descrizione ?? "") : "" });
    setInModifica(i);
  }
  function salvaModifica() {
    if (inModifica === null) return;
    setLista(lista.map((m, j) => {
      if (j !== inModifica) return m;
      const nuovo: MaterialeInLista = { ...m, quantita: bozza.quantita.trim() || "1", fornitoreId: bozza.fornitoreId || null, note: bozza.note.trim() || null };
      if (m.tipo === "T" && bozza.descrizione.trim()) { nuovo.descrizione = bozza.descrizione.trim(); nuovo.base = bozza.descrizione.trim(); }
      return { ...nuovo, etichetta: etichettaMateriale(nuovo, fornitori) };
    }));
    setInModifica(null);
  }
  /** Angolare o legno rifatto nel suo configuratore: misure, colore, pezzi e nota nuovi; fornitore dalla tendina. */
  function sostituisci(i: number, campi: Partial<MaterialeInLista>) {
    setLista(lista.map((m, j) => {
      if (j !== i) return m;
      const nuovo: MaterialeInLista = { ...m, ...campi, fornitoreId: bozza.fornitoreId || null };
      return { ...nuovo, etichetta: etichettaMateriale(nuovo, fornitori) };
    }));
    setInModifica(null);
  }
  const btn = "w-full rounded border px-2 py-0.5 text-xs font-semibold text-center";
  /** Una copia subito sotto, da correggere (misura, quantità…). La foto/PDF allegato non si copia: pesa e va nei documenti una volta sola. */
  function duplica(i: number) {
    const { allegato: _a, ...copia } = lista[i];
    const nuova: MaterialeInLista = { ...copia, fuori: null };
    setLista([...lista.slice(0, i + 1), { ...nuova, etichetta: etichettaMateriale(nuova, fornitori) }, ...lista.slice(i + 1)]);
    setInModifica(null);
  }
  return (
    <>
          {lista.length ? (
            <ul className="divide-y divide-neutral-100 text-sm">
              {lista.map((m, i) => {
                const configuratore = (m.tipo === "ANG" || m.tipo === "LEG") && m.codice;
                const tendinaFornitore = (
                  <label className="flex flex-col gap-1 text-xs font-bold text-neutral-800">Fornitore
                    <select value={bozza.fornitoreId} onChange={(e) => setBozza({ ...bozza, fornitoreId: e.target.value })} className={`${inp} max-w-60`}>
                      <option value="">{m.fornDefault ? `quello del listino (${m.fornDefault})` : "da scegliere…"}</option>
                      {fornitori.map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale}</option>)}
                    </select>
                  </label>
                );
                return (
                <li key={i} className="py-2">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1 pt-0.5">
                      <span>🧩 {m.etichetta}</span>{m.note && <span className="ml-1 text-xs text-neutral-600">({m.note})</span>}
                    </div>
                    <div className="flex w-32 shrink-0 flex-col gap-1">
                      <button type="button" onClick={() => (inModifica === i ? setInModifica(null) : apriModifica(i))} className={`${btn} border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100`}>{inModifica === i ? "✕ Annulla" : "✏️ Modifica"}</button>
                      <button type="button" onClick={() => duplica(i)} className={`${btn} border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100`} title="Mette una copia subito sotto, da correggere">⧉ Duplica</button>
                      <button type="button" onClick={() => { setLista(lista.filter((_, j) => j !== i)); setInModifica(null); }} className={`${btn} border-red-300 bg-red-50 text-red-800 hover:bg-red-100`}>🗑 Togli</button>
                    </div>
                  </div>
                  {inModifica === i && (configuratore ? (
                    <div className={`mt-2 space-y-2 rounded border p-2 ${m.tipo === "ANG" ? "border-slate-300 bg-slate-50" : "border-amber-300 bg-amber-50"}`}>
                      {tendinaFornitore}
                      {m.tipo === "ANG" ? (
                        <ConfiguraAngolare key={i} prezzo="costo" testoPulsante="✓ Salva la modifica" iniziale={{ codice: m.codice!, pezzi: Number(m.quantita) || 1, nota: m.note }}
                          onScegli={(x, codice, descrizione, extra) => {
                            const allegato = extra.allegato ?? m.allegato ?? null;
                            sostituisci(i, { codice, descrizione, base: descrizione, quantita: String(x.pezzi), note: extra.nota || null, allegato, fuori: allegato ? `📎 ${allegato.nome}` : null });
                          }} />
                      ) : (
                        <ConfiguraLegno key={i} prezzo="costo" testoPulsante="✓ Salva la modifica" iniziale={{ codice: m.codice!, pezzi: Number(m.quantita) || 1, nota: m.note }}
                          onScegli={(x, codice, descrizione, nota) => sostituisci(i, { codice, descrizione, base: descrizione, quantita: String(x.pezzi), note: nota || null })} />
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap items-end gap-2 rounded border border-blue-200 bg-blue-50/60 p-2">
                      {m.tipo === "T" && <label className="flex flex-col gap-1 text-xs font-bold text-neutral-800">Descrizione<input value={bozza.descrizione} onChange={(e) => setBozza({ ...bozza, descrizione: e.target.value })} className={`${inp} w-64`} /></label>}
                      <label className="flex flex-col gap-1 text-xs font-bold text-neutral-800">Quantità<input value={bozza.quantita} onChange={(e) => setBozza({ ...bozza, quantita: e.target.value })} inputMode="numeric" className={`${inp} w-20`} /></label>
                      {tendinaFornitore}
                      <label className="flex flex-col gap-1 text-xs font-bold text-neutral-800">Note<input value={bozza.note} onChange={(e) => setBozza({ ...bozza, note: e.target.value })} className={`${inp} w-56`} /></label>
                      <button type="button" onClick={salvaModifica} className="btn-3d btn-3d-teal text-sm px-3 py-1.5">✓ Salva la modifica</button>
                    </div>
                  ))}
                </li>
                );
              })}
            </ul>
          ) : <p className="px-2 py-1 text-xs text-neutral-500">Niente da aggiungere per ora.</p>}
    </>
  );
}
