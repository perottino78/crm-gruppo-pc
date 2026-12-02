"use client";

// Riga della prima nota come in BConsole: una riga sola, compatta; il menù ≡ in fondo (o un clic sulla descrizione) apre sotto
// la scheda del movimento con abbinamenti, modifica, duplica, storno, divisione.
import { useState, type ReactNode } from "react";

export default function RigaPrimaNota({ celle, dettaglio, colonne, evidenzia, apertaSubito }: {
  celle: ReactNode; dettaglio: ReactNode; colonne: number; evidenzia?: boolean; apertaSubito?: boolean;
}) {
  const [aperta, setAperta] = useState(!!apertaSubito);
  return (
    <>
      <tr
        onClick={(e) => { if ((e.target as HTMLElement).closest("a,button,input,select,label,form")) return; setAperta((v) => !v); }}
        className={`border-t border-neutral-100 cursor-pointer ${aperta ? "bg-sky-50" : evidenzia ? "bg-amber-50/60 hover:bg-amber-100/60" : "hover:bg-neutral-50"}`}>
        {celle}
        <td className="px-2 py-1 text-right print:hidden">
          <button type="button" onClick={() => setAperta((v) => !v)} title={aperta ? "Chiudi" : "Apri il movimento"}
            className={`w-7 h-7 rounded hover:bg-neutral-200 text-lg leading-none ${aperta ? "bg-neutral-200" : ""}`}>{aperta ? "×" : "≡"}</button>
        </td>
      </tr>
      {aperta && (
        <tr className="bg-sky-50/70 print:hidden">
          <td colSpan={colonne} className="px-4 pb-3 pt-1 border-b border-sky-200">{dettaglio}</td>
        </tr>
      )}
    </>
  );
}
