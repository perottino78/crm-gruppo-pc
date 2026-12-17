// Genera il «Catalogo vetrate panoramiche P&C» unico (Ugo 17/12/2026: «catalogo completo con aperture, chiusure, tipologie di pomoli ecc.»):
// le cinque vetrate in ordine di prezzo (Fisso, Scintilla, Brillante a vetro singolo; Solco Pro Cam e Book Pro Cam con vetrocamera). Per ogni vetrata
// un'apertura con la foto e il racconto, la scheda (descrizione, punti, dati tecnici, configurazioni) e le pagine di aperture, chiusure e accessori
// (Scintilla e Brillante) o di come è fatta (vetrocamera); poi vetri, finiture, porte a vetro, ricambi e manutenzione, confronto, glossario e retro.
// Nessun prezzo e nessun nome dei fornitori.
// Uso: npx tsx scripts/listini/genera_catalogo_vetrate.ts [testi.json]   (di serie scripts/listini/catalogo-vetrate-testi.json; serve Playwright,
// pdftoppm e sharp). Foto e disegni in public/immagini/catalogo-vetrate/ (dai siti dei fornitori con il permesso di Ugo e dalle nostre schede P&C).
// Esce in public/cataloghi/catalogo-vetrate/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-vetrate";
const FILE = `/cataloghi/${SLUG}/Catalogo-vetrate-PC.pdf`;

type Voce = { nome: string; testo: string; img?: string };
type Sistema = {
  chiave: string; nome: string; tipo: string; fascia: number; claim: string; racconto: string; descrizione: string; punti: string[];
  dati: [string, string][]; configurazioni: { nome: string; nota: string; img?: string }[]; aperture?: Voce[]; chiusure?: Voce[]; accessori?: Voce[];
  extra?: Voce; disegni?: string[]; ideale: string;
  confronto: { apertura: string; vetro: string; altezza: string; isolamento: string; ideale: string };
};
type Colore = { nome: string; hex: string };
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string }; manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[]; sistemi: Sistema[]; vetri: { nome: string; testo: string }[];
  finiture: { standard: Colore[]; opachi: Colore[]; anodizzati: Colore[]; legno: Colore[] };
  porte: { nome: string; img: string; testo: string; dati: string[] }[]; ricambi: { nome: string; testo: string }[]; manutenzione: string[];
  glossario: { termine: string; spiegazione: string }[]; chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-vetrate-testi.json", "utf8"));
const ORDINE = ["fisso", "scintilla", "brillante", "solco", "book"];
const SISTEMI = ORDINE.map((k) => C.sistemi.find((s) => s.chiave === k)).filter((s): s is Sistema => !!s);

const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = { fisso: "#4f6570", scintilla: "#22708c", brillante: "#a06a22", solco: "#3b6b55", book: "#5d3a58" };
const D = "immagini/catalogo-vetrate";
/** Foto: apertura (a), testata della scheda (b), pagina di dettaglio (c). */
const FOTO: Record<string, { a: string; apos?: string; b: string; bpos?: string; c?: string; cpos?: string }> = {
  fisso: { a: `${D}/fisso.jpg`, apos: "center 40%", b: `${D}/fisso.jpg`, bpos: "70% center" },
  scintilla: { a: `${D}/scintilla.jpg`, apos: "30% center", b: `${D}/scintilla-interno.jpg`, c: `${D}/scintilla-veranda.jpg` },
  brillante: { a: `${D}/brillante.jpg`, apos: "center", b: `${D}/brillante-balcone.jpg`, bpos: "center 45%", c: `${D}/brillante-aperta.jpg` },
  solco: { a: `${D}/solco.jpg`, apos: "center", b: `${D}/solco-palestra.jpg`, c: `${D}/solco-binario.jpg`, cpos: "center 70%" },
  book: { a: `${D}/book.jpg`, apos: "center", b: `${D}/book-balcone.jpg`, bpos: "center 40%", c: `${D}/book-guida.jpg`, cpos: "center 65%" },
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
const dettaglio = (nome: string) => `${D}/${nome}.jpg`;

const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const pallini = (n: number, colore = ARANCIO, spento = "#e3ded3") =>
  `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i style="background:${i <= n ? colore : spento}"></i>`).join("")}</span>`;
const n2 = (i: number) => String(i).padStart(2, "0");
const T = (t?: string) => esc(t ?? "");
let numero = 0;
function pagina(corpo: string, opz: { classe?: string; senzaPiede?: boolean; testa?: string; stile?: string; piedeChiaro?: boolean } = {}): string {
  numero++;
  const testa = opz.testa ? `<div class="testa">${logo(11)}<span>${opz.testa}</span></div>` : "";
  const piede = opz.senzaPiede ? "" : `<div class="foot${opz.piedeChiaro ? " chiaro" : ""}"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${opz.classe ?? ""}" style="${opz.stile ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const testa = (s: string) => `Catalogo vetrate P&amp;C · ${s}`;

const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto }
.pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative } .testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #ece7dc; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #8a8f95; letter-spacing: .3px } .testa span b { color: var(--acc, ${ARANCIO_SCURO}) }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #e2ddd2; padding-top: 2.2mm; font-size: 7.2pt; color: #8a8f95; display: flex; justify-content: space-between; align-items: center; z-index: 5 }
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt } .foot.chiaro { color: rgba(255,255,255,.78); border-top-color: rgba(255,255,255,.3) } .foot.chiaro b { color: #fff }
.serif { font-family: "Crimson Text", Georgia, serif }
h1 { font-size: calc(var(--k) * 26pt); line-height: 1.08; color: ${INCHIOSTRO}; letter-spacing: -.3px }
h2 { font-size: calc(var(--k) * 17pt); color: ${INCHIOSTRO}; letter-spacing: -.2px }
.occhiello { font-size: 8.5pt; letter-spacing: 2.4px; text-transform: uppercase; color: var(--acc, ${ARANCIO_SCURO}); font-weight: 700 }
p { font-size: calc(var(--k) * 10.2pt); line-height: 1.5 }
.dots { display: inline-flex; gap: 1.2mm; vertical-align: middle } .dots i { width: 2.8mm; height: 2.8mm; border-radius: 50%; display: inline-block }
.velo { position: absolute; left: 0; right: 0 } .foto { position: absolute; left: 0; right: 0; top: 0; background-size: cover; background-repeat: no-repeat }
.sez { font-size: calc(var(--k) * 9.2pt); font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*3.8mm) 0 2mm; padding-left: 2.6mm; border-left: 1.1mm solid var(--acc) }
table { border-collapse: collapse; width: 100% }
table.dati th { width: 36%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.5pt); padding: calc(var(--k) * 1.45mm) 2.6mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 8.7pt); padding: calc(var(--k) * 1.45mm) 2.6mm; border-bottom: .3mm solid #ebe7df; line-height: 1.32 }
.punti { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*1.8mm) 5mm }
.punti li { font-size: calc(var(--k) * 9.1pt); line-height: 1.36; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.6mm) 3.4mm }
.box h4 { font-size: calc(var(--k) * 9pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.5pt); line-height: 1.4 }
.conf { display: grid; grid-template-columns: repeat(auto-fit, minmax(38mm, 1fr)); gap: 2.6mm }
.cf { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*2mm) 3mm }
.cf b { display: block; font-size: calc(var(--k) * 9pt); color: ${INCHIOSTRO} } .cf span { font-size: calc(var(--k) * 8.1pt); color: #5c6166; line-height: 1.32 }
.tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.4mm }
.tile .ti { height: calc(var(--k) * 34mm); border-radius: 2mm; background: #f1f3f4 center/cover no-repeat; box-shadow: inset 0 0 0 .3mm rgba(0,0,0,.05) }
.tile b { display: block; font-size: calc(var(--k) * 9pt); color: ${INCHIOSTRO}; margin-top: 1.6mm; line-height: 1.2 }
.tile span { display: block; font-size: calc(var(--k) * 7.9pt); color: #5c6166; line-height: 1.33; margin-top: .6mm }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }`;

// ---------- pagine introduttive ----------
async function copertina(): Promise<string> {
  const foto = await img(`${D}/copertina.jpg`, 2000);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:42% center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.72) 0%,rgba(14,20,28,.3) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.92) 0%,rgba(12,18,24,.55) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Vetrate · Catalogo</div>
  <div style="font-size:50pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. +39 011 198 874 97</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifesto(pag: Record<string, number>): Promise<string> {
  const foto = await img(`${D}/manifesto.jpg`, 1500);
  const voci = await Promise.all(SISTEMI.map(async (s, i) => {
    const u = await img(FOTO[s.chiave].a, 420);
    return `<div class="iv"><div class="th" style="background:url(${u}) ${FOTO[s.chiave].apos ?? "center"}/cover"></div><div class="tx"><span class="n" style="color:${ACCENTO[s.chiave]}">${n2(i + 1)}</span><b>${T(s.nome)}</b><small>${T(s.tipo)}</small></div><span class="p">${pag[s.chiave]}</span></div>`;
  }));
  const altre = [["Vetri", "vetri"], ["Finiture e colori", "finiture"], ["Porte a vetro", "porte"], ["Ricambi e manutenzione", "ricambi"], ["A confronto", "confronto"], ["Glossario", "glossario"]]
    .map(([n, k]) => `<span>${n} <b>${pag[k]}</b></span>`).join("");
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: 1.4mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 24mm; height: 13mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1 } .iv .n { font-weight: 800; font-size: 9.5pt; margin-right: 2mm } .iv b { font-size: 11pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.8pt; color: #8a8f95; font-style: italic; margin-top: .3mm }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt } .alt { display: flex; flex-wrap: wrap; gap: 1.6mm 6mm; margin-top: 2.6mm } .alt span { font-size: 9pt; color: #4a4f55 } .alt b { color: ${ARANCIO_SCURO} }</style>`;
  return pagina(`${css}
<div class="foto" style="height:118mm;background-image:url(${foto});background-position:center 55%"></div>
<div class="velo" style="top:72mm;height:47mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:96mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:12.6pt;line-height:1.48;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3.5mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:5mm">Le cinque vetrate · dalla più semplice alla più isolante</div>
  <div style="margin-top:1.2mm">${voci.join("")}</div>
  <div class="alt">${altre}</div>
</div>`, { classe: "vivo" });
}

async function scegliere(pag: Record<string, number>): Promise<string> {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.domanda)}</b><p>${T(q.risposta)}</p></div></div>`).join("");
  const mappa = (await Promise.all(SISTEMI.map(async (s) => {
    const u = await img(FOTO[s.chiave].a, 500);
    return `<div class="mp" style="border-color:${ACCENTO[s.chiave]}"><div class="mf" style="background:url(${u}) ${FOTO[s.chiave].apos ?? "center"}/cover"></div><div class="mh" style="background:${ACCENTO[s.chiave]}"><b>${T(s.nome)}</b><span>pag. ${pag[s.chiave]}</span></div><div class="mb">${pallini(s.fascia, ACCENTO[s.chiave])}<small>${T(s.tipo)}</small><i>${T(s.ideale)}</i></div></div>`;
  }))).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .6mm } .qa p { font-size: calc(var(--k)*8.5pt); line-height: 1.4; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm } .mps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2.6mm; margin-top: 3mm }
.mp { border: .35mm solid; border-radius: 2mm; overflow: hidden } .mf { height: 22mm } .mh { display: flex; justify-content: space-between; align-items: center; color: #fff; padding: 1.4mm 2mm; gap: 1mm }
.mh b { font-size: calc(var(--k)*8.6pt); line-height: 1.1 } .mh span { font-size: 6.6pt; opacity: .85; white-space: nowrap } .mb { padding: 1.6mm 2mm 2mm } .mb .dots i { width: 2mm; height: 2mm } .mb .dots { gap: .6mm }
.mb small { display: block; font-size: calc(var(--k)*7.6pt); color: ${INCHIOSTRO}; font-weight: 600; margin-top: 1.2mm; line-height: 1.25 } .mb i { display: block; font-size: calc(var(--k)*7.2pt); color: #6a6f75; margin-top: .8mm; line-height: 1.28 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Le domande giuste per trovare la tua vetrata</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:6mm">La mappa</div><h2 style="margin-top:1mm">Cinque vetrate, dal vetro fisso alla vetrocamera</h2>
<div class="mps">${mappa}</div>
<p class="nota">I pallini indicano la fascia, dalla soluzione più accessibile ${pallini(1)} alla più completa ${pallini(5)}. Il prezzo dipende da misure, vetro, apertura e colore: lo prepara il tuo consulente P&amp;C dopo il sopralluogo.</p>`,
  { testa: testa("<b>Come scegliere</b>") });
}

// ---------- pagine della vetrata ----------
async function apertura(s: Sistema, n: number): Promise<string> {
  const acc = ACCENTO[s.chiave], f = FOTO[s.chiave];
  const u = await img(f.a, 1900);
  const chip = s.punti.slice(0, 4).map((p) => `<span>${T(p)}</span>`).join("");
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:160mm;background-image:url(${u});background-position:${f.apos ?? "center"}"></div>
<div class="velo" style="top:126mm;height:35mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div style="position:absolute;right:15mm;top:10mm;color:#fff;font-size:64pt;font-weight:800;line-height:.9;letter-spacing:-2px;text-shadow:0 1mm 5mm rgba(0,0,0,.45)">${n2(n)}</div>
<div class="ap-tx" style="position:absolute;left:15mm;right:15mm;top:150mm;color:#fff">
  <div style="display:flex;align-items:center;gap:4mm"><div style="font-size:9pt;letter-spacing:3.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(s.tipo)}</div>${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.28)")}</div>
  <div style="font-size:42pt;font-weight:800;line-height:1;letter-spacing:-1px;margin-top:2mm">${T(s.nome)}</div>
  <div class="serif" style="font-size:17pt;font-style:italic;margin-top:2mm;opacity:.96">${T(s.claim)}</div>
  <div class="serif" style="font-size:13.4pt;font-style:italic;line-height:1.5;margin-top:4mm;opacity:.9">${T(s.racconto)}</div>
</div>
<div class="ap-el" style="position:absolute;left:15mm;right:15mm;bottom:19mm;color:#fff">
  <div style="font-size:7.4pt;letter-spacing:1.8px;text-transform:uppercase;opacity:.72;font-weight:700;border-top:.4mm solid rgba(255,255,255,.35);padding-top:2.4mm">In breve</div>
  <div class="chips">${chip}</div>
</div>
<style>.chips { display: flex; flex-wrap: wrap; gap: 2mm; margin-top: 2.2mm } .chips span { font-size: 9pt; background: rgba(255,255,255,.14); border: .3mm solid rgba(255,255,255,.3); border-radius: 5mm; padding: 1.2mm 3.4mm }</style>`,
  { classe: "vivo", piedeChiaro: true });
}

async function scheda(s: Sistema): Promise<string> {
  const acc = ACCENTO[s.chiave], f = FOTO[s.chiave];
  const u = await img(f.b, 1500);
  const conf = s.chiave === "scintilla" || s.chiave === "brillante" ? "" :
    `<div class="sez">Configurazioni</div><div class="conf">${s.configurazioni.map((c) => `<div class="cf"><b>${T(c.nome)}</b><span>${T(c.nota)}</span></div>`).join("")}</div>`;
  return pagina(`
<div style="height:78mm;border-radius:2.6mm;background:url(${u}) ${f.bpos ?? "center"}/cover no-repeat;position:relative;overflow:hidden">
  <div style="position:absolute;left:0;right:0;bottom:0;height:34mm;background:linear-gradient(0deg,rgba(12,18,24,.8),rgba(12,18,24,0))"></div>
  <div style="position:absolute;left:6mm;bottom:5mm;right:6mm;color:#fff;display:flex;justify-content:space-between;align-items:flex-end">
    <div><div style="font-size:28pt;font-weight:800;letter-spacing:-.8px;line-height:1">${T(s.nome)}</div><div style="font-size:9pt;letter-spacing:2px;text-transform:uppercase;margin-top:1.5mm;opacity:.9">${T(s.tipo)}</div></div>
    <div style="background:rgba(255,255,255,.16);border-radius:3mm;padding:1.4mm 2.4mm">${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.35)")}</div>
  </div>
</div>
<p style="margin-top:4mm;color:#3a3f45">${T(s.descrizione)}</p>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>
${conf}`, { testa: testa(`<b>${T(s.nome)}</b>`), stile: `--acc:${acc}` });
}

async function tiles(voci: Voce[]): Promise<string> {
  const t = await Promise.all(voci.map(async (v) => `<div class="tile"><div class="ti" style="background-image:url(${await img(dettaglio(v.img!), 520)})"></div><b>${T(v.nome)}</b><span>${T(v.testo)}</span></div>`));
  return `<div class="tiles">${t.join("")}</div>`;
}

/** Aperture, chiusure e accessori (Scintilla e Brillante). */
async function dettagli(s: Sistema): Promise<string> {
  const acc = ACCENTO[s.chiave];
  return pagina(`<div class="occhiello">${T(s.nome)} · aperture e chiusure</div><h1 style="margin-top:1.5mm">Come si apre, come si chiude</h1>
<div class="sez">Pomoli, maniglie e serrature</div>${await tiles(s.aperture ?? [])}
<div class="sez">Chiusure e porte</div>${await tiles(s.chiusure ?? [])}
<div class="sez">Accessori e dettagli</div>${await tiles(s.accessori ?? [])}`, { testa: testa(`${T(s.nome)} · <b>Aperture e chiusure</b>`), stile: `--acc:${acc}` });
}

/** Configurazioni e racconto in più (Scintilla e Brillante). */
async function configurazioni(s: Sistema): Promise<string> {
  const acc = ACCENTO[s.chiave], f = FOTO[s.chiave];
  const conDisegni = s.configurazioni.some((c) => c.img);
  const conf = conDisegni
    ? `<div class="vie">${(await Promise.all(s.configurazioni.map(async (c) => `<div><div class="vi" style="background-image:url(${await img(dettaglio(c.img!), 700)})"></div><b>${T(c.nome)}</b><span>${T(c.nota)}</span></div>`))).join("")}</div>`
    : `<div class="conf">${s.configurazioni.map((c) => `<div class="cf"><b>${T(c.nome)}</b><span>${T(c.nota)}</span></div>`).join("")}</div>`;
  const ex = s.extra!;
  const fotoEx = await img(dettaglio(ex.img!), 1500), fotoC = f.c ? await img(f.c, 1100) : "";
  const css = `<style>.vie { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm } .vie .vi { height: 62mm; background: #fff center/contain no-repeat; border: .3mm solid #ece7dc; border-radius: 2mm }
.vie b { display: block; font-size: 10pt; color: ${INCHIOSTRO}; margin-top: 1.6mm; text-align: center } .vie span { display: block; font-size: 8pt; color: #5c6166; text-align: center }</style>`;
  return pagina(`${css}<div class="occhiello">${T(s.nome)} · configurazioni</div><h1 style="margin-top:1.5mm">${conDisegni ? "Da tre a sei vie, su misura" : "Ogni forma, ogni apertura"}</h1>
<div style="margin-top:4mm">${conf}</div>
<div style="display:flex;gap:4mm;margin-top:6mm;height:${conDisegni ? 120 : 160}mm">
  <div style="flex:1.55;border-radius:2.6mm;background:url(${fotoEx}) center/cover;position:relative;overflow:hidden">
    <div style="position:absolute;left:0;right:0;bottom:0;padding:5mm 6mm;background:linear-gradient(0deg,rgba(12,18,24,.88),rgba(12,18,24,.55) 70%,rgba(12,18,24,0));color:#fff">
      <div style="font-size:15pt;font-weight:800">${T(ex.nome)}</div><p style="font-size:9.4pt;margin-top:1.4mm;opacity:.92">${T(ex.testo)}</p></div>
  </div>
  ${fotoC ? `<div style="flex:1;border-radius:2.6mm;background:url(${fotoC}) ${f.cpos ?? "center"}/cover"></div>` : ""}
</div>`, { testa: testa(`${T(s.nome)} · <b>Configurazioni</b>`), stile: `--acc:${acc}` });
}

/** Com'è fatta (vetrate con vetrocamera): disegno esploso, sezioni, aperture e configurazioni. */
async function comeEFatta(s: Sistema): Promise<string> {
  const acc = ACCENTO[s.chiave], f = FOTO[s.chiave];
  const [esploso, sezioni] = await Promise.all((s.disegni ?? []).map((d) => img(dettaglio(d), 900)));
  const fotoC = f.c ? await img(f.c, 1300) : "";
  const voci = [...(s.aperture ?? []), ...(s.chiusure ?? [])].map((v) => `<div class="cf"><b>${T(v.nome)}</b><span>${T(v.testo)}</span></div>`).join("");
  return pagina(`<div class="occhiello">${T(s.nome)} · com'è fatta</div><h1 style="margin-top:1.5mm">Dentro la vetrata</h1>
<div style="display:flex;gap:4mm;margin-top:4mm;height:76mm">
  <div style="flex:1;border:.3mm solid #ece7dc;border-radius:2mm;background:#fff url(${esploso}) center/contain no-repeat;background-origin:content-box;padding:3mm"></div>
  <div style="flex:1;border:.3mm solid #ece7dc;border-radius:2mm;background:#fff url(${sezioni}) center/contain no-repeat;background-origin:content-box;padding:3mm"></div>
</div>
<p class="nota">Disegni indicativi, misure in millimetri.</p>
<div class="sez">Maniglie e serrature</div><div class="conf">${voci}</div>
<div class="sez">Configurazioni</div><div class="conf">${s.configurazioni.map((c) => `<div class="cf"><b>${T(c.nome)}</b><span>${T(c.nota)}</span></div>`).join("")}</div>
${fotoC ? `<div style="margin-top:5mm;height:66mm;border-radius:2.6mm;background:url(${fotoC}) ${f.cpos ?? "center"}/cover"></div>` : ""}`,
  { testa: testa(`${T(s.nome)} · <b>Com'è fatta</b>`), stile: `--acc:${acc}` });
}

// ---------- pagine comuni ----------
const VETRI_SW = [
  "linear-gradient(135deg,rgba(215,236,240,.95),rgba(170,210,218,.8) 50%,rgba(225,242,245,.95))",
  "linear-gradient(135deg,rgba(205,228,232,.95),rgba(160,200,208,.85)),repeating-linear-gradient(0deg,transparent 0 6mm,rgba(255,255,255,.4) 6mm 6.6mm)",
  "linear-gradient(90deg,#b9d6dc 0 42%,#eef6f7 42% 58%,#b9d6dc 58%)",
  "linear-gradient(135deg,#f6fbfc,#e1eef0)",
  "linear-gradient(135deg,#6d7a7f,#3e4a50)",
  "radial-gradient(circle,rgba(255,255,255,.6) .3mm,transparent .4mm) 0 0/1.2mm 1.2mm,linear-gradient(135deg,#e7ebec,#cfd6d8)",
];
function vetri(): string {
  const voci = C.vetri.map((v, i) => `<div class="vt"><div class="sw" style="background:${VETRI_SW[i % VETRI_SW.length]}"></div><div><b>${T(v.nome)}</b><p>${T(v.testo)}</p></div></div>`).join("");
  const css = `<style>.vts { display: grid; grid-template-columns: 1fr; gap: calc(var(--k)*3.4mm); margin-top: 5mm } .vt { display: flex; gap: 5mm; background: ${CREMA}; border-radius: 2.4mm; overflow: hidden }
.vt .sw { flex: none; width: 40mm; min-height: 27mm; box-shadow: inset -1mm 0 2mm rgba(0,0,0,.06) } .vt > div:last-child { padding: calc(var(--k)*3mm) 4mm calc(var(--k)*3mm) 0 }
.vt b { font-size: calc(var(--k)*11.6pt); color: ${INCHIOSTRO} } .vt p { font-size: calc(var(--k)*9.1pt); margin-top: .8mm; color: #4a4f55; line-height: 1.42 }</style>`;
  return pagina(`${css}<div class="occhiello">Vetri</div><h1 style="margin-top:1.5mm">Il vetro giusto per ogni lato della casa</h1>
<p style="margin-top:3mm;color:#4a4f55">Ogni vetrata nasce con il suo vetro di serie; a richiesta lo si cambia per avere più luce, più ombra o più riservatezza. Tutti i vetri sono di sicurezza.</p>
<div class="vts">${voci}</div>
<p class="nota">Le campiture sono indicative. Non tutti i vetri sono disponibili per ogni vetrata: il consulente ti indica quelli possibili.</p>`, { testa: testa("<b>Vetri</b>") });
}

function finiture(): string {
  const gruppo = (titolo: string, lista: Colore[], nota = "") => `<div class="fg"><div class="sez" style="--acc:${ARANCIO_SCURO}">${titolo}</div><div class="pcs">${lista.map((c) => `<div class="pc"><i style="background:${esc(c.hex)}"></i><span>${T(c.nome)}</span></div>`).join("")}</div>${nota}</div>`;
  const css = `<style>.pcs { display: flex; flex-wrap: wrap; gap: 5mm 6mm } .pc { text-align: center; width: 24mm }
.pc i { display: block; width: 18mm; height: 18mm; border-radius: 50%; margin: 0 auto; box-shadow: inset 0 -2mm 4mm rgba(0,0,0,.18), inset 0 1.5mm 3mm rgba(255,255,255,.45), 0 1.2mm 3mm rgba(0,0,0,.15); border: .3mm solid rgba(0,0,0,.08) }
.pc span { display: block; font-size: 8.4pt; font-weight: 600; color: ${INCHIOSTRO}; margin-top: 2mm; line-height: 1.25 }</style>`;
  return pagina(`${css}<div class="occhiello">Finiture e colori</div><h1 style="margin-top:1.5mm">Profili nel colore dei tuoi serramenti</h1>
<p style="margin-top:3mm;color:#4a4f55">Guide, profili e accessori in alluminio si verniciano a polvere o si anodizzano. Il bianco è di serie; accanto, i colori più scelti e tutta la gamma RAL.</p>
${gruppo("Colori più scelti", C.finiture.standard)}
${gruppo("Ruvidi e opachi", C.finiture.opachi)}
${gruppo("Anodizzati", C.finiture.anodizzati)}
${gruppo("Effetto legno", C.finiture.legno)}
<div class="box" style="margin-top:7mm;--acc:${ARANCIO_SCURO}"><h4>Da sapere</h4><p>Scintilla e Brillante si fanno in tutta la gamma RAL, anodizzati ed effetto legno; il Fisso nei colori lucidi e soft di serie e in Corten; Solco Pro Cam e Book Pro Cam in bianco 9016 e argento satinato, Solco anche in grigio micaceo. I colori fuori serie possono avere un sovrapprezzo. Le pastiglie stampate sono indicative: fa fede la mazzetta colori.</p></div>`,
  { testa: testa("<b>Finiture e colori</b>") });
}

async function porte(): Promise<string> {
  const voci = await Promise.all(C.porte.map(async (p) => `<div class="pt"><div class="pi" style="background-image:url(${await img(dettaglio(p.img), 900)})"></div><div class="px"><h2>${T(p.nome)}</h2><p>${T(p.testo)}</p><ul class="punti" style="grid-template-columns:1fr;margin-top:2.4mm">${p.dati.map((d) => `<li>${T(d)}</li>`).join("")}</ul></div></div>`));
  const css = `<style>.pt { display: flex; gap: 6mm; margin-top: 6mm; padding-bottom: 6mm; border-bottom: .3mm solid #ece7dc } .pt:last-child { border-bottom: 0 }
.pi { flex: none; width: 70mm; height: 82mm; border-radius: 2.4mm; background: #f4f5f5 center/cover no-repeat } .px { flex: 1 } .px p { margin-top: 2mm; color: #3a3f45; font-size: 9.8pt }</style>`;
  return pagina(`${css}<div class="occhiello">Porte a vetro</div><h1 style="margin-top:1.5mm">La porta dentro la vetrata</h1>
<p style="margin-top:3mm;color:#4a4f55">Quando la vetrata chiude un ingresso, accanto alle ante si monta una porta a battente vera: si apre e si chiude come quella di casa, senza spostare tutta la vetrata.</p>
${voci.join("")}`, { testa: testa("<b>Porte a vetro</b>"), stile: `--acc:${ARANCIO_SCURO}` });
}

async function ricambi(): Promise<string> {
  const foto = await img(`${D}/scintilla-veranda.jpg`, 1400);
  const voci = C.ricambi.map((r) => `<div class="cf"><b>${T(r.nome)}</b><span>${T(r.testo)}</span></div>`).join("");
  const man = C.manutenzione.map((m) => `<li>${T(m)}</li>`).join("");
  return pagina(`<div class="occhiello">Ricambi e manutenzione</div><h1 style="margin-top:1.5mm">Bella oggi, bella fra vent'anni</h1>
<p style="margin-top:3mm;color:#4a4f55">Una vetrata panoramica chiede poche attenzioni. Se una guarnizione si consuma o un vetro si rompe, non si cambia la vetrata: si sostituisce il pezzo.</p>
<div class="sez">Ricambi sempre disponibili</div><div class="conf" style="grid-template-columns:1fr 1fr">${voci}</div>
<div class="sez">Quattro gesti di manutenzione</div><ul class="punti" style="grid-template-columns:1fr">${man}</ul>
<div style="margin-top:6mm;height:82mm;border-radius:2.6mm;background:url(${foto}) center/cover;position:relative;overflow:hidden">
  <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(14,20,28,.82),rgba(14,20,28,.2) 70%)"></div>
  <div class="serif" style="position:absolute;left:7mm;bottom:8mm;max-width:105mm;color:#fff;font-size:15.5pt;font-style:italic;line-height:1.32">Dopo la posa restiamo il tuo riferimento: assistenza, ricambi e regolazioni le fa la stessa squadra che ha montato la vetrata.</div>
</div>`, { testa: testa("<b>Ricambi e manutenzione</b>"), stile: `--acc:${ARANCIO_SCURO}` });
}

function confronto(): string {
  const righe = SISTEMI.map((s) => {
    const c = s.confronto;
    return `<tr><td><span class="mat" style="background:${ACCENTO[s.chiave]}"></span><b>${T(s.nome)}</b><br>${pallini(s.fascia, ACCENTO[s.chiave])}</td><td>${T(c.apertura)}</td><td>${T(c.vetro)}</td><td>${T(c.altezza)}</td><td>${T(c.isolamento)}</td><td>${T(c.ideale)}</td></tr>`;
  }).join("");
  const css = `<style>table.cnf th { background: ${INCHIOSTRO}; color: #fff; font-size: 8pt; text-align: left; padding: 2.4mm 2.4mm; font-weight: 600 }
table.cnf td { font-size: 9pt; padding: 3.4mm 2.4mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.3 } table.cnf tr:nth-child(even) td { background: #fcfbf8 }
table.cnf td b { color: ${INCHIOSTRO}; font-size: 10pt } table.cnf .dots i { width: 1.8mm; height: 1.8mm } table.cnf .dots { gap: .6mm; margin-top: 1mm }
.mat { display: inline-block; width: 2.6mm; height: 2.6mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }</style>`;
  const usi = SISTEMI.map((s) => `<div class="cf" style="border-color:${ACCENTO[s.chiave]}"><b>${T(s.nome)}</b><span>${T(s.ideale)}</span></div>`).join("");
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Le cinque vetrate, una accanto all'altra</h1>
<table class="cnf" style="margin-top:5mm"><tr><th style="width:32mm">Vetrata</th><th>Apertura</th><th>Vetro</th><th>Altezza max</th><th>Isolamento</th><th>Ideale per</th></tr>${righe}</table>
<div class="sez" style="--acc:${ARANCIO_SCURO}">In una riga</div><div class="conf" style="grid-template-columns:repeat(5,1fr)">${usi}</div>
<div class="box" style="margin-top:7mm;--acc:${ARANCIO_SCURO}"><h4>Riparo o isolamento?</h4><p>Le vetrate a vetro singolo (Fisso, Scintilla, Brillante) proteggono da vento, pioggia, polvere e rumore e allungano la stagione all'aperto. Le vetrate con vetrocamera (Solco Pro Cam, Book Pro Cam) trattengono anche il calore: sono la scelta per uno spazio da abitare d'inverno.</p></div>
<p class="nota">Misure e prestazioni dipendono da dimensioni, numero di ante e posa: il consulente verifica la fattibilità durante il sopralluogo.</p>`,
  { testa: testa("<b>A confronto</b>") });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle vetrate, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di vetro, apertura e colore, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: la conferma d'ordine fa fede.</p></div>`,
  { testa: testa("<b>Glossario</b>") });
}

async function retro(): Promise<string> {
  const foto = await img(`${D}/finale.jpg`, 1800);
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
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo vetrate panoramiche, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
const conDettagli = (s: Sistema) => !!s.aperture?.length && !s.disegni?.length;
const pagineDi = (s: Sistema) => 2 + (conDettagli(s) ? 2 : s.disegni?.length ? 1 : 0);

async function main() {
  const pag: Record<string, number> = {};
  let p = 4;
  for (const s of SISTEMI) { pag[s.chiave] = p; p += pagineDi(s); }
  for (const k of ["vetri", "finiture", "porte", "ricambi", "confronto", "glossario"]) pag[k] = p++;
  const totale = p; // + retro

  const html: string[] = [await copertina(), await manifesto(pag), await scegliere(pag)];
  let i = 0;
  for (const s of SISTEMI) {
    html.push(await apertura(s, ++i), await scheda(s));
    if (conDettagli(s)) html.push(await dettagli(s), await configurazioni(s));
    else if (s.disegni?.length) html.push(await comeEFatta(s));
  }
  html.push(vetri(), finiture(), await porte(), await ricambi(), confronto(), glossario(), await retro());
  if (numero !== totale) throw new Error(`numerazione: ${numero} pagine, attese ${totale}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo vetrate panoramiche P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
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
      const troppo = () => corpo.scrollHeight > corpo.clientHeight + 1;
      let k = 1;
      while (troppo() && k > 0.8) { k = Math.round((k - 0.02) * 100) / 100; pg.style.setProperty("--k", String(k)); }
      if (k < 1) note.push("pagina " + (i + 1) + ": testo al " + Math.round(k * 100) + "%" + (troppo() ? " (ANCORA TROPPO LUNGO)" : ""));
    });
    return note;
  })()`);
  ritocchi.forEach((r) => console.log(r));
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(cartella, { recursive: true });
  const file = path.join(radice, "public", FILE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
main();
