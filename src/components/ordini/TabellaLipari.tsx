"use client";

import { useState } from "react";
import {
  avvisiPergola, disegnoPianta, disegnoProspetto, INSTALLAZIONI, installazioneDi, N_PERGOLE, nomeCampoLipari, numero,
  OPTIONAL_LIPARI, pendenzaConsigliata, svgDa, TELO_ASSEMBLATO_MAX,
} from "@/lib/ordini/lipari";

const inp = "w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm";
const lab = "block text-[11px] font-bold text-neutral-700";
const spiega = "block text-[11px] font-normal text-neutral-500";

/**
 * Modulo pergola NEW LIPARI (Ugo 2/12/2026): una scheda per pergola, compilata a passi con i disegni.
 * I campi hanno i nomi del modello (`campo_tab_<gruppo>_<n>_<campo>`): la scheda e il PDF si riempiono da soli.
 */
export default function TabellaLipari({ righe }: { righe: number[] }) {
  const max = Math.min(N_PERGOLE, Math.max(1, righe.length));
  const [v, setV] = useState<Record<string, string>>({});
  const [visibili, setVisibili] = useState(1);
  const [attiva, setAttiva] = useState(1);
  const [profili, setProfili] = useState(false);
  const metti = (agg: Record<string, string>) => setV((x) => ({ ...x, ...agg }));
  const nome = (g: string, n: number, c: string) => nomeCampoLipari(g, n, c);
  const testo = (g: string, n: number, c: string, etichetta: string, opz: { spiega?: string; placeholder?: string; numerico?: boolean; className?: string } = {}) => {
    const k = nome(g, n, c);
    return (
      <label key={k} className={opz.className}>
        <span className={lab}>{etichetta}{opz.spiega && <span className={spiega}>{opz.spiega}</span>}</span>
        <span className="relative block">
          <input name={`campo_${k}`} value={v[k] ?? ""} onChange={(e) => metti({ [k]: e.target.value })} className={`${inp} ${opz.numerico ? "pr-9" : ""}`}
            placeholder={opz.placeholder} inputMode={opz.numerico ? "decimal" : undefined} />
          {opz.numerico && <span className="pointer-events-none absolute right-2 top-1.5 text-xs text-neutral-400">cm</span>}
        </span>
      </label>
    );
  };
  const spunta = (g: string, n: number, c: string, etichetta: string, sotto?: string) => {
    const k = nome(g, n, c);
    return (
      <label key={k} className={`flex cursor-pointer items-start gap-2 rounded-lg border-2 px-3 py-2 text-sm ${v[k] ? "border-orange-500 bg-orange-50" : "border-neutral-200 bg-white"}`}>
        <input type="checkbox" name={`campo_${k}`} value="SI" checked={!!v[k]} onChange={(e) => metti({ [k]: e.target.checked ? "SI" : "" })} className="mt-0.5 h-4 w-4" />
        <span><b>{etichetta}</b>{sotto && <span className={spiega}>{sotto}</span>}</span>
      </label>
    );
  };
  const scelta = (g: string, n: number, c: string, opzioni: { valore: string; testo: string; sotto?: string }[]) => {
    const k = nome(g, n, c);
    return (
      <div className="flex flex-wrap gap-2">
        {opzioni.map((o) => (
          <label key={o.valore} className={`cursor-pointer rounded-lg border-2 px-3 py-2 text-sm ${v[k] === o.valore ? "border-orange-500 bg-orange-50 font-bold" : "border-neutral-200 bg-white"}`}>
            <input type="radio" name={`campo_${k}`} value={o.valore} checked={v[k] === o.valore} onChange={() => metti({ [k]: o.valore })} className="sr-only" />
            {o.testo}{o.sotto && <span className={spiega}>{o.sotto}</span>}
          </label>
        ))}
        {v[k] && <button type="button" onClick={() => metti({ [k]: "" })} className="text-xs text-neutral-500 underline">togli la scelta</button>}
      </div>
    );
  };
  const passo = (num: number, titolo: string, figli: React.ReactNode, nota?: string) => (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <h5 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-neutral-900">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-600 text-xs text-white">{num}</span>{titolo}
      </h5>
      {nota && <p className="-mt-1 mb-2 text-xs text-neutral-600">{nota}</p>}
      {figli}
    </div>
  );

  const pergola = (n: number) => {
    const tipo = installazioneDi(v, n);
    const S = numero(v[nome("dimensioni", n, "S")]), H1 = numero(v[nome("dimensioni", n, "H1")]), L = numero(v[nome("dimensioni", n, "L")]);
    const p = pendenzaConsigliata(S);
    const avvisi = avvisiPergola(v, n);
    const davanti = ["A", "B", "C", "D"], dietro = ["A1", "B1", "C1", "D1"];
    const tuttiUguali = () => {
      const agg: Record<string, string> = {};
      const h1 = v[nome("dimensioni", n, "H1")] ?? "", h = v[nome("dimensioni", n, "H")] ?? "";
      for (const c of davanti) agg[nome("piantoni", n, c)] = h1;
      if (tipo === "Isola") for (const c of dietro) agg[nome("piantoni", n, c)] = h;
      metti(agg);
    };
    const copiaDa1 = () => {
      const agg: Record<string, string> = {};
      for (const [g, cs] of [["colore", ["struttura", "tessuto", "ovaline"]], ["motore", ["lato"]], ["telo", ["assemblato"]], ["optional", ["SV", "SP", "TT"]], ["illuminazione", ["faretti", "strip", "ovaline", "ovalineled"]]] as [string, string[]][]) {
        for (const c of cs) agg[nome(g, n, c)] = v[nome(g, 1, c)] ?? "";
      }
      metti(agg);
    };
    return (
      <div className="space-y-3">
        {n > 1 && <button type="button" onClick={copiaDa1} className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-bold text-blue-800">⧉ Copia colori, motore, optional e luci dalla pergola 1</button>}
        {passo(1, "Dove si monta?", (
          <div className="space-y-2">
            <div className="grid gap-2 sm:grid-cols-3">
              {INSTALLAZIONI.map((i) => {
                const k = nome("installazione", n, "tipo");
                const sel = v[k] === i.valore;
                return (
                  <label key={i.valore} className={`cursor-pointer rounded-xl border-2 p-2 text-center ${sel ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200" : "border-neutral-200 bg-white hover:border-neutral-400"}`}>
                    <input type="radio" name={`campo_${k}`} value={i.valore} checked={sel} onChange={() => metti({ [k]: i.valore })} className="sr-only" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.img} alt={i.titolo} className="mx-auto h-28 object-contain" />
                    <span className="mt-1 block text-sm font-extrabold">{sel ? "✓ " : ""}{i.titolo}</span>
                    <span className={spiega}>{i.spiega}</span>
                  </label>
                );
              })}
            </div>
            <div className="max-w-[10rem]">{testo("qta", n, "qta", "Quante pergole uguali?", { placeholder: "1" })}</div>
          </div>
        ))}
        {passo(2, "Misure (in centimetri)", (
          <div className="grid gap-3 lg:grid-cols-[1fr_1.15fr]">
            <div className="space-y-2">
              {testo("dimensioni", n, "L", "L = larghezza", { spiega: "lato parallelo al muro, da fuori a fuori", numerico: true, placeholder: "es. 600" })}
              {testo("dimensioni", n, "S", "S = sporgenza", { spiega: "dal muro (o dai piantoni dietro) ai piantoni davanti", numerico: true, placeholder: "es. 400" })}
              {testo("dimensioni", n, "H", "H = altezza dietro", { spiega: tipo === "Isola" ? "dei piantoni dietro, da terra, escluso il tettuccio" : "dove si attacca al muro, da terra, escluso il tettuccio", numerico: true })}
              {tipo !== "Patio" && testo("dimensioni", n, "H1", "H1 = altezza dei piantoni davanti", { spiega: "da terra al sotto della gronda", numerico: true })}
              {tipo === "Patio" && testo("dimensioni", n, "H1", "H1 = altezza davanti", { spiega: "da terra al sotto della gronda", numerico: true })}
              {p && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-xs text-blue-900">
                  <p className="font-bold">📐 Pendenza consigliata dal fornitore per S = {S} cm</p>
                  <p>Dislivello A tra dietro e davanti: <b>{p.a10.toLocaleString("it-IT")} cm</b> (10%) oppure <b>{p.a15.toLocaleString("it-IT")} cm</b> (15%).</p>
                  {H1 != null ? (
                    <p className="mt-1 flex flex-wrap items-center gap-2">Quindi H ≈ H1 + A:
                      {[p.a10, p.a15].map((a, i) => (
                        <button key={a} type="button" onClick={() => metti({ [nome("dimensioni", n, "H")]: String(Math.round((H1 + a) * 10) / 10).replace(".", ",") })} className="rounded bg-blue-700 px-2 py-0.5 font-bold text-white">
                          H = {(Math.round((H1 + a) * 10) / 10).toLocaleString("it-IT")} ({i ? "15%" : "10%"})
                        </button>
                      ))}
                    </p>
                  ) : <p className="mt-1">Scrivi H1 e ti propongo H.</p>}
                </div>
              )}
              <details className="rounded-lg bg-neutral-50 p-2" open={["L1", "L2", "L3"].some((c) => v[nome("dimensioni", n, c)])}>
                <summary className="cursor-pointer text-xs font-bold text-neutral-700">Campate di larghezza diversa? Scrivi L1, L2, L3</summary>
                <p className="my-1 text-[11px] text-neutral-500">Solo se i moduli tra un piantone e l&apos;altro non sono uguali (vedi la pianta: L1 tra A e B, L2 tra B e C, L3 tra C e D).</p>
                <div className="grid grid-cols-3 gap-2">{["L1", "L2", "L3"].map((c) => testo("dimensioni", n, c, c, { numerico: true }))}</div>
              </details>
              {L != null && L > TELO_ASSEMBLATO_MAX && <p className="text-[11px] font-bold text-orange-700">Larghezza oltre {TELO_ASSEMBLATO_MAX} cm: guarda il telo assemblato al passo 5.</p>}
            </div>
            <div className="space-y-2">
              <figure className="rounded-lg border border-neutral-200 p-1" dangerouslySetInnerHTML={{ __html: svgDa(disegnoPianta(v, n), "Pianta") + '<figcaption class="text-center text-[11px] text-neutral-500">Pianta vista dall\'alto</figcaption>' }} />
              <figure className="rounded-lg border border-neutral-200 p-1" dangerouslySetInnerHTML={{ __html: svgDa(disegnoProspetto(v, n), "Prospetto") + '<figcaption class="text-center text-[11px] text-neutral-500">Vista di fianco: H dietro, H1 davanti, A = dislivello</figcaption>' }} />
            </div>
          </div>
        ))}
        {tipo !== "Patio" && passo(3, "Altezza dei singoli piantoni", (
          <div className="space-y-2">
            <button type="button" onClick={tuttiUguali} className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-bold text-blue-800">= Pavimento in piano: tutti {tipo === "Isola" ? "davanti = H1, dietro = H" : "uguali a H1"}</button>
            <div>
              <p className="text-[11px] font-extrabold uppercase text-neutral-600">Davanti (A, B, C, D da sinistra, guardando dal giardino)</p>
              <div className="grid grid-cols-4 gap-2">{davanti.map((c) => testo("piantoni", n, c, `Piantone ${c}`, { numerico: true }))}</div>
            </div>
            {tipo === "Isola" && (
              <div>
                <p className="text-[11px] font-extrabold uppercase text-neutral-600">Dietro (A1, B1, C1, D1)</p>
                <div className="grid grid-cols-4 gap-2">{dietro.map((c) => testo("piantoni", n, c, `Piantone ${c}`, { numerico: true }))}</div>
              </div>
            )}
          </div>
        ), "Servono quando il pavimento non è in piano. Lascia vuoti quelli che non ci sono (es. con una sola campata ci sono solo A e B).")}
        {passo(tipo === "Patio" ? 3 : 4, "Colori", (
          <div className="grid gap-2 sm:grid-cols-3">
            {testo("colore", n, "struttura", "Struttura", { placeholder: "es. RAL 9010 bianco" })}
            {testo("colore", n, "tessuto", "Tessuto (telo)", { placeholder: "codice e colore" })}
            {testo("colore", n, "ovaline", "Ovaline", { spiega: "i profili che tengono teso il telo", placeholder: "es. bianco" })}
          </div>
        ))}
        {passo(tipo === "Patio" ? 4 : 5, "Motore, telo e optional", (
          <div className="space-y-3">
            <div>
              <p className={lab}>Motore (vista frontale: dal giardino, guardando il muro)</p>
              {scelta("motore", n, "lato", [{ valore: "DX", testo: "➡️ A destra (DX)" }, { valore: "SX", testo: "⬅️ A sinistra (SX)" }])}
            </div>
            <div>
              <p className={lab}>Telo assemblato (già montato con le ovaline)</p>
              {scelta("telo", n, "assemblato", [{ valore: "SI", testo: "Sì" }, { valore: "NO", testo: "No" }])}
              <p className="mt-1 text-[11px] text-neutral-500">Assemblato solo fino a {TELO_ASSEMBLATO_MAX} cm di larghezza; oltre, fino a 700 cm, +5%.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">{OPTIONAL_LIPARI.map((o) => spunta("optional", n, o.campo, `${o.nome} (${o.campo})`, o.spiega))}</div>
          </div>
        ))}
        {passo(tipo === "Patio" ? 5 : 6, "Traversi aggiuntivi e illuminazione", (
          <div className="grid gap-3 lg:grid-cols-2">
            <div>
              <p className={lab}>Traversi aggiuntivi <span className={spiega}>spunta dove serve un traverso in più (posizioni sulla pianta qui sopra)</span></p>
              <div className="mt-1 flex flex-wrap gap-2">
                {["S1", "S2", "S3", "S4"].map((c) => spunta("traversi", n, c, c))}
                {tipo === "Isola" && ["T1", "T2", "T3"].map((c) => spunta("traversi", n, c, c))}
              </div>
            </div>
            <div>
              <p className={lab}>Illuminazione SIRIO</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {testo("illuminazione", n, "faretti", "N° faretti", { placeholder: "0" })}
                {testo("illuminazione", n, "ovaline", "N° ovaline", { placeholder: "0" })}
                {spunta("illuminazione", n, "strip", "Stripe LED")}
                {spunta("illuminazione", n, "ovalineled", "Ovaline LED")}
              </div>
            </div>
          </div>
        ))}
        {avvisi.length > 0 && (
          <div className="space-y-1">
            {avvisi.map((a) => <p key={a.testo} className={`rounded-lg px-3 py-2 text-xs font-bold ${a.livello === "attenzione" ? "border border-orange-300 bg-orange-50 text-orange-900" : "border border-blue-200 bg-blue-50 text-blue-900"}`}>{a.livello === "attenzione" ? "⚠️ " : "ℹ️ "}{a.testo}</p>)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-extrabold text-neutral-900">⛱️ Pergole NEW LIPARI da ordinare <span className="font-normal text-neutral-600">— tutte le misure in centimetri; solo le pergole compilate finiscono nel modulo</span></p>
        <button type="button" onClick={() => setProfili(!profili)} className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-bold text-blue-800">{profili ? "Chiudi i disegni" : "📖 Disegni del fornitore e profili"}</button>
      </div>
      {profili && (
        <div className="grid gap-2 rounded-lg border border-neutral-200 bg-white p-3 md:grid-cols-2">
          {/* eslint-disable @next/next/no-img-element */}
          <figure><img src="/immagini/lipari/pianta-parete.png" alt="Pianta a parete" className="w-full" /><figcaption className="text-center text-[11px] text-neutral-500">Pianta a parete</figcaption></figure>
          <figure><img src="/immagini/lipari/pianta-isola.png" alt="Pianta a isola" className="w-full" /><figcaption className="text-center text-[11px] text-neutral-500">Pianta a isola</figcaption></figure>
          <figure><img src="/immagini/lipari/prospetto-parete.png" alt="Prospetto a parete" className="w-full" /><figcaption className="text-center text-[11px] text-neutral-500">Prospetto a parete</figcaption></figure>
          <figure><img src="/immagini/lipari/prospetto-isola.png" alt="Prospetto a isola" className="w-full" /><figcaption className="text-center text-[11px] text-neutral-500">Prospetto a isola</figcaption></figure>
          <figure className="md:col-span-2"><img src="/immagini/lipari/profili.png" alt="Profili NEW LIPARI" className="w-full" /><figcaption className="text-center text-[11px] text-neutral-500">Profili (misure in mm)</figcaption></figure>
          {/* eslint-enable @next/next/no-img-element */}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1 border-b-2 border-neutral-200">
        {Array.from({ length: visibili }, (_, i) => i + 1).map((n) => {
          const tipo = installazioneDi(v, n);
          return (
            <button key={n} type="button" onClick={() => setAttiva(n)} className={`-mb-0.5 rounded-t-lg border-2 px-4 py-2 text-sm font-bold ${attiva === n ? "border-neutral-200 border-b-white bg-white text-orange-700" : "border-transparent text-neutral-600 hover:text-neutral-900"}`}>
              Pergola {n}{tipo ? ` · ${tipo}` : ""}
            </button>
          );
        })}
        {visibili < max && (
          <button type="button" onClick={() => { setVisibili(visibili + 1); setAttiva(visibili + 1); }} className="ml-2 rounded-lg px-3 py-1.5 text-sm font-bold text-blue-800 hover:bg-blue-50">➕ Aggiungi un&apos;altra pergola</button>
        )}
      </div>
      {Array.from({ length: visibili }, (_, i) => i + 1).map((n) => (
        <section key={n} className={attiva === n ? "" : "hidden"} aria-hidden={attiva !== n}>{pergola(n)}</section>
      ))}
    </div>
  );
}
