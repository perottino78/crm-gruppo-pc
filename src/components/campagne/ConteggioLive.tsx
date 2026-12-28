"use client";

import { useEffect, useRef, useState } from "react";
import { testoConsenso } from "@/lib/campagne/regole";

type Conti = { totale: number; raggiungibili: number; disiscritti: number; rimbalzati: number; senzaEmail: number; perConsenso?: { con: number; senza: number } };

// I campi del modulo che decidono chi riceve la campagna
const CAMPI = ["marchi", "stati", "categorie", "provenienza", "commercialeId", "provincia", "province", "comuni", "situazione", "consenso", "offerteDal", "offerteAl", "escludiCampagne"];

/**
 * «👥 N riceveranno l'email»: si aggiorna da solo mentre si spuntano i filtri, senza premere Salva (prima il numero restava
 * quello salvato e sembrava bloccato). Controlla il modulo ogni secondo e, se è cambiato, chiede il nuovo conteggio.
 */
export default function ConteggioLive({ id, iniziale, situazioni }: { id: string; iniziale: Conti; situazioni: { codice: string; nome: string }[] }) {
  const rif = useRef<HTMLParagraphElement>(null);
  const [c, setC] = useState<Conti>(iniziale);
  const [cambiato, setCambiato] = useState(false);
  const [carico, setCarico] = useState(false);
  const [situazione, setSituazione] = useState<string | null>(null);

  useEffect(() => {
    const form = rif.current?.closest("form");
    if (!form) return;
    const leggi = () => {
      const fd = new FormData(form);
      const p = new URLSearchParams();
      for (const k of CAMPI) for (const v of fd.getAll(k)) if (typeof v === "string") p.append(k, v);
      return p;
    };
    let ultima = leggi().toString();
    let tentativo = 0;
    const t = setInterval(async () => {
      const p = leggi();
      const firma = p.toString();
      if (firma === ultima) return;
      ultima = firma;
      setCambiato(true);
      setSituazione(p.get("situazione") || null);
      setCarico(true);
      const mio = ++tentativo;
      try {
        const r = await fetch(`/api/campagne/conta?id=${encodeURIComponent(id)}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: firma });
        if (r.ok && mio === tentativo) {
          const nuovo: Conti = await r.json();
          setC(nuovo);
          const el = document.getElementById("consenso-conti");
          if (el && nuovo.perConsenso) el.textContent = testoConsenso(nuovo.perConsenso);
        }
      } catch { /* si riprova alla prossima modifica */ }
      if (mio === tentativo) setCarico(false);
    }, 1000);
    return () => clearInterval(t);
  }, [id]);

  const nomeSituazione = situazione ? situazioni.find((x) => x.codice === situazione)?.nome : null;
  return (
    <p ref={rif} className="text-sm rounded bg-teal-50 border border-teal-200 px-3 py-2">
      👥 <b className={carico ? "opacity-50" : ""}>{c.raggiungibili.toLocaleString("it-IT")}</b> riceveranno l&apos;email · {c.totale.toLocaleString("it-IT")} rientrano nei filtri ({c.senzaEmail.toLocaleString("it-IT")} senza email, {c.disiscritti.toLocaleString("it-IT")} disiscritti{c.rimbalzati ? `, ${c.rimbalzati.toLocaleString("it-IT")} con email rimbalzata` : ""}).
      <span className="text-xs text-neutral-600">{cambiato ? (carico ? " Sto ricalcolando…" : " Aggiornato mentre scegli: ricordati di premere Salva.") : " Si aggiorna da solo mentre scegli i filtri."}</span>
      {nomeSituazione && <span className="block text-xs text-orange-800 mt-1">ℹ️ C&apos;è il filtro «Situazione: {nomeSituazione}» (più in basso): limita i contatti. Per tutti metti «tutti».</span>}
    </p>
  );
}
