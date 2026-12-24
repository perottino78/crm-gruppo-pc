"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { canvasInWebpBlob } from "@/lib/immagini/webp-client";

const PEZZO = 3 * 1024 * 1024;
const MAX = 40 * 1024 * 1024;

/** Carica un nuovo catalogo PDF: il file parte a pezzi da 3 MB (Vercel non accetta richieste più grandi di 4,5 MB) con la percentuale. */
export default function CaricaCatalogo({ gruppi }: { gruppi: { famiglia: "INDOOR" | "OUTDOOR"; gruppo: string }[] }) {
  const router = useRouter();
  const [famiglia, setFamiglia] = useState<"INDOOR" | "OUTDOOR">("INDOOR");
  const [occupato, setOccupato] = useState(false);
  const [stato, setStato] = useState<{ testo: string; errore?: boolean; perc?: number } | null>(null);
  const proposte = [...new Set(gruppi.filter((g) => g.famiglia === famiglia).map((g) => g.gruppo))];

  async function invia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const pdf = fd.get("pdf");
    if (!(pdf instanceof File) || !pdf.size) return setStato({ testo: "Scegli il file PDF del catalogo.", errore: true });
    if (pdf.size > MAX) return setStato({ testo: "Il PDF supera i 40 MB: comprimilo prima di caricarlo.", errore: true });
    setOccupato(true); setStato({ testo: "Preparo il caricamento…", perc: 0 });
    let id = "";
    const chiama = async (campi: Record<string, string | Blob>, nomeFile?: string) => {
      const b = new FormData();
      for (const [k, v] of Object.entries(campi)) { if (v instanceof Blob) b.append(k, v, nomeFile ?? "file"); else b.append(k, v); }
      const r = await fetch("/api/cataloghi/carica", { method: "POST", body: b });
      const j = (await r.json().catch(() => null)) as { ok: boolean; errore?: string; id?: string; pagine?: number } | null;
      if (!r.ok || !j?.ok) throw new Error(j?.errore || "Il server non ha risposto: riprova.");
      return j;
    };
    try {
      id = (await chiama({ azione: "inizia", titolo: String(fd.get("titolo") ?? ""), descrizione: String(fd.get("descrizione") ?? ""), famiglia, gruppo: String(fd.get("gruppo") ?? "") })).id!;
      const pezzi = Math.ceil(pdf.size / PEZZO);
      for (let i = 0; i < pezzi; i++) {
        setStato({ testo: `Carico il PDF… ${Math.round((i / pezzi) * 100)}%`, perc: Math.round((i / pezzi) * 100) });
        let provato = 0;
        for (;;) {
          try { await chiama({ azione: "parte", id, indice: String(i), file: pdf.slice(i * PEZZO, (i + 1) * PEZZO) }); break; }
          catch (er) { if (++provato >= 3) throw er; await new Promise((r) => setTimeout(r, 1500)); }
        }
      }
      setStato({ testo: "Controllo il PDF…", perc: 100 });
      // copertina facoltativa: ridotta nel browser (le foto del telefono sono troppo grosse per il server)
      let copertina: Blob | null = null;
      const img = fd.get("copertina");
      if (img instanceof File && img.size) {
        try {
          const bmp = await createImageBitmap(img);
          const k = Math.min(1, 700 / bmp.width);
          const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
          c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
          copertina = (await canvasInWebpBlob(c, 0.8))?.blob ?? null;
        } catch { copertina = null; }
      }
      const fine = await chiama({ azione: "fine", id, ...(copertina ? { copertina } : {}) }, "copertina");
      form.reset();
      setStato({ testo: `✅ Catalogo caricato (${fine.pagine} pagine). Ora lo trovi nei Cataloghi.` });
      router.refresh();
    } catch (er) {
      if (id) await fetch("/api/cataloghi/carica", { method: "POST", body: (() => { const b = new FormData(); b.append("azione", "annulla"); b.append("id", id); return b; })() }).catch(() => undefined);
      setStato({ testo: er instanceof Error ? er.message : "Caricamento non riuscito.", errore: true });
    } finally { setOccupato(false); }
  }

  return (
    <form onSubmit={invia} className="space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <h2 className="text-lg font-bold text-neutral-900">⬆️ Carica un nuovo catalogo</h2>
      <p className="text-xs text-neutral-600">PDF fino a 40 MB. Prima di caricarlo controlla che non ci siano prezzi né il nome del fornitore: i cataloghi si mandano ai clienti.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">Titolo<input name="titolo" required maxLength={120} placeholder="es. Catalogo piscine P&C" className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm" /></label>
        <label className="block text-sm">Gruppo (categoria di prodotto)
          <input name="gruppo" required maxLength={40} list="gruppi-catalogo" placeholder="scegli uno esistente o scrivine uno nuovo" className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm" />
          <datalist id="gruppi-catalogo">{proposte.map((g) => <option key={g} value={g} />)}</datalist>
        </label>
        <label className="block text-sm">Dove va
          <select value={famiglia} onChange={(e) => setFamiglia(e.target.value as "INDOOR" | "OUTDOOR")} className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm">
            <option value="INDOOR">🏠 Indoor</option><option value="OUTDOOR">🌳 Outdoor</option>
          </select>
        </label>
        <label className="block text-sm">File PDF<input name="pdf" type="file" accept="application/pdf" required className="mt-1 w-full text-sm" /></label>
        <label className="block text-sm sm:col-span-2">Descrizione breve (compare sotto il titolo)<textarea name="descrizione" rows={2} maxLength={600} className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm" /></label>
        <label className="block text-sm sm:col-span-2">Immagine di copertina (facoltativa: la prima pagina del catalogo, come foto o schermata)<input name="copertina" type="file" accept="image/*" className="mt-1 w-full text-sm" /></label>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={occupato} className="btn-3d btn-3d-blue text-sm disabled:opacity-60">{occupato ? "Caricamento…" : "⬆️ Carica il catalogo"}</button>
        {stato && <span className={`text-sm ${stato.errore ? "font-semibold text-red-700" : "text-neutral-800"}`}>{stato.testo}</span>}
      </div>
      {occupato && stato?.perc !== undefined && <div className="h-2 w-full overflow-hidden rounded bg-blue-100"><div className="h-full bg-blue-600 transition-all" style={{ width: `${stato.perc}%` }} /></div>}
    </form>
  );
}
