"use client";
// Purafonte, «Fine lavori»: data di fine lavori (di serie oggi, anche nel passato per le pratiche importate)
// e scadenza del cambio filtri (di serie un anno dopo, modificabile). Ugo 9/12/2026.
import { useState } from "react";

function piuUnAnno(g: string): string {
  const [y, m, d] = g.split("-").map(Number);
  if (!y) return "";
  const ultimo = new Date(Date.UTC(y + 1, m, 0)).getUTCDate();
  return `${y + 1}-${String(m).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
}

export default function DateFineLavoriFiltri({ oggi }: { oggi: string }) {
  const [fine, setFine] = useState(oggi);
  const [scad, setScad] = useState(piuUnAnno(oggi));
  const [aMano, setAMano] = useState(false);
  const inp = "border rounded px-2 py-1 text-sm";
  return (
    <div className="rounded border border-cyan-200 bg-cyan-50 p-2 space-y-2 text-xs text-neutral-900">
      <p className="font-bold">💧 Purafonte: fine lavori e cambio filtri</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 font-bold">Data di fine lavori
          <input type="date" name="dataFineLavori" value={fine} max={oggi} required className={inp}
            onChange={(e) => { setFine(e.target.value); if (!aMano) setScad(piuUnAnno(e.target.value)); }} />
        </label>
        <label className="flex flex-col gap-1 font-bold">Prossimo cambio filtri entro il
          <input type="date" name="scadenzaFiltri" value={scad} required className={inp}
            onChange={(e) => { setScad(e.target.value); setAMano(true); }} />
        </label>
      </div>
      <p className="text-neutral-700">Di serie un anno dopo la fine lavori. Per un lavoro finito in passato metti qui la data vera: la scadenza si calcola da sola, ma puoi anche spostarla a mano.</p>
    </div>
  );
}
