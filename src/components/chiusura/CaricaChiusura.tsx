"use client";

import { useState } from "react";
import { CATEGORIE, type Categoria, type RigaBC } from "@/lib/chiusura/converti";

type File26 = { azienda: string; anno: number; estrattoIl: string; dati: Partial<Record<Categoria, RigaBC[]>> };
type Riga = { categoria: string; totale: number; fatte: number; conteggi: Record<string, number>; avvisi: string[] };

const ETICHETTE: Record<string, string> = {
  nuove: "nuove", nuovi: "nuovi", invariate: "già presenti", doppie: "già presenti (caricate a mano o da XML)", aggiornate: "da aggiornare", aggiornati: "già presenti",
  scartate: "scartate", scartati: "scartati", senzaCliente: "senza cliente collegato", conCliente: "collegati a un cliente",
  creati: "nuovi", completati: "da completare", invariati: "già presenti", doppioniUniti: "doppioni uniti",
  riconosciuti: "già in ONE (estratto conto o a mano)", giaImportati: "già importati", nonInEstratto: "saltati perché non nell'estratto conto", primaDelSaldo: "prima del saldo iniziale", meseChiuso: "in mesi chiusi", senzaConto: "senza conto", abbinati: "abbinati a fatture", fattureNonTrovate: "fatture non trovate",
  rateSaldate: "rate saldate", rateAperte: "rate aperte", fornitoriCreati: "fornitori creati",
};

export default function CaricaChiusura() {
  const [dati, setDati] = useState<File26 | null>(null);
  const [righe, setRighe] = useState<Riga[]>([]);
  const [provata, setProvata] = useState(false);
  const [lavoro, setLavoro] = useState("");
  const [errore, setErrore] = useState("");

  async function scegli(file?: File) {
    setDati(null); setRighe([]); setProvata(false); setErrore("");
    if (!file) return;
    try {
      const j = JSON.parse(await file.text()) as File26;
      if (!j?.dati || !j.anno) throw new Error();
      setDati(j);
    } catch {
      setErrore("Questo non è il file di chiusura esportato da BConsole.");
    }
  }

  async function esegui(prova: boolean) {
    if (!dati) return;
    if (!prova && !confirm("Caricare davvero i dati nel CRM? La prova a vuoto mostra cosa verrà creato.")) return;
    setErrore(""); setRighe([]);
    const progetti = new Map((dati.dati.progetti ?? []).map((p) => [String(p.num), p.dsc]));
    const tutte: Riga[] = [];
    try {
      for (const [categoria, nome] of CATEGORIE) {
        const elenco = dati.dati[categoria] ?? [];
        if (!elenco.length) continue;
        const riga: Riga = { categoria: nome, totale: elenco.length, fatte: 0, conteggi: {}, avvisi: [] };
        tutte.push(riga);
        // blocchi piccoli: le fatture fanno più scritture ciascuna
        const blocco = categoria === "fatture" || categoria === "acquisti" ? 50 : 150;
        for (let i = 0; i < elenco.length; i += blocco) {
          setLavoro(`${prova ? "Prova" : "Carico"}: ${nome} ${i}/${elenco.length}`);
          const parte = elenco.slice(i, i + blocco).map((x) => {
            const { allegati: _a, arr_scaape: _b, arr_scapag: _c, eventi: _d, tasks: _e, note: _f, logStato: _g, ...y } = x;
            const prj = (y.cor_a_prj as { numero?: string }[] | undefined)?.[0]?.numero;
            return categoria === "fatture" && prj ? { ...y, _progettoDescrizione: progetti.get(String(prj)) ?? null } : y;
          });
          const r = await fetch("/api/chiusura-bconsole", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ categoria, prova, righe: parte }) });
          const j = await r.json().catch(() => ({ error: `errore ${r.status}` }));
          if (!r.ok) throw new Error(`${nome}: ${j.error ?? r.status}`);
          for (const [k, v] of Object.entries(j)) if (typeof v === "number" && ETICHETTE[k]) riga.conteggi[k] = (riga.conteggi[k] ?? 0) + v;
          riga.avvisi.push(...((j.avvisi as string[] | undefined) ?? []));
          riga.fatte = i + parte.length;
          setRighe([...tutte]);
        }
        setRighe([...tutte]);
      }
      setProvata(prova);
      setLavoro(prova ? "Prova finita: non è stato scritto nulla." : "Caricamento finito.");
    } catch (e) {
      setLavoro("");
      setErrore(`${(e as Error).message}. Puoi rilanciare: ciò che è già entrato non si duplica.`);
    }
  }

  const occupato = /^(Prova|Carico):/.test(lavoro);
  return (
    <section className="bg-white border border-neutral-200 rounded-lg p-4 space-y-3 text-sm">
      <label className="block">File esportato da BConsole (.json)
        <input type="file" accept=".json,application/json" disabled={occupato} onChange={(e) => scegli(e.target.files?.[0])} className="block mt-1" />
      </label>
      {dati && (
        <>
          <p>Anno <b>{dati.anno}</b>, azienda <b>{dati.azienda}</b>, estratto il {new Date(dati.estrattoIl).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}.</p>
          <div className="flex gap-2">
            <button type="button" disabled={occupato} onClick={() => esegui(true)} className="btn-3d btn-3d-blue px-3 py-1.5">1. Prova a vuoto</button>
            <button type="button" disabled={occupato || !provata} onClick={() => esegui(false)} className="btn-3d btn-3d-green px-3 py-1.5 disabled:opacity-50">2. Carica nel CRM</button>
          </div>
        </>
      )}
      {lavoro && <p className="font-semibold">{lavoro}</p>}
      {errore && <p className="bg-red-50 border border-red-200 text-red-900 rounded px-3 py-2">⚠️ {errore}</p>}
      {righe.map((r) => (
        <div key={r.categoria} className="border-t border-neutral-100 pt-2">
          <b>{r.categoria}</b> — {r.fatte} di {r.totale}
          <span className="text-neutral-600"> · {Object.entries(r.conteggi).filter(([, v]) => v).map(([k, v]) => `${v} ${ETICHETTE[k]}`).join(", ")}</span>
          {r.avvisi.length > 0 && (
            <details><summary className="cursor-pointer text-amber-800">{r.avvisi.length} avvisi</summary>
              <ul className="list-disc pl-5">{r.avvisi.slice(0, 100).map((a, i) => <li key={i}>{a}</li>)}</ul>
            </details>
          )}
        </div>
      ))}
    </section>
  );
}
