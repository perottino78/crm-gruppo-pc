"use client";

// Barra in fondo alla prima nota, come in BConsole: si spuntano i movimenti (caselle con form="pn-blocco"), compaiono quanti sono e il
// totale; «✓ Registra costo» li registra tutti nella stessa categoria. Solo uscite, come in BConsole.
import { useEffect, useState } from "react";

const eur = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });
const inp = "border border-neutral-300 rounded px-2 py-1 text-xs bg-white";
const caselle = () => [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"][form="pn-blocco"][name="ids"]')];

export default function BarraSelezionePrimaNota({ azione, categorie, divisioni }: {
  azione: (fd: FormData) => void | Promise<void>; categorie: string[]; divisioni: string[];
}) {
  const [sel, setSel] = useState<{ n: number; totale: number; entrate: number }>({ n: 0, totale: 0, entrate: 0 });
  const [aperta, setAperta] = useState(false);

  useEffect(() => {
    const conta = () => {
      const s = caselle().filter((c) => c.checked);
      const importi = s.map((c) => Number(c.dataset.importo) || 0);
      setSel({ n: s.length, totale: importi.reduce((t, x) => t + x, 0), entrate: importi.filter((x) => x > 0).length });
      const tutte = document.querySelector<HTMLInputElement>("#pn-tutti");
      if (tutte) tutte.checked = s.length > 0 && s.length === caselle().length;
    };
    const suCambio = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.id === "pn-tutti") caselle().forEach((c) => { c.checked = t.checked; });
      if (t.id === "pn-tutti" || t.getAttribute("form") === "pn-blocco") conta();
    };
    document.addEventListener("change", suCambio);
    conta();
    return () => document.removeEventListener("change", suCambio);
  }, []);

  const deseleziona = () => {
    caselle().forEach((c) => { c.checked = false; });
    const tutte = document.querySelector<HTMLInputElement>("#pn-tutti");
    if (tutte) tutte.checked = false;
    setSel({ n: 0, totale: 0, entrate: 0 });
    setAperta(false);
  };

  return (
    <form id="pn-blocco" action={async (fd) => { await azione(fd); deseleziona(); }}
      className={`print:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-neutral-900 text-white rounded-xl shadow-2xl px-4 py-2.5 text-sm flex flex-wrap items-center gap-3 max-w-[95vw] transition ${sel.n ? "opacity-100" : "opacity-0 pointer-events-none translate-y-4"}`}>
      <span><b>{sel.n}</b> movimenti selezionati — Totale: <b>{eur(Math.abs(sel.totale))}</b></span>
      {sel.entrate > 0 ? (
        <span className="text-amber-300 text-xs">Hai spuntato {sel.entrate} {sel.entrate === 1 ? "entrata" : "entrate"}: come costo si registrano solo le uscite.</span>
      ) : aperta ? (
        <>
          <select name="categoria" required defaultValue="" className={`${inp} text-neutral-900`}>
            <option value="" disabled>Categoria del costo…</option>
            {categorie.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select name="divisione" defaultValue="" className={`${inp} text-neutral-900`}><option value="">Divisione…</option>{divisioni.map((d) => <option key={d}>{d}</option>)}</select>
          <input name="note" placeholder="Rif. (es. Commissioni novembre)" className={`${inp} text-neutral-900 w-52`} />
          <button className="btn-3d btn-3d-green text-xs px-3">Crea registrazione</button>
        </>
      ) : (
        <button type="button" onClick={() => setAperta(true)} className="btn-3d btn-3d-green text-xs px-3">✓ Registra costo</button>
      )}
      <button type="button" onClick={deseleziona} className="text-xs underline text-neutral-300">✕ Deseleziona</button>
    </form>
  );
}
