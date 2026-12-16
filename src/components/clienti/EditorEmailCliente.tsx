"use client";

import { useMemo, useState } from "react";
import { emailOfferta } from "@/lib/mail/firma";
import { inviaEmailCliente } from "@/app/cliente-email-actions";

const LIMITE_FILE_BYTE = 4 * 1024 * 1024;
type Doc = { id: string; nome: string; cartella: string; dove: string; kb: number };

/** Email al cliente scritta in P&C ONE: destinatari, oggetto, testo, firma di chi manda, allegati, anteprima. */
export default function EditorEmailCliente(p: {
  clienteId: string; a: string; cc: string; oggetto: string; testo: string; firma: string; firmaSalvata: boolean;
  colore: string; logo: string | null; documenti: Doc[]; avviso?: string | null; mittente: string;
}) {
  const [a, setA] = useState(p.a);
  const [cc, setCc] = useState(p.cc);
  const [oggetto, setOggetto] = useState(p.oggetto);
  const [testo, setTesto] = useState(p.testo);
  const [firma, setFirma] = useState(p.firma);
  const [file, setFile] = useState<{ nome: string; byte: number }[]>([]);
  const [invio, setInvio] = useState(false);
  // Vercel rifiuta le richieste sopra 4,5 MB con un errore muto: i file presi dal computer restano sotto i 4 MB in tutto
  const pesoFile = file.reduce((t, f) => t + f.byte, 0);
  const troppoPesanti = pesoFile > LIMITE_FILE_BYTE;
  const anteprima = useMemo(() => emailOfferta({ testo, firma, link: null, colore: p.colore, logo: p.logo }).html, [testo, firma, p.colore, p.logo]);
  const campo = "w-full rounded-md border border-neutral-300 px-3 py-2 text-sm";

  return (
    <form action={inviaEmailCliente} onSubmit={() => setInvio(true)} className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
      <input type="hidden" name="clienteId" value={p.clienteId} />
      <div className="flex flex-col gap-3">
        <label className="text-xs font-semibold text-neutral-700">A
          <input name="a" value={a} onChange={(e) => setA(e.target.value)} className={campo} placeholder="cliente@email.it" required />
        </label>
        {p.avviso && <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">⚠️ {p.avviso}</p>}
        <label className="text-xs font-semibold text-neutral-700">Copia a (facoltativo, separati da virgola)
          <input name="cc" value={cc} onChange={(e) => setCc(e.target.value)} className={campo} placeholder="collega@gruppopec.com" />
        </label>
        <label className="text-xs font-semibold text-neutral-700">Oggetto
          <input name="oggetto" value={oggetto} onChange={(e) => setOggetto(e.target.value)} className={campo} required autoFocus />
        </label>
        <label className="text-xs font-semibold text-neutral-700">Testo
          <textarea name="testo" value={testo} onChange={(e) => setTesto(e.target.value)} rows={10} className={campo} required />
        </label>
        <details className="rounded-md border border-neutral-200 bg-white px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold">✍️ Firma {p.firmaSalvata ? "" : <span className="text-xs font-normal text-neutral-500">(pronta dai tuoi dati: cambiala nel Profilo)</span>}</summary>
          <textarea name="firma" value={firma} onChange={(e) => setFirma(e.target.value)} rows={6} className={`${campo} mt-2 font-mono text-xs`} aria-label="Firma" />
          <label className="mt-1 flex items-center gap-2 text-xs text-neutral-600">
            <input type="checkbox" name="ricordaFirma" value="1" /> Ricorda questa firma per le prossime email
          </label>
        </details>
        <fieldset className="rounded-md border border-neutral-200 bg-white px-3 py-2">
          <legend className="px-1 text-sm font-semibold">📎 Allegati</legend>
          {p.documenti.length > 0 ? (
            <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
              {p.documenti.map((d) => (
                <label key={d.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="documento" value={d.id} />
                  <span className="truncate">{d.nome}</span>
                  <span className="shrink-0 text-xs text-neutral-500">{d.dove} › {d.cartella} · {d.kb} KB</span>
                </label>
              ))}
            </div>
          ) : <p className="text-xs text-neutral-500">Nessun documento nella scheda del cliente o nelle sue offerte.</p>}
          <label className="mt-2 block text-xs font-semibold text-neutral-700">Aggiungi dal computer
            <input type="file" name="file" multiple onChange={(e) => setFile([...(e.target.files ?? [])].map((f) => ({ nome: f.name, byte: f.size })))} className="mt-1 block w-full text-xs" />
          </label>
          {file.length > 0 && !troppoPesanti && <p className="mt-1 text-xs text-neutral-600">{file.length} file ({(pesoFile / 1024 / 1024).toFixed(1)} MB): restano anche nei documenti del cliente (cartella Corrispondenza).</p>}
          {troppoPesanti && <p className="mt-1 rounded-md border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-800">I file scelti pesano {(pesoFile / 1024 / 1024).toFixed(1)} MB: troppo per l'invio (massimo 4 MB in tutto). Togline qualcuno, oppure caricali prima nei documenti del cliente e spuntali qui sopra.</p>}
          <p className="mt-1 text-[11px] text-neutral-500">Dal computer: massimo 4 MB in tutto. I documenti già nella scheda si allegano senza questo limite (fino a 5 MB in tutto).</p>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={invio || troppoPesanti} className="btn-3d btn-3d-green px-5 py-2 text-sm disabled:opacity-60">{invio ? "Invio in corso…" : "✉️ Invia email"}</button>
          <span className="text-xs text-neutral-600">Parte da: <b>{p.mittente}</b></span>
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-neutral-600">Anteprima di come la riceve il cliente</p>
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
          <p className="truncate px-1 pb-1 text-sm"><b>{oggetto || "(senza oggetto)"}</b></p>
          <iframe title="Anteprima email" srcDoc={anteprima} sandbox="" className="h-[520px] w-full rounded-md border border-neutral-200 bg-white" />
        </div>
      </div>
    </form>
  );
}
