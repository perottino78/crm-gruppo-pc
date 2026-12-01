"use client";

// Materiale di un intervento (Ugo 1/12/2026): lo stesso «cerca nel listino / articoli / testo libero / angolari / legni» del «Carica rilievo».
// Si compone la lista qui e si salva in un colpo: le righe vanno all'ufficio ordini con il bollino dell'intervento, il costo sul progetto.
import { useEffect, useState } from "react";
import ScegliMateriale, { type MaterialeInLista } from "./ScegliMateriale";
import ListaMateriale from "./ListaMateriale";

export default function MaterialeIntervento({ azione, assistenzaId, brandId, fornitori, salvato, nonSalvato }: {
  azione: (fd: FormData) => Promise<void>; assistenzaId: string; brandId: string; fornitori: { id: string; ragioneSociale: string }[];
  /** cambia dopo ogni salvataggio riuscito: la lista si svuota; se il salvataggio non riesce la lista resta per correggerla */
  salvato?: string | null;
  /** il salvataggio di prima non è riuscito: si rimette la lista com'era */
  nonSalvato?: boolean;
}) {
  const [lista, setLista] = useState<MaterialeInLista[]>([]);
  // dopo «Salva» la pagina si ricarica: se il salvataggio non è riuscito la lista torna com'era (copia nel browser), se è riuscito si butta
  const chiave = `materiale-intervento:${assistenzaId}`;
  useEffect(() => {
    try {
      if (salvato) { sessionStorage.removeItem(chiave); return; }
      if (!nonSalvato) return;
      const vecchia = sessionStorage.getItem(chiave);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- ripristino della lista dopo un salvataggio non riuscito
      if (vecchia) setLista(JSON.parse(vecchia) as MaterialeInLista[]);
    } catch { /* senza memoria del browser si riparte da vuoto */ }
  }, [salvato, nonSalvato, chiave]);
  return (
    <div className="mt-2 rounded border border-amber-200 bg-amber-50/40 p-2">
      <p className="text-xs font-bold text-amber-950">➕ Materiale da ordinare per l&apos;intervento</p>
      <div className="my-2 rounded border border-neutral-200 bg-white"><ListaMateriale lista={lista} setLista={setLista} fornitori={fornitori} /></div>
      <ScegliMateriale brandId={brandId} fornitori={fornitori} onAggiungi={(m) => setLista([...lista, m])} />
      <form action={azione} className="mt-2" onSubmit={() => { try { sessionStorage.setItem(chiave, JSON.stringify(lista.map(({ allegato: _a, ...x }) => x))); } catch { /* niente */ } }}>
        <input type="hidden" name="assistenzaId" value={assistenzaId} />
        <input type="hidden" name="complementi" value={JSON.stringify(lista.map(({ etichetta: _e, base: _b, fornDefault: _f, fuori: _u, ...x }) => x))} />
        <button disabled={!lista.length} className="btn-3d btn-3d-amber text-sm px-4 py-2 disabled:opacity-50">💾 Salva il materiale dell&apos;intervento{lista.length ? ` (${lista.length})` : ""}</button>
        <span className="ml-2 text-[11px] text-neutral-600">Aggiungi alla lista uno o più pezzi, poi salva: vanno all&apos;ufficio ordini (ordine, conferma, arrivo in magazzino) e il costo resta sul progetto.</span>
      </form>
    </div>
  );
}
