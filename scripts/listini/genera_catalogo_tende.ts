// Genera il «Catalogo tende da sole P&C» unico (Ugo 17/12/2026: «ora catalogo tende, vediamo cosa sanno fare i tuoi agenti, stupiscimi»): solo tende da
// esterno, otto famiglie in ordine di prezzo d'ingresso (cappottine, a caduta, classiche, a bracci, orizzontali, tecniche Zip, veranda, a bracci con
// cassonetto) e dentro ogni famiglia le serie dalla più accessibile. Copertina a tutta pagina, manifesto e indice, come scegliere, per ogni famiglia
// un'apertura con la foto e il racconto, poi le schede delle serie (le principali a pagina intera), tessuti, comandi e automazioni, colori della
// struttura, confronto, glossario e pagina finale. Nessun prezzo e nessun nome del fornitore o di marchi di terzi.
// Uso: npx tsx scripts/listini/genera_catalogo_tende.ts [testi.json]   (di serie scripts/listini/catalogo-tende-testi.json: per cambiare un testo si
// modifica quel file e si rilancia; serve Playwright, pdftoppm e sharp). Foto e disegni in public/immagini/catalogo-tende/ (presi dal sito del
// fornitore con il permesso di Ugo, ritagliati senza scritte né marchi) e le copertine 3D nostre di public/immagini/categorie/.
// Esce in public/cataloghi/catalogo-tende/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-tende";
export const FILE_CATALOGO_TENDE = `/cataloghi/${SLUG}/Catalogo-tende-PC.pdf`;

// ---------- contenuti ----------
type Serie = {
  chiave: string; famiglia: string; nome: string; fascia: number; claim: string; descrizione: string; punti: string[];
  dati: [string, string][]; versioni?: { nome: string; nota: string }[]; colori?: string; optional?: string;
  confronto: { tipo: string; vento: string; sporgenzaMax: string; motore: string; ideale: string };
};
type Famiglia = { chiave: string; nome: string; titolo: string; racconto: string; intro: string; idealePer: string };
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  famiglie: Famiglia[];
  serie: Serie[];
  tessuti: { nome: string; testo: string }[];
  comandi: { nome: string; testo: string }[];
  colori: { nome: string; hex: string }[];
  glossario: { termine: string; spiegazione: string }[];
  chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-tende-testi.json", "utf8"));

/** Ordine fisso delle famiglie (prezzo d'ingresso) e delle serie dentro la famiglia (dalla più accessibile). Le serie che mancano nei testi si saltano. */
const ORDINE: [string, string[]][] = [
  ["cappottine", ["delta", "standard", "cupola", "gradini", "barletta", "prolungata", "vogue", "beta"]],
  ["caduta", ["t3000", "s5000", "s7000", "t4", "neworizzonte"]],
  ["classiche", ["retro6000", "classique"]],
  ["bracci", ["sambasmart", "bilbao", "madrid", "samba", "america", "panama"]],
  ["orizzontali", ["tendaroll", "millenium"]],
  ["zip", ["securzip", "boxinox", "evozip", "evozipduo"]],
  ["veranda", ["veranda"]],
  ["cassonetto", ["caraibismart", "europa", "caraibi", "cover400"]],
];
/** Serie con la pagina intera. */
const GRANDI = new Set(["madrid", "panama", "evozip", "evozipduo", "veranda", "caraibi", "cover400"]);
const FAM = (k: string) => C.famiglie.find((f) => f.chiave === k);
const SER = (k: string) => C.serie.find((s) => s.chiave === k);
const FAMIGLIE = ORDINE.filter(([k]) => FAM(k)).map(([k, ss]) => ({ f: FAM(k)!, serie: ss.map(SER).filter((s): s is Serie => !!s) }));

// ---------- colori: palette P&C con una tinta d'accento per famiglia ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = {
  cappottine: "#b0503a", caduta: "#a8742a", classiche: "#8a2f3b", bracci: "#2d6a80",
  orizzontali: "#5f7240", zip: "#3b444e", veranda: "#3f7671", cassonetto: "#22354a",
};

// ---------- immagini ----------
const CT = "immagini/catalogo-tende";
const CAT = "immagini/categorie";
const APERTURA: Record<string, { foto: string; pos?: string }> = {
  cappottine: { foto: `${CT}/cupola.jpg`, pos: "38% center" },
  caduta: { foto: `${CT}/t4.jpg`, pos: "center" },
  classiche: { foto: `${CT}/classique.jpg`, pos: "center" },
  bracci: { foto: `${CT}/bilbao.jpg`, pos: "center" },
  orizzontali: { foto: `${CT}/tenda-roll.jpg`, pos: "center" },
  zip: { foto: `${CT}/evozip-schermo.jpg`, pos: "center" },
  veranda: { foto: `${CT}/veranda.jpg`, pos: "60% center" },
  cassonetto: { foto: `${CT}/caraibi-sera.jpg`, pos: "35% center" },
};
/** Immagine della scheda: foto ambientata (f) o disegno/render su fondo chiaro (d); `extra` = disegno accanto alla descrizione (pagine intere). */
const FOTO: Record<string, { src: string; tipo: "f" | "d"; pos?: string; extra?: string }> = {
  delta: { src: `${CT}/d-delta.jpg`, tipo: "d" },
  standard: { src: `${CT}/standard.jpg`, tipo: "f", pos: "55% center" },
  cupola: { src: `${CT}/d-cupola.jpg`, tipo: "d" },
  gradini: { src: `${CT}/gradini.jpg`, tipo: "f", pos: "center" },
  barletta: { src: `${CT}/barletta.jpg`, tipo: "f", pos: "60% center" },
  prolungata: { src: `${CT}/d-prolungata.jpg`, tipo: "d" },
  vogue: { src: `${CT}/d-vogue.jpg`, tipo: "d" },
  beta: { src: `${CT}/d-beta.jpg`, tipo: "d" },
  t3000: { src: `${CT}/3000-cavetto.jpg`, tipo: "f", pos: "center" },
  s5000: { src: `${CT}/d-5000s.jpg`, tipo: "d" },
  s7000: { src: `${CT}/d-7000.jpg`, tipo: "d" },
  t4: { src: `${CT}/d-t4.jpg`, tipo: "d" },
  neworizzonte: { src: `${CT}/new-orizzonte.jpg`, tipo: "f", pos: "center" },
  retro6000: { src: `${CT}/retro6000.jpg`, tipo: "d" },
  classique: { src: `${CT}/d-classique.jpg`, tipo: "d" },
  sambasmart: { src: `${CT}/samba-smart.jpg`, tipo: "f", pos: "center" },
  bilbao: { src: `${CT}/d-bilbao.jpg`, tipo: "d" },
  madrid: { src: `${CT}/madrid-lago.jpg`, tipo: "f", pos: "72% center", extra: `${CT}/d-madrid.jpg` },
  samba: { src: `${CT}/samba.jpg`, tipo: "f", pos: "center" },
  america: { src: `${CT}/america.jpg`, tipo: "f", pos: "center" },
  panama: { src: `${CT}/panama.jpg`, tipo: "f", pos: "center", extra: `${CT}/d-panama.jpg` },
  tendaroll: { src: `${CT}/d-tenda-roll.jpg`, tipo: "d" },
  millenium: { src: `${CT}/millenium.jpg`, tipo: "f", pos: "center" },
  securzip: { src: `${CT}/securzip-casa.jpg`, tipo: "f", pos: "center" },
  boxinox: { src: `${CAT}/linea-zip.webp`, tipo: "d" },
  evozip: { src: `${CT}/evozip-soggiorno.jpg`, tipo: "f", pos: "center", extra: `${CT}/d-evozip.jpg` },
  evozipduo: { src: `${CT}/evozip-duo-mare.jpg`, tipo: "f", pos: "center" },
  veranda: { src: `${CT}/d-veranda.jpg`, tipo: "d" },
  caraibismart: { src: `${CT}/caraibi-smart.jpg`, tipo: "f", pos: "center" },
  europa: { src: `${CAT}/tende-a-bracci-con-cassonetto.webp`, tipo: "d" },
  caraibi: { src: `${CT}/caraibi.jpg`, tipo: "f", pos: "center 60%", extra: `${CT}/d-caraibi.jpg` },
  cover400: { src: `${CT}/d-caraibi-smart.jpg`, tipo: "d" },
};

const cache = new Map<string, string>();
async function img(rel: string, lato = 1600): Promise<string> {
  const k = `${rel}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", rel)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: 72, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const bgFoto = async (f: { src: string; tipo: "f" | "d"; pos?: string }, lato: number, fondo = "#f4f1ea") =>
  f.tipo === "f" ? `background:url(${await img(f.src, lato)}) ${f.pos ?? "center"}/cover no-repeat`
    : `background:${fondo} url(${await img(f.src, lato)}) center/contain no-repeat;background-blend-mode:multiply;background-origin:content-box;padding:4mm`;

// ---------- pezzi comuni ----------
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const pallini = (n: number, colore = ARANCIO, spento = "#e3ded3") =>
  n > 0 ? `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i style="background:${i <= n ? colore : spento}"></i>`).join("")}</span>` : "";
const n2 = (i: number) => String(i).padStart(2, "0");
let numero = 0;
function pagina(corpo: string, opz: { classe?: string; senzaPiede?: boolean; testa?: string; stile?: string; piedeChiaro?: boolean } = {}): string {
  numero++;
  const testa = opz.testa ? `<div class="testa">${logo(11)}<span>${opz.testa}</span></div>` : "";
  const piede = opz.senzaPiede ? "" : `<div class="foot${opz.piedeChiaro ? " chiaro" : ""}"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${opz.classe ?? ""}" style="${opz.stile ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const T = (t?: string) => esc(t ?? "");

const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto }
.pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative }
.testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #ece7dc; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #8a8f95; letter-spacing: .3px } .testa span b { color: var(--acc, ${ARANCIO_SCURO}) }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #e2ddd2; padding-top: 2.2mm; font-size: 7.2pt; color: #8a8f95; display: flex; justify-content: space-between; align-items: center; z-index: 5 }
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt } .foot.chiaro { color: rgba(255,255,255,.78); border-top-color: rgba(255,255,255,.3) } .foot.chiaro b { color: #fff }
.serif { font-family: "Crimson Text", Georgia, serif }
h1 { font-size: calc(var(--k) * 27pt); line-height: 1.08; color: ${INCHIOSTRO}; letter-spacing: -.3px }
h2 { font-size: calc(var(--k) * 18pt); color: ${INCHIOSTRO}; letter-spacing: -.2px }
.occhiello { font-size: 8.5pt; letter-spacing: 2.4px; text-transform: uppercase; color: var(--acc, ${ARANCIO_SCURO}); font-weight: 700 }
p { font-size: calc(var(--k) * 10.2pt); line-height: 1.5 }
.dots { display: inline-flex; gap: 1.2mm; vertical-align: middle } .dots i { width: 2.8mm; height: 2.8mm; border-radius: 50%; display: inline-block }
.velo { position: absolute; left: 0; right: 0 }
.foto { position: absolute; left: 0; right: 0; top: 0; background-size: cover; background-repeat: no-repeat }
.sez { font-size: calc(var(--k) * 9.2pt); font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*3.6mm) 0 1.8mm; padding-left: 2.6mm; border-left: 1.1mm solid var(--acc) }
table { border-collapse: collapse; width: 100% }
table.dati th { width: 40%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.4pt); padding: calc(var(--k) * 1.35mm) 2.4mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 8.6pt); padding: calc(var(--k) * 1.35mm) 2.4mm; border-bottom: .3mm solid #ebe7df; line-height: 1.32 }
.punti { list-style: none; display: grid; gap: calc(var(--k)*1.6mm) 5mm }
.punti li { font-size: calc(var(--k) * 9pt); line-height: 1.36; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm }
.box h4 { font-size: calc(var(--k) * 8.8pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.4pt); line-height: 1.4 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(36mm, 1fr)); gap: 2.4mm }
.ver { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*1.8mm) 2.8mm }
.ver b { display: block; font-size: calc(var(--k) * 8.8pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8pt); color: #5c6166; line-height: 1.32 }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }
/* schede piccole: 2 o 3 per pagina */
.cards { display: flex; flex-direction: column; height: calc(100% - 6mm) }
.card { flex: 1 1 0; min-height: 0; display: flex; gap: 6mm; padding: calc(var(--k)*3.4mm) 0; border-bottom: .3mm solid #ece7dc; overflow: hidden }
.card:last-child { border-bottom: 0 }
.card .im { flex: none; width: 68mm; align-self: flex-start; border-radius: 2.4mm; overflow: hidden; box-shadow: 0 1mm 3mm rgba(0,0,0,.08) }
.card .tx { flex: 1; min-width: 0; overflow: hidden }
.card .nm { display: flex; align-items: center; justify-content: space-between; gap: 3mm }
.card .nm b { font-size: calc(var(--k) * 16pt); color: var(--acc); letter-spacing: -.3px; font-weight: 800 }
.card .cl { font-family: "Crimson Text", Georgia, serif; font-style: italic; font-size: calc(var(--k) * 12.5pt); color: #4a4f55; margin-top: .3mm; line-height: 1.22 }
.card .ds { font-size: calc(var(--k) * 8.8pt); line-height: 1.42; margin-top: 1.4mm; color: #3a3f45 }
.card .punti { grid-template-columns: 1fr 1fr; margin-top: 2mm }
.card table.dati { margin-top: 2.2mm }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const foto = await img(`${CT}/copertina-sera.jpg`, 2100);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.78) 0%,rgba(14,20,28,.35) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.92) 0%,rgba(12,18,24,.6) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.85);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Tende da sole · Catalogo</div>
  <div style="font-size:52pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. +39 011 198 874 97</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifesto(pag: Record<string, number>): Promise<string> {
  const foto = await img(`${CT}/atmosfera-lago.jpg`, 1400);
  const voci = await Promise.all(FAMIGLIE.map(async ({ f }, i) => {
    const u = await img(APERTURA[f.chiave].foto, 420);
    return `<div class="iv"><div class="th" style="background:url(${u}) ${APERTURA[f.chiave].pos ?? "center"}/cover"></div><div class="tx"><span class="n" style="color:${ACCENTO[f.chiave]}">${n2(i + 1)}</span><b>${T(f.nome)}</b><small>${T(f.titolo)}</small></div><span class="p">${pag[f.chiave]}</span></div>`;
  }));
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: 1.2mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 21mm; height: 11mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1 } .iv .n { font-weight: 800; font-size: 9.5pt; margin-right: 2mm } .iv b { font-size: 10.6pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.6pt; color: #8a8f95; font-style: italic; margin-top: .3mm }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt }</style>`;
  return pagina(`${css}
<div class="foto" style="height:112mm;background-image:url(${foto});background-position:center 60%"></div>
<div class="velo" style="top:66mm;height:47mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:90mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:12.6pt;line-height:1.48;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3.5mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:5mm">Le otto famiglie · dalla più semplice alla più evoluta</div>
  <div style="margin-top:1.2mm">${voci.join("")}</div>
</div>`, { classe: "vivo" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.domanda)}</b><p>${T(q.risposta)}</p></div></div>`).join("");
  const mappa = FAMIGLIE.map(({ f, serie }) => `<div class="mp" style="border-color:${ACCENTO[f.chiave]}"><div class="mh" style="background:${ACCENTO[f.chiave]}"><b>${T(f.nome)}</b><span>pag. ${pag[f.chiave]}</span></div><div class="ms">${serie.map((s) => `<span>${T(s.nome)} ${pallini(s.fascia, ACCENTO[f.chiave])}</span>`).join("")}</div><div class="mi">${T(f.idealePer)}</div></div>`).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .6mm } .qa p { font-size: calc(var(--k)*8.5pt); line-height: 1.4; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm } .qas .qa:last-child:nth-child(odd) { grid-column: span 2 }
.mps { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm; margin-top: 3mm } .mp { border: .35mm solid; border-radius: 2mm; overflow: hidden }
.mh { display: flex; justify-content: space-between; align-items: center; color: #fff; padding: 1.5mm 3mm } .mh b { font-size: calc(var(--k)*9.4pt) } .mh span { font-size: 7.4pt; opacity: .85; white-space: nowrap }
.ms { padding: 1.6mm 3mm 0; display: flex; flex-wrap: wrap; gap: 1mm 3.4mm } .ms span { font-size: calc(var(--k)*8.2pt); color: ${INCHIOSTRO}; font-weight: 600; white-space: nowrap } .ms .dots i { width: 1.7mm; height: 1.7mm } .ms .dots { gap: .5mm }
.mi { padding: 1.2mm 3mm 1.8mm; font-size: calc(var(--k)*7.8pt); color: #6a6f75; font-style: italic; line-height: 1.3 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Le domande giuste per trovare la tua tenda</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:6mm">La mappa</div><h2 style="margin-top:1mm">Otto famiglie, una per ogni esigenza</h2>
<div class="mps">${mappa}</div>
<p class="nota">I pallini indicano la fascia dentro ogni famiglia, dalla soluzione più accessibile ${pallini(1)} alla più completa ${pallini(5)}. Il prezzo dipende da misure, tessuto e comando: lo prepara il tuo consulente P&amp;C.</p>`,
  { testa: "Catalogo tende P&amp;C · <b>Come scegliere</b>" });
}

async function apertura(f: Famiglia, serie: Serie[], n: number): Promise<string> {
  const acc = ACCENTO[f.chiave], a = APERTURA[f.chiave];
  const u = await img(a.foto, 1800);
  const elenco = serie.map((s) => `<div class="as"><b>${T(s.nome)}</b>${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.28)")}</div>`).join("");
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:148mm;background-image:url(${u});background-position:${a.pos ?? "center"}"></div>
<div class="velo" style="top:116mm;height:33mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div style="position:absolute;right:15mm;top:10mm;color:#fff;font-size:64pt;font-weight:800;line-height:.9;letter-spacing:-2px;text-shadow:0 1mm 5mm rgba(0,0,0,.45)">${n2(n)}</div>
<div class="ap-tx" style="position:absolute;left:15mm;right:15mm;top:138mm;color:#fff">
  <div style="font-size:9pt;letter-spacing:3.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(f.nome)}</div>
  <div style="font-size:36pt;font-weight:800;line-height:1.02;letter-spacing:-1px;margin-top:2mm">${T(f.titolo)}</div>
  <div class="serif" style="font-size:14.5pt;font-style:italic;line-height:1.46;margin-top:4.5mm;opacity:.96">${T(f.racconto)}</div>
  <div style="font-size:9.8pt;line-height:1.5;margin-top:3.5mm;opacity:.85;max-width:172mm">${T(f.intro)}</div>
</div>
<div class="ap-el" style="position:absolute;left:15mm;right:15mm;bottom:19mm;color:#fff">
  <div style="font-size:7.4pt;letter-spacing:1.8px;text-transform:uppercase;opacity:.72;font-weight:700;border-top:.4mm solid rgba(255,255,255,.35);padding-top:2.4mm">In questa sezione</div>
  <div style="display:flex;flex-wrap:wrap;gap:2mm 7mm;margin-top:2mm">${elenco}</div>
</div>
<style>.as { display: flex; align-items: center; gap: 2mm } .as b { font-size: 11.5pt } .as .dots i { width: 2.2mm; height: 2.2mm } .as .dots { gap: .8mm }</style>`, { classe: "vivo", piedeChiaro: true });
}

async function card(s: Serie, altezza: number): Promise<string> {
  const f = FOTO[s.chiave] ?? { src: `${CAT}/tende-a-bracci-senza-cassonetto.webp`, tipo: "d" as const };
  const st = await bgFoto(f, 900);
  const punti = s.punti?.length ? `<ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>` : "";
  const dati = s.dati?.length ? `<table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>` : "";
  const ver = s.versioni?.length ? `<div style="font-size:calc(var(--k)*8.1pt);margin-top:1.8mm;color:#4a4f55;line-height:1.35"><b style="color:var(--acc)">Versioni:</b> ${s.versioni.map((v) => `<b>${T(v.nome)}</b>${v.nota ? ` (${T(v.nota)})` : ""}`).join(" · ")}</div>` : "";
  return `<div class="card"><div class="im" style="height:${altezza}mm;${st}"></div><div class="tx">
<div class="nm"><b>${T(s.nome)}</b>${pallini(s.fascia)}</div><div class="cl">${T(s.claim)}</div><div class="ds">${T(s.descrizione)}</div>${punti}${dati}${ver}</div></div>`;
}

async function schede(f: Famiglia, lista: Serie[]): Promise<string> {
  const acc = ACCENTO[f.chiave];
  const alt = lista.length >= 3 ? 50 : 72;
  const corpo = (await Promise.all(lista.map((s) => card(s, alt)))).join("");
  return pagina(`<div class="occhiello">${T(f.nome)}</div><div class="cards">${corpo}</div>`, { testa: `Catalogo tende P&amp;C · <b>${T(f.nome)}</b>`, stile: `--acc:${acc}` });
}

async function grande(f: Famiglia, s: Serie): Promise<string> {
  const acc = ACCENTO[f.chiave], fo = FOTO[s.chiave];
  const st = await bgFoto(fo, 1600);
  const extra = fo.extra ? `<div style="flex:none;width:58mm;height:38mm;border-radius:2mm;background:#f4f1ea url(${await img(fo.extra, 700)}) center/contain no-repeat;background-blend-mode:multiply;background-origin:content-box;padding:3mm"></div>` : "";
  const ver = s.versioni?.length ? `<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div>` : "";
  const box = [s.colori ? `<div class="box"><h4>Colori</h4><p>${T(s.colori)}</p></div>` : "", s.optional ? `<div class="box"><h4>Optional</h4><p>${T(s.optional)}</p></div>` : ""].filter(Boolean);
  return pagina(`
<div style="height:${s.versioni?.length ? 94 : 116}mm;border-radius:2.6mm;${st};position:relative;overflow:hidden">
  <div style="position:absolute;left:0;right:0;bottom:0;height:40mm;background:linear-gradient(0deg,rgba(12,18,24,.82),rgba(12,18,24,0))"></div>
  <div style="position:absolute;left:6mm;bottom:5mm;right:6mm;color:#fff;display:flex;justify-content:space-between;align-items:flex-end;gap:4mm">
    <div><div style="font-size:30pt;font-weight:800;letter-spacing:-.8px;line-height:1">${T(s.nome)}</div><div class="serif" style="font-size:14pt;font-style:italic;margin-top:1mm">${T(s.claim)}</div></div>
    <div style="background:rgba(255,255,255,.16);border-radius:3mm;padding:1.4mm 2.4mm">${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.35)")}</div>
  </div>
</div>
<div style="display:flex;gap:5mm;margin-top:4mm;align-items:flex-start"><p style="flex:1;font-size:calc(var(--k)*9.8pt);color:#3a3f45">${T(s.descrizione)}</p>${extra}</div>
<div class="sez">Perché sceglierla</div><ul class="punti" style="grid-template-columns:1fr 1fr">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>
${ver}
${box.length ? `<div style="display:grid;grid-template-columns:${box.length > 1 ? "1fr 1fr" : "1fr"};gap:3mm;margin-top:3mm">${box.join("")}</div>` : ""}`,
  { testa: `Catalogo tende P&amp;C · ${T(f.nome)} · <b>${T(s.nome)}</b>`, stile: `--acc:${acc}` });
}

/** Trame disegnate per ogni tessuto (niente foto di campionari di terzi). */
const TRAME = [
  "repeating-linear-gradient(90deg,#e9dcc4 0 9mm,#c9a77a 9mm 18mm)",
  "repeating-linear-gradient(45deg,#d9d6cf 0 .6mm,#b7b3ab .6mm 1.2mm)",
  "linear-gradient(135deg,rgba(255,255,255,.9),rgba(196,222,234,.65)),repeating-linear-gradient(90deg,rgba(255,255,255,.4) 0 2mm,rgba(255,255,255,0) 2mm 6mm)",
  "repeating-linear-gradient(0deg,#2f3439 0 .5mm,#3b4147 .5mm 1mm)",
  "repeating-linear-gradient(90deg,#9e2f35 0 6mm,#f3eee4 6mm 12mm)",
  "repeating-linear-gradient(90deg,#3f5d73 0 4mm,#dfe7ec 4mm 8mm)",
];
function trama(nome: string, i: number): string {
  const n = nome.toLowerCase();
  if (n.includes("acrilic")) return "repeating-linear-gradient(90deg,#e9dcc4 0 9mm,#c9a77a 9mm 18mm)";
  if (n.includes("poliest")) return "repeating-linear-gradient(45deg,#d9d6cf 0 .6mm,#b7b3ab .6mm 1.2mm)";
  if (n.includes("microfor")) return "radial-gradient(circle,#9aa3a8 .35mm,transparent .45mm) 0 0/1.6mm 1.6mm,linear-gradient(135deg,#eef2f3,#cfd8dc)";
  if (n.includes("oscur")) return "repeating-linear-gradient(0deg,#2f3439 0 .5mm,#3b4147 .5mm 1mm)";
  if (n.includes("pvc") || n.includes("traspar")) return "linear-gradient(135deg,rgba(255,255,255,.95) 0%,rgba(196,222,234,.75) 45%,rgba(255,255,255,.9) 55%,rgba(170,205,220,.7) 100%)";
  if (n.includes("rete")) return "repeating-linear-gradient(0deg,#5b636a 0 .25mm,transparent .25mm 1.1mm),repeating-linear-gradient(90deg,#5b636a 0 .25mm,#d7dbde .25mm 1.1mm)";
  return TRAME[i % TRAME.length];
}
async function tessuti(): Promise<string> {
  const voci = C.tessuti.map((t, i) => `<div class="ts"><div class="sw" style="background:${trama(t.nome, i)}"></div><div><b>${T(t.nome)}</b><p>${T(t.testo)}</p></div></div>`).join("");
  const css = `<style>.tss { display: grid; grid-template-columns: 1fr; gap: calc(var(--k)*3.4mm); margin-top: 5mm } .ts { display: flex; gap: 5mm; align-items: stretch; background: ${CREMA}; border-radius: 2.4mm; overflow: hidden }
.ts .sw { flex: none; width: 42mm; min-height: 26mm; box-shadow: inset -1mm 0 2mm rgba(0,0,0,.08) } .ts > div:last-child { padding: calc(var(--k)*2.8mm) 4mm calc(var(--k)*2.8mm) 0 }
.ts b { font-size: calc(var(--k)*11.6pt); color: ${INCHIOSTRO} } .ts p { font-size: calc(var(--k)*9pt); margin-top: .8mm; color: #4a4f55; line-height: 1.42 }</style>`;
  return pagina(`${css}<div class="occhiello">Tessuti</div><h1 style="margin-top:1.5mm">Il tessuto fa la tenda</h1>
<p style="margin-top:3mm;color:#4a4f55;max-width:168mm">Colore, luce e resistenza dipendono dal telo. Il tuo consulente ti porta il campionario a casa, così scegli guardando il tessuto con la luce vera della tua facciata.</p>
<div class="tss">${voci}</div>
<p class="nota">Le trame disegnate qui sono indicative: colori e disegni reali si scelgono sul campionario.</p>`, { testa: "Catalogo tende P&amp;C · <b>Tessuti</b>" });
}

const ICONE = [
  `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M20 26v10M14 36h12" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 14V4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><rect x="6" y="14" width="28" height="12" rx="6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="28" cy="20" r="3" fill="currentColor"/><path d="M10 20h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><rect x="13" y="5" width="14" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="20" cy="13" r="2.4" fill="currentColor"/><path d="M17 21h6M17 26h6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><path d="M4 14h20a5 5 0 1 0-5-5M4 22h28a5 5 0 1 1-5 5M4 30h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><circle cx="20" cy="18" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M20 3v4M20 29v4M5 18h4M31 18h4M9 7l3 3M28 26l3 3M31 7l-3 3M9 29l3-3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><path d="M20 5c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`,
  `<svg viewBox="0 0 40 40"><path d="M6 18L20 6l14 12v16H6z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 26a7 7 0 0 1 10 0M12 22a12 12 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
];
async function comandi(): Promise<string> {
  const foto = await img(`${CT}/securzip-interno.jpg`, 1400);
  const voci = C.comandi.map((c, i) => `<div class="cm"><span>${ICONE[i % ICONE.length]}</span><div><b>${T(c.nome)}</b><p>${T(c.testo)}</p></div></div>`).join("");
  const css = `<style>.cms { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*3.4mm) 6mm; margin-top: 5mm } .cm { display: flex; gap: 3.5mm } .cm > span { flex: none; width: 12mm; height: 12mm; border-radius: 3mm; background: ${INCHIOSTRO}; color: ${ARANCIO}; padding: 2mm }
.cm svg { width: 100%; height: 100% } .cm b { font-size: calc(var(--k)*10.6pt); color: ${INCHIOSTRO} } .cm p { font-size: calc(var(--k)*8.7pt); margin-top: .6mm; color: #4a4f55; line-height: 1.4 }
.cmf { position: absolute; left: 0; right: 0; bottom: 0; height: 108mm; border-radius: 2.6mm }</style>`;
  return pagina(`${css}<div class="occhiello">Comandi e automazioni</div><h1 style="margin-top:1.5mm">Dall'argano alla casa intelligente</h1>
<div class="cms">${voci}</div>
<div class="cmf" style="background:url(${foto}) center 55%/cover no-repeat"></div>
<div class="cmf" style="background:linear-gradient(90deg,rgba(14,20,28,.9) 0%,rgba(14,20,28,.55) 45%,rgba(14,20,28,0) 75%)"></div>
<div class="serif" style="position:absolute;left:7mm;bottom:9mm;color:#fff;font-size:16.5pt;font-style:italic;line-height:1.3;max-width:100mm">Un tocco sul telecomando e la luce del soggiorno cambia. Con il sensore la tenda rientra da sola, anche quando non sei a casa.</div>`,
  { testa: "Catalogo tende P&amp;C · <b>Comandi e automazioni</b>" });
}

function coloriPag(): string {
  const voci = C.colori.map((c) => `<div class="pc"><i style="background:${esc(c.hex)}"></i><span>${T(c.nome)}</span></div>`).join("");
  const css = `<style>.pcs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 7mm 4mm; margin-top: 8mm } .pc { text-align: center }
.pc i { display: block; width: 24mm; height: 24mm; border-radius: 50%; margin: 0 auto; box-shadow: inset 0 -2mm 4mm rgba(0,0,0,.18), inset 0 1.5mm 3mm rgba(255,255,255,.45), 0 1.2mm 3mm rgba(0,0,0,.15); border: .3mm solid rgba(0,0,0,.08) }
.pc span { display: block; font-size: 8.8pt; font-weight: 600; color: ${INCHIOSTRO}; margin-top: 2.4mm; line-height: 1.3 }</style>`;
  return pagina(`${css}<div class="occhiello">Colori della struttura</div><h1 style="margin-top:1.5mm">Bracci, cassonetti e profili nel colore della tua casa</h1>
<p style="margin-top:3mm;color:#4a4f55;max-width:168mm">Le parti in alluminio si verniciano a polvere: lucide, opache o con finitura soft al tatto. Accanto al bianco di serie puoi scegliere il colore che si accorda con serramenti, ringhiere e facciata.</p>
<div class="pcs">${voci}</div>
<div class="box" style="margin-top:10mm;--acc:${ARANCIO_SCURO}"><h4>Da sapere</h4><p>Il bianco è il colore di serie; gli altri colori possono avere un sovrapprezzo e non tutti sono disponibili per ogni modello. Le pastiglie stampate sono indicative: fa fede la mazzetta colori che ti mostra il consulente.</p></div>`,
  { testa: "Catalogo tende P&amp;C · <b>Colori</b>" });
}

function confronto(pagine: number): string[] {
  const blocchi = FAMIGLIE.map(({ f, serie }) => `<tr class="sezr"><td colspan="6" style="color:${ACCENTO[f.chiave]}">${T(f.nome)}</td></tr>${serie.map((s) => {
    const c = s.confronto;
    return `<tr><td><span class="mat" style="background:${ACCENTO[f.chiave]}"></span><b>${T(s.nome)}</b></td><td>${T(c.tipo)}</td><td>${T(c.vento)}</td><td>${T(c.sporgenzaMax)}</td><td>${T(c.motore)}</td><td>${T(c.ideale)}</td></tr>`;
  }).join("")}`);
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.6pt; text-align: left; padding: 2mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: calc(var(--k)*7.9pt); padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.28 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO}; font-size: calc(var(--k)*8.6pt) } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.4pt; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 800; padding: 1.5mm 2mm }</style>`;
  const testa = `<tr><th style="width:30mm">Tenda</th><th>Tipo</th><th>Vento</th><th>Sporgenza max</th><th>Motore</th><th>Ideale per</th></tr>`;
  const metà = Math.ceil(blocchi.length / pagine);
  const out: string[] = [];
  for (let i = 0; i < pagine; i++) {
    const parte = blocchi.slice(i * metà, (i + 1) * metà).join("");
    out.push(pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">${i === 0 ? "Tutte le tende, una accanto all'altra" : "Tutte le tende a confronto (segue)"}</h1>
<table class="conf" style="margin-top:4mm">${testa}${parte}</table>
${i === pagine - 1 ? `<p class="nota">«—» = non previsto per quel modello. Sporgenza e misure dipendono dalla larghezza e dal numero dei bracci: il consulente verifica la fattibilità sul posto.</p>` : ""}`,
    { testa: "Catalogo tende P&amp;C · <b>A confronto</b>" }));
  }
  return out;
}

async function glossario(): Promise<string> {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle tende, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di tessuto, colore e comando, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>`,
  { testa: "Catalogo tende P&amp;C · <b>Glossario</b>" });
}

async function retro(): Promise<string> {
  const foto = await img(`${CT}/new-orizzonte-grande.jpg`, 1800);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${foto});background-position:center 55%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
  <p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo tende da sole, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
/** Pagine di schede di una famiglia: le serie «grandi» a pagina intera, le altre a gruppi di 3 (o 2 + 2 se ne restano quattro). */
function piano(serie: Serie[]): ({ grande: Serie } | { lista: Serie[] })[] {
  const out: ({ grande: Serie } | { lista: Serie[] })[] = [];
  let buffer: Serie[] = [];
  const svuota = () => { while (buffer.length) { const n = buffer.length === 4 ? 2 : Math.min(3, buffer.length); out.push({ lista: buffer.splice(0, n) }); } };
  for (const s of serie) { if (GRANDI.has(s.chiave)) { svuota(); out.push({ grande: s }); } else buffer.push(s); }
  svuota();
  return out;
}

async function main() {
  const PAG_CONFRONTO = 2;
  const pag: Record<string, number> = {};
  let p = 4; // 1 copertina, 2 manifesto e indice, 3 come scegliere
  const piani = FAMIGLIE.map(({ f, serie }) => ({ f, serie, piano: piano(serie) }));
  for (const x of piani) { pag[x.f.chiave] = p; p += 1 + x.piano.length; }
  const totale = p - 1 + 3 + PAG_CONFRONTO + 2; // tessuti, comandi, colori, confronto, glossario, retro

  const html: string[] = [];
  html.push(await copertina());
  html.push(await manifesto(pag));
  html.push(scegliere(pag));
  let i = 0;
  for (const x of piani) {
    html.push(await apertura(x.f, x.serie, ++i));
    for (const v of x.piano) html.push("grande" in v ? await grande(x.f, v.grande) : await schede(x.f, v.lista));
  }
  html.push(await tessuti());
  html.push(await comandi());
  html.push(coloriPag());
  html.push(...confronto(PAG_CONFRONTO));
  html.push(await glossario());
  html.push(await retro());
  if (numero !== totale) throw new Error(`numerazione: ${numero} pagine, attese ${totale}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo tende da sole P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  // adatta i testi lunghi: rimpicciolisce il carattere della pagina (fino al 74%) finché il contenuto non sta nel riquadro
  const ritocchi: string[] = await page.evaluate(`(() => {
    const note = [];
    document.querySelectorAll(".pag").forEach((pg, i) => {
      if (pg.classList.contains("vivo")) {
        const el = pg.querySelector(".ap-el"), tx = pg.querySelector(".ap-tx");
        if (el && tx && tx.getBoundingClientRect().bottom > el.getBoundingClientRect().top - 6) note.push("pagina " + (i + 1) + ": testo dell'apertura troppo lungo (ANCORA TROPPO LUNGO)");
        const man = pg.querySelector(".man");
        if (man && man.getBoundingClientRect().bottom > pg.getBoundingClientRect().bottom - 64) note.push("pagina " + (i + 1) + ": manifesto troppo lungo (ANCORA TROPPO LUNGO)");
        return;
      }
      const corpo = pg.querySelector(".corpo");
      const troppo = () => corpo.scrollHeight > corpo.clientHeight + 1 || [...corpo.querySelectorAll(".card .tx")].some((t) => t.scrollHeight > t.clientHeight + 1);
      const k0 = parseFloat(pg.style.getPropertyValue("--k")) || 1;
      let k = k0;
      while (troppo() && k > 0.74) { k = Math.round((k - 0.02) * 100) / 100; pg.style.setProperty("--k", String(k)); }
      if (k < k0) note.push("pagina " + (i + 1) + ": testo da " + Math.round(k0 * 100) + "% a " + Math.round(k * 100) + "%" + (troppo() ? " (ANCORA TROPPO LUNGO)" : ""));
    });
    return note;
  })()`);
  ritocchi.forEach((r) => console.log(r));
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(cartella, { recursive: true });
  const file = path.join(radice, "public", FILE_CATALOGO_TENDE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
main();
