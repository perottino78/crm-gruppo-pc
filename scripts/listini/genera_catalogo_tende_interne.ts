// Genera il «Catalogo tende interne P&C» unico (Ugo 18/12/2026: «procediamo con le tende interne, Eclypser, Fox Garden, a rullo e catena ecc»): le linee
// del listino in ordine di prezzo d'ingresso. Tende a rullo (Rullo XS, Rullo a catena, Look In, Rullo con cassonetto) e tende plissé (Eclypser sul vetro,
// Fox Garden per lucernari); poi i tessuti a rullo con i campioni colore veri (oscuranti, filtranti, screen), i tessuti e i colori delle plissé, comandi,
// montaggio e misure, il servizio di cambio tessuto, confronto, glossario e pagina finale. Nessun prezzo e nessun nome del fornitore o di marchi di terzi
// (i due microforati e il tecnico da esterno si chiamano Screen 99, Screen 92 e Screen Tec).
// Uso: npx tsx scripts/listini/genera_catalogo_tende_interne.ts [testi.json]   (di serie scripts/listini/catalogo-tende-interne-testi.json: per cambiare
// un testo si modifica quel file e si rilancia; serve Playwright, pdftoppm e sharp). Foto, disegni e campioni in public/immagini/catalogo-tende-interne/
// (dai siti dei fornitori indicati da Ugo, senza scritte né marchi; i campioni ritagliati dalle schede dei tessuti).
// Esce in public/cataloghi/catalogo-tende-interne/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";
import { DISEGNI } from "./tende-interne-disegni";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-tende-interne";
export const FILE_CATALOGO_TENDE_INTERNE = `/cataloghi/${SLUG}/Catalogo-tende-interne-PC.pdf`;

// ---------- contenuti ----------
type Colore = { nome: string; hex: string };
type Sistema = {
  chiave: string; gruppo: string; nome: string; fascia: number; claim: string; descrizione: string; punti: string[]; dati: [string, string][];
  versioni: { nome: string; nota: string; foto?: string }[]; foto: string; dettagli?: [string, string][];
  confronto: { montaggio: string; comando: string; misure: string; ideale: string };
};
type Tessuto = { chiave: string; nome: string; tipo: string; testo: string; dati: string; sistemi: string[]; colori: { colore: string; file: string }[] };
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  gruppi: { chiave: string; nome: string; titolo: string; racconto: string; intro: string }[];
  sistemi: Sistema[];
  luce: { nome: string; testo: string; chiave: string }[];
  tessuti: Tessuto[];
  plisse: { nome: string; testo: string; colori: Colore[] }[];
  profiliPlisse: { nome: string; colori: Colore[] }[];
  comandi: { nome: string; testo: string }[];
  coloriRullo: Colore[];
  montaggio: { nome: string; testo: string; file: string }[];
  misure: string[];
  cambioTessuto: { titolo: string; testo: string; passi: string[] };
  glossario: { termine: string; spiegazione: string }[];
  chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-tende-interne-testi.json", "utf8"));

/** Ordine fisso: prezzo d'ingresso (finestra 100 × 150 cm). */
const ORDINE: [string, string[]][] = [["rullo", ["xs", "catena", "lookin", "cassonetto"]], ["plisse", ["eclypser", "foxgarden"]]];
const SIS = (k: string) => C.sistemi.find((s) => s.chiave === k)!;
const GRUPPI = ORDINE.map(([g, ss]) => ({ g: C.gruppi.find((x) => x.chiave === g)!, sistemi: ss.map(SIS) }));
const SISTEMI_RULLO = ["XS", "Catena", "Cassonetto", "Look In"];

// ---------- colori: palette P&C con una tinta d'accento per gruppo ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = { rullo: "#4f6b5c", plisse: "#7a5a73", oscurante: "#2f3a46", filtrante: "#b0773a", screen: "#4c6e82" };

// ---------- immagini ----------
const CI = "immagini/catalogo-tende-interne";
const cache = new Map<string, string>();
async function img(rel: string, lato = 1600, q = 74): Promise<string> {
  const k = `${rel}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", rel.startsWith("immagini/") ? rel : `${CI}/${rel}`)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: q, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
/** Disegno su fondo chiaro (multiply toglie il bianco). */
const disegno = async (f: string, lato: number, fondo = "#f4f1ea", pad = 4) =>
  `background:${fondo} url(${await img(f, lato)}) center/contain no-repeat;background-blend-mode:multiply;background-origin:content-box;padding:${pad}mm`;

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
const testa = (s: string) => `Catalogo tende interne P&amp;C · ${s}`;
const pastiglia = (c: Colore, d = 13) => `<div class="pc"><i style="width:${d}mm;height:${d}mm;background:${esc(c.hex)}"></i><span>${T(c.nome)}</span></div>`;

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
table.dati th { width: 30%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.4pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 8.6pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #ebe7df; line-height: 1.32 }
.punti { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*1.6mm) 5mm }
.punti li { font-size: calc(var(--k) * 9pt); line-height: 1.36; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm }
.box h4 { font-size: calc(var(--k) * 8.8pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.4pt); line-height: 1.4 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(36mm, 1fr)); gap: 2.4mm }
.ver { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*1.8mm) 2.8mm }
.ver b { display: block; font-size: calc(var(--k) * 8.8pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8pt); color: #5c6166; line-height: 1.32 }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }
.det { display: grid; grid-template-columns: repeat(6, 1fr); gap: 2.4mm }
.det div { text-align: center } .det i { display: block; height: calc(var(--k)*24mm); border-radius: 1.8mm }
.det span { display: block; font-size: calc(var(--k)*7.2pt); color: #4a4f55; margin-top: 1mm; line-height: 1.2 }
.pc { text-align: center } .pc i { display: block; border-radius: 50%; margin: 0 auto; box-shadow: inset 0 -1.6mm 3mm rgba(0,0,0,.16), inset 0 1.2mm 2.4mm rgba(255,255,255,.45), 0 .8mm 2mm rgba(0,0,0,.14); border: .3mm solid rgba(0,0,0,.08) }
.pc span { display: block; font-size: 7.4pt; font-weight: 600; color: ${INCHIOSTRO}; margin-top: 1.4mm; line-height: 1.2 }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const foto = await img("copertina.jpg", 2000, 80);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:62% center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.7) 0%,rgba(14,20,28,.3) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.9) 0%,rgba(12,18,24,.55) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.85);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">A rullo · Plissé · Catalogo</div>
  <div style="font-size:54pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:160mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifesto(pag: Record<string, number>): Promise<string> {
  const foto = await img("plisse-finestra.jpg", 1600);
  const voci: [string, string, string, string][] = [
    ...GRUPPI.flatMap(({ g, sistemi }) => sistemi.map((s) => [s.foto, s.nome, `${g.nome} · ${s.claim}`, s.chiave] as [string, string, string, string])),
    ["tessuti-ventaglio.jpg", "I tessuti", "Oscuranti, filtranti e screen con i colori veri", "tessuti"],
    ["x-li-fermacatenella.jpg", "Comandi e colori", "Catena, molla, catenella, motore e colori", "comandi"],
    ["laboratorio.jpg", "Montaggio e cambio tessuto", "Misure, posa e tessuto nuovo sul tuo rullo", "servizi"],
    ["x-cover-43.jpg", "Confronto e glossario", "Tutte le tende e tutti i tessuti a colpo d'occhio", "confronto"],
  ];
  const righe = (await Promise.all(voci.map(async ([f, n, s, k], i) => {
    const dis = f.startsWith("d-") || f.startsWith("x-");
    const st = dis ? await disegno(f, 360, "#f1eee7", 0.6) : `background:url(${await img(f, 420)}) center/cover`;
    return `<div class="iv"><div class="th" style="${st}"></div><div class="tx"><span class="n">${n2(i + 1)}</span><b>${T(n)}</b><small>${T(s)}</small></div><span class="p">${pag[k]}</span></div>`;
  }))).join("");
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: 1mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 19mm; height: 11mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1 } .iv .n { font-weight: 800; font-size: 9.5pt; margin-right: 2mm; color: ${ARANCIO_SCURO} } .iv b { font-size: 10.4pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.6pt; color: #8a8f95; font-style: italic; margin-top: .3mm }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt }</style>`;
  return pagina(`${css}
<div class="foto" style="height:110mm;background-image:url(${foto});background-position:center 40%;background-size:135%;background-position:85% 40%"></div>
<div class="velo" style="top:66mm;height:45mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:88mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:30pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:12.4pt;line-height:1.46;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:4.5mm">In questo catalogo · dalla più semplice alla più evoluta</div>
  <div style="margin-top:1mm">${righe}</div>
</div>`, { classe: "vivo" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.domanda)}</b><p>${T(q.risposta)}</p></div></div>`).join("");
  const mappa = GRUPPI.flatMap(({ g, sistemi }) => sistemi.map((s) => `<div class="mp" style="border-color:${ACCENTO[g.chiave]}"><div class="mh" style="background:${ACCENTO[g.chiave]}"><b>${T(s.nome)}</b><span>pag. ${pag[s.chiave]}</span></div>
<div class="ms"><span>${T(g.nome)}</span>${pallini(s.fascia, ACCENTO[g.chiave])}</div><div class="mi">${T(s.confronto.montaggio)} · ${T(s.confronto.misure)}<br><i>${T(s.confronto.ideale)}</i></div></div>`)).join("");
  const luce = C.luce.map((l) => `<div class="lc" style="--acc:${ACCENTO[l.chiave]}"><b>${T(l.nome)}</b><span>${T(l.testo)}</span></div>`).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.2mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .6mm } .qa p { font-size: calc(var(--k)*8.4pt); line-height: 1.38; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm }
.mps { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2.4mm; margin-top: 3mm } .mp { border: .35mm solid; border-radius: 2mm; overflow: hidden }
.mh { display: flex; justify-content: space-between; align-items: center; color: #fff; padding: 1.4mm 2.6mm } .mh b { font-size: calc(var(--k)*9.6pt) } .mh span { font-size: 7.2pt; opacity: .85 }
.ms { padding: 1.4mm 2.6mm 0; display: flex; justify-content: space-between; align-items: center; font-size: 7.6pt; color: #6a6f75; font-weight: 600 } .ms .dots i { width: 1.9mm; height: 1.9mm } .ms .dots { gap: .6mm }
.mi { padding: 1mm 2.6mm 1.8mm; font-size: calc(var(--k)*7.8pt); color: #3a3f45; line-height: 1.32 } .mi i { color: #7a7f85 }
.lcs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2.4mm; margin-top: 3mm } .lc { border-top: 1.4mm solid var(--acc); background: #f6f4ef; border-radius: 0 0 2mm 2mm; padding: 2mm 2.8mm }
.lc b { display: block; color: var(--acc); font-size: calc(var(--k)*10pt) } .lc span { font-size: calc(var(--k)*8pt); color: #4a4f55; line-height: 1.35 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare la tua tenda</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:5mm">Prima di tutto, la luce</div><div class="lcs">${luce}</div>
<div class="occhiello" style="margin-top:5mm">La mappa</div><h2 style="margin-top:1mm">Sei sistemi, una tenda per ogni finestra</h2>
<div class="mps">${mappa}</div>
<p class="nota">I pallini indicano la fascia, dalla soluzione più accessibile ${pallini(1)} alla più completa ${pallini(5)}. Il prezzo dipende da misure, tessuto e comando: lo prepara il tuo consulente P&amp;C.</p>`,
  { testa: testa("<b>Come scegliere</b>") });
}

async function apertura(chiave: string, n: number, foto: string, pos: string): Promise<string> {
  const { g, sistemi } = GRUPPI.find((x) => x.g.chiave === chiave)!;
  const acc = ACCENTO[chiave];
  const u = await img(foto, 1800);
  const elenco = sistemi.map((s) => `<div class="as"><b>${T(s.nome)}</b>${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.28)")}</div>`).join("");
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:150mm;background-image:url(${u});background-position:${pos}"></div>
<div class="velo" style="top:118mm;height:33mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div style="position:absolute;right:15mm;top:10mm;color:#fff;font-size:64pt;font-weight:800;line-height:.9;letter-spacing:-2px;text-shadow:0 1mm 5mm rgba(0,0,0,.45)">${n2(n)}</div>
<div class="ap-tx" style="position:absolute;left:15mm;right:15mm;top:142mm;color:#fff">
  <div style="font-size:9pt;letter-spacing:3.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(g.nome)}</div>
  <div style="font-size:36pt;font-weight:800;line-height:1.02;letter-spacing:-1px;margin-top:2mm">${T(g.titolo)}</div>
  <div class="serif" style="font-size:14.5pt;font-style:italic;line-height:1.46;margin-top:4.5mm;opacity:.96">${T(g.racconto)}</div>
  <div style="font-size:9.8pt;line-height:1.5;margin-top:3.5mm;opacity:.85;max-width:172mm">${T(g.intro)}</div>
</div>
<div class="ap-el" style="position:absolute;left:15mm;right:15mm;bottom:19mm;color:#fff">
  <div style="font-size:7.4pt;letter-spacing:1.8px;text-transform:uppercase;opacity:.72;font-weight:700;border-top:.4mm solid rgba(255,255,255,.35);padding-top:2.4mm">In questa sezione</div>
  <div style="display:flex;flex-wrap:wrap;gap:2mm 8mm;margin-top:2mm">${elenco}</div>
</div>
<style>.as { display: flex; align-items: center; gap: 2mm } .as b { font-size: 12pt } .as .dots i { width: 2.2mm; height: 2.2mm } .as .dots { gap: .8mm }</style>`, { classe: "vivo", piedeChiaro: true });
}

/** Pagina di un sistema a rullo: disegno grande a sinistra, racconto a destra, dettagli costruttivi, dati e versioni. */
async function sistemaRullo(s: Sistema): Promise<string> {
  const acc = ACCENTO.rullo;
  const det = s.dettagli ? `<div class="sez">Com'è fatta</div><div class="det">${(await Promise.all(s.dettagli.map(async ([f, d]) => `<div><i style="${await disegno(f, 420, "#f4f1ea", 0.5)}"></i><span>${T(d)}</span></div>`))).join("")}</div>` : "";
  const tess = C.tessuti.filter((t) => t.sistemi.includes(SISTEMA_TESSUTI[s.chiave])).map((t) => t.nome);
  return pagina(`
<div style="display:flex;gap:6mm;align-items:stretch">
  <div style="flex:none;width:72mm;height:86mm;border-radius:2.6mm;${await disegno(s.foto, 900, "#eef0ec", 3)}"></div>
  <div style="flex:1;min-width:0">
    <div class="occhiello">Tende a rullo</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1mm"><div style="font-size:calc(var(--k)*28pt);font-weight:800;letter-spacing:-.8px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:calc(var(--k)*14pt);font-style:italic;color:#4a4f55;margin-top:1.4mm">${T(s.claim)}</div>
    <p style="margin-top:2.6mm;font-size:calc(var(--k)*9.6pt);color:#3a3f45">${T(s.descrizione)}</p>
  </div>
</div>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
${det}
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>
<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div>
<p class="nota"><b>Tessuti disponibili:</b> ${tess.map(T).join(" · ")}.</p>`,
  { testa: testa(`Tende a rullo · <b>${T(s.nome)}</b>`), stile: `--acc:${acc}` });
}
const SISTEMA_TESSUTI: Record<string, string> = { xs: "XS", catena: "Catena", lookin: "Look In", cassonetto: "Cassonetto" };

async function eclypser(): Promise<string> {
  const s = SIS("eclypser"), acc = ACCENTO.plisse;
  const foto = await img(s.foto, 1200);
  const ver = (await Promise.all(s.versioni.map(async (v) => `<div class="vf"><i style="background:url(${await img(v.foto!, 700)}) center/cover"></i><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`))).join("");
  const css = `<style>.vfs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3mm } .vf i { display: block; height: calc(var(--k)*40mm); border-radius: 2mm } .vf b { display: block; font-size: calc(var(--k)*10pt); color: ${INCHIOSTRO}; margin-top: 1.4mm } .vf span { font-size: calc(var(--k)*8.2pt); color: #5c6166; line-height: 1.32 }</style>`;
  return pagina(`${css}
<div style="display:flex;gap:6mm;align-items:stretch">
  <div style="flex:none;width:62mm;height:98mm;border-radius:2.6mm;background:url(${foto}) center 30%/cover"></div>
  <div style="flex:1;min-width:0">
    <div class="occhiello">Tende plissé · sul vetro</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1mm"><div style="font-size:calc(var(--k)*30pt);font-weight:800;letter-spacing:-.8px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:calc(var(--k)*14pt);font-style:italic;color:#4a4f55;margin-top:1.4mm">${T(s.claim)}</div>
    <p style="margin-top:2.6mm;font-size:calc(var(--k)*9.6pt);color:#3a3f45">${T(s.descrizione)}</p>
    <ul class="punti" style="margin-top:3mm">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
  </div>
</div>
<div class="sez">Tre versioni</div><div class="vfs">${ver}</div>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>
<p class="nota">La tenda si applica solo su vetro e la garanzia vale per l'installazione su vetro. Si realizza nelle misure della griglia di listino; misure e fattibilità le verifica il consulente al rilievo.</p>`,
  { testa: testa("Tende plissé · <b>Eclypser</b>"), stile: `--acc:${acc}` });
}

async function galleriaPlisse(): Promise<string> {
  const acc = ACCENTO.plisse;
  const [a, b, c, d] = await Promise.all(["plisse-finestra.jpg", "ecl-scorrevole.jpg", "ecl-colori.jpg", "ecl-laterale.jpg"].map((f) => img(f, 1300)));
  return pagina(`
<div style="display:grid;grid-template-columns:1.25fr 1fr;grid-template-rows:104mm 92mm;gap:3mm">
  <div style="grid-row:span 2;border-radius:2.6mm;background:url(${a}) center/cover"></div>
  <div style="border-radius:2.6mm;background:url(${b}) center/cover"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm"><div style="border-radius:2.6mm;background:url(${c}) center/cover"></div><div style="border-radius:2.6mm;background:url(${d}) center/cover"></div></div>
</div>
<div style="display:flex;gap:8mm;margin-top:5mm;align-items:flex-start">
  <div style="flex:1"><div class="occhiello">Eclypser in casa</div><div class="serif" style="font-size:20pt;font-style:italic;line-height:1.15;color:${INCHIOSTRO};margin-top:1mm">Si ferma dove vuoi: in alto, in basso, a metà</div></div>
  <p style="flex:1.2;font-size:9.6pt;color:#4a4f55">Sulle finestre a battente, sui vasistas e sugli scorrevoli: la plissé resta sul vetro e si muove con l'anta. Puoi chiudere solo la parte bassa e lasciare entrare il cielo, oppure fare buio pieno con il tessuto a nido d'ape.</p>
</div>`, { testa: testa("Tende plissé · <b>Eclypser in casa</b>"), stile: `--acc:${acc}` });
}

async function foxGarden(): Promise<string> {
  const s = SIS("foxgarden"), acc = ACCENTO.plisse;
  return pagina(`
<div style="height:92mm;border-radius:2.6mm;${await disegno(s.foto, 1300, "#eceef0", 2)};position:relative">
  <div style="position:absolute;left:6mm;bottom:5mm;background:rgba(255,255,255,.92);border-radius:2mm;padding:3mm 4mm;max-width:90mm">
    <div class="occhiello">Tende plissé · lucernari</div>
    <div style="display:flex;gap:4mm;align-items:center;margin-top:.8mm"><div style="font-size:28pt;font-weight:800;letter-spacing:-.8px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:13pt;font-style:italic;color:#4a4f55;margin-top:1mm">${T(s.claim)}</div>
  </div>
</div>
<p style="margin-top:4mm;font-size:calc(var(--k)*9.8pt);color:#3a3f45">${T(s.descrizione)}</p>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>
<p class="nota">Le misure si prendono sul vano del lucernario e le verifica il consulente al rilievo. La tenda non garantisce l'oscuramento totale.</p>`,
  { testa: testa("Tende plissé · <b>Fox Garden</b>"), stile: `--acc:${acc}` });
}

function tessutiPlisse(): string {
  const acc = ACCENTO.plisse;
  const righe = C.plisse.map((t) => `<div class="tp"><div class="tpx"><b>${T(t.nome)}</b><span>${T(t.testo)}</span></div><div class="tpc">${t.colori.map((c) => pastiglia(c, 9)).join("")}</div></div>`).join("");
  const prof = C.profiliPlisse.map((g) => `<div class="pg"><b>${T(g.nome)}</b><div class="tpc">${g.colori.map((c) => pastiglia(c, 9)).join("")}</div></div>`).join("");
  const css = `<style>.tp { display: flex; gap: 5mm; align-items: center; padding: calc(var(--k)*2mm) 0; border-bottom: .3mm solid #ece7dc } .tpx { flex: none; width: 50mm } .tpx b { display: block; font-size: calc(var(--k)*11.4pt); color: ${INCHIOSTRO} } .tpx span { font-size: calc(var(--k)*8.3pt); color: #5c6166; line-height: 1.35 }
.tpc { flex: 1; display: flex; flex-wrap: wrap; gap: 2.4mm 3.2mm } .tpc { gap: 2mm 1.6mm } .tpc .pc { width: 13.6mm } .tpc .pc span { font-size: 6.8pt } .pg { margin-top: 2.6mm } .pg b { display: block; font-size: 9pt; color: var(--acc); margin-bottom: 1.4mm; text-transform: uppercase; letter-spacing: 1px }</style>`;
  return pagina(`${css}<div class="occhiello">Tessuti e colori delle plissé</div><h1 style="margin-top:1.5mm">Pieghe che oscurano, pieghe che filtrano</h1>
<div style="margin-top:3mm">${righe}</div>
<div class="sez">Colori dei profili</div>${prof}
<p class="nota">Oltre a questi: Michelangelo (verde, marrone, grigio) e altre tinte effetto legno; la motorizzata Fox Garden in bianco, avorio, marrone, grigio o argento. Le pastiglie stampate sono indicative: fa fede il campionario.</p>`,
  { testa: testa("<b>Tessuti plissé</b>"), stile: `--acc:${acc}` });
}

async function luce(): Promise<string> {
  const fan = await img("tessuti-ventaglio.jpg", 1400);
  const voci = C.luce.map((l, i) => `<div class="lv" style="--acc:${ACCENTO[l.chiave]}"><div class="lg" style="background:${["linear-gradient(90deg,#1c232b,#2f3a46)", "linear-gradient(90deg,#f3e3c4,#c99a5e)", "linear-gradient(90deg,#d8e3ea,#4c6e82)"][i]}"></div><div><b>${T(l.nome)}</b><p>${T(l.testo)}</p></div></div>`).join("");
  const conta = (tipo: string) => C.tessuti.filter((t) => t.tipo === tipo);
  const totColori = C.tessuti.reduce((n, t) => n + t.colori.length, 0);
  const css = `<style>.lv { display: flex; gap: 5mm; align-items: center; padding: 3mm 0; border-bottom: .3mm solid #ece7dc } .lv .lg { flex: none; width: 34mm; height: 20mm; border-radius: 2mm } .lv b { font-size: 13pt; color: var(--acc) } .lv p { font-size: 9.4pt; color: #4a4f55; margin-top: .6mm } .lv small { display: none }
.nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-top: 5mm } .nums div { background: ${CREMA}; border-radius: 2mm; padding: 3mm 4mm } .nums b { display: block; font-size: 26pt; font-weight: 800; color: ${ARANCIO_SCURO}; line-height: 1 } .nums span { font-size: 8.6pt; color: #4a4f55 }</style>`;
  return pagina(`${css}
<div style="height:104mm;border-radius:2.6mm;background:url(${fan}) center 40%/cover;position:relative">
  <div style="position:absolute;left:0;right:0;bottom:0;height:46mm;border-radius:0 0 2.6mm 2.6mm;background:linear-gradient(0deg,rgba(12,18,24,.85),rgba(12,18,24,0))"></div>
  <div style="position:absolute;left:6mm;bottom:5mm;color:#fff"><div class="occhiello" style="color:${ARANCIO}">I tessuti delle tende a rullo</div><div style="font-size:28pt;font-weight:800;letter-spacing:-.6px;line-height:1.05;margin-top:1mm">Tre modi di vestire la luce</div></div>
</div>
<div style="margin-top:3mm">${voci}</div>
<div class="nums"><div><b>${C.tessuti.length}</b><span>tessuti da interno</span></div><div><b>${totColori}</b><span>colori, dai neutri ai più vivaci</span></div><div><b>${conta("oscurante").length}·${conta("filtrante").length}·${conta("screen").length}</b><span>oscuranti, filtranti e screen; quasi tutti ignifughi, adatti anche a uffici e negozi</span></div></div>
<p class="nota">Nelle pagine che seguono, per ogni tessuto: composizione e dati, i sistemi su cui si monta e i campioni dei colori. Fa fede il campionario che ti porta il consulente.</p>`,
  { testa: testa("<b>Tessuti a rullo</b>") });
}

async function famigliaTessuti(tipo: string, titolo: string, sottotitolo: string): Promise<string> {
  const acc = ACCENTO[tipo];
  const lista = C.tessuti.filter((t) => t.tipo === tipo);
  const righe = (await Promise.all(lista.map(async (t) => {
    const sw = (await Promise.all(t.colori.map(async (c) => `<div class="sw"><i style="background:url(${await img(c.file, 160, 80)}) center/cover"></i><span>${T(c.colore)}</span></div>`))).join("");
    const sis = SISTEMI_RULLO.map((x) => `<em class="${t.sistemi.includes(x) ? "si" : "no"}">${x}</em>`).join("");
    return `<div class="tr"><div class="trx"><b>${T(t.nome)}</b><p>${T(t.testo)}</p><small>${T(t.dati)}</small><div class="sis">${sis}</div></div><div class="sws">${sw}</div></div>`;
  }))).join("");
  const css = `<style>.tr { display: flex; gap: 5mm; padding: calc(var(--k)*2.6mm) 0; border-bottom: .3mm solid #ece7dc; align-items: flex-start } .trx { flex: none; width: 66mm }
.trx b { font-size: calc(var(--k)*13pt); color: var(--acc); letter-spacing: -.2px } .trx p { font-size: calc(var(--k)*8.4pt); color: #3a3f45; line-height: 1.36; margin-top: .6mm } .trx small { display: block; font-size: calc(var(--k)*7.3pt); color: #7a7f85; margin-top: 1mm; line-height: 1.3 }
.sis { display: flex; flex-wrap: wrap; gap: 1mm; margin-top: 1.4mm } .sis em { font-style: normal; font-size: 6.6pt; font-weight: 700; padding: .5mm 1.6mm; border-radius: 3mm } .sis .si { background: var(--acc); color: #fff } .sis .no { background: #efece6; color: #b7b2a8; text-decoration: line-through }
.sws { flex: 1; display: grid; grid-template-columns: repeat(6, 1fr); gap: 1.8mm 1.8mm } .sw i { display: block; height: calc(var(--k)*13mm); border-radius: 1.4mm; box-shadow: 0 .5mm 1.4mm rgba(0,0,0,.14); border: .25mm solid rgba(0,0,0,.06) } .sw span { display: block; font-size: calc(var(--k)*6.6pt); color: #4a4f55; margin-top: .6mm; line-height: 1.15; text-align: center }</style>`;
  return pagina(`${css}<div class="occhiello">Tessuti a rullo</div><h1 style="margin-top:1.5mm">${T(titolo)}</h1><p style="margin-top:1.6mm;color:#4a4f55">${T(sottotitolo)}</p>
<div style="margin-top:2mm">${righe}</div>
<p class="nota">Le etichette sotto ogni tessuto indicano su quali sistemi si monta (barrate quelle non disponibili). Il lato colorato è quello verso la stanza. Colori stampati indicativi: fa fede il campionario.</p>`,
  { testa: testa(`Tessuti · <b>${T(titolo)}</b>`), stile: `--acc:${acc}` });
}

const ICONE = [
  `<svg viewBox="0 0 40 40"><circle cx="20" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 8v26M24 8v26" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.4 2"/></svg>`,
  `<svg viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="7" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 12v16h24V12" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M17 28v5h6v-5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`,
  `<svg viewBox="0 0 40 40"><path d="M12 6v22" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.4 2"/><rect x="24" y="16" width="9" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 28c0 4 5 5 12-2" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`,
  `<svg viewBox="0 0 40 40"><path d="M8 34L30 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M27 6h5v5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6 12h10M6 18h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><rect x="13" y="5" width="14" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="20" cy="13" r="2.4" fill="currentColor"/><path d="M17 21h6M17 26h6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 40 40"><circle cx="15" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6 34c0-7 4-11 9-11s9 4 9 11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M29 14v9M25 19h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
];
function comandi(): string {
  const voci = C.comandi.map((c, i) => `<div class="cm"><span>${ICONE[i % ICONE.length]}</span><div><b>${T(c.nome)}</b><p>${T(c.testo)}</p></div></div>`).join("");
  const css = `<style>.cms { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 6mm; margin-top: 5mm } .cm { display: flex; gap: 3.5mm } .cm > span { flex: none; width: 12mm; height: 12mm; border-radius: 3mm; background: ${INCHIOSTRO}; color: ${ARANCIO}; padding: 2mm }
.cm svg { width: 100%; height: 100% } .cm b { font-size: calc(var(--k)*10.6pt); color: ${INCHIOSTRO} } .cm p { font-size: calc(var(--k)*8.8pt); margin-top: .6mm; color: #4a4f55; line-height: 1.4 }
.pcs { display: flex; gap: 9mm; margin-top: 4mm; justify-content: flex-start } .pcs .pc { width: 26mm } .pcs .pc span { font-size: 8.4pt }</style>`;
  const ral = ["#f4f2ea", "#e9e0c9", "#d7d3c8", "#c5c7c4", "#9a9b97", "#6b6e70", "#383e42", "#141414", "#45322e", "#6d5a45", "#1f3a2e", "#b8babb"];
  return pagina(`${css}<div class="occhiello">Comandi e colori</div><h1 style="margin-top:1.5mm">Come si muove, di che colore è</h1>
<div class="cms">${voci}</div>
<div class="sez" style="--acc:${ACCENTO.rullo};margin-top:7mm">Colori di terminali, cover e cassonetti</div>
<div class="pcs">${C.coloriRullo.map((c) => pastiglia(c, 18)).join("")}</div>
<div class="box" style="margin-top:5mm;--acc:${ACCENTO.rullo}"><h4>Look In in 12 colori</h4><p>Cassonetto e guide della Look In si verniciano in 12 colori RAL, per sparire sul serramento: dal bianco all'avorio, dai grigi al nero, fino ai marroni e al verde.</p>
<div style="display:flex;gap:2mm;margin-top:2mm">${ral.map((h) => `<i style="display:block;width:9mm;height:9mm;border-radius:50%;background:${h};border:.3mm solid rgba(0,0,0,.1)"></i>`).join("")}</div></div>
<p class="nota">Pastiglie indicative: la mazzetta colori del consulente fa fede.</p>`,
  { testa: testa("<b>Comandi e colori</b>") });
}

async function montaggio(): Promise<string> {
  const voci = (await Promise.all(C.montaggio.map(async (m) => {
    const st = m.file.startsWith("x-") ? await disegno(m.file, 600, "#f4f1ea", 1) : `background:url(${await img(m.file, 700)}) center/cover`;
    return `<div class="mt"><i style="${st}"></i><b>${T(m.nome)}</b><p>${T(m.testo)}</p></div>`;
  }))).join("");
  const lab = await img("d-lookin-catena.jpg", 900);
  const passi = C.misure.map((p, i) => `<div class="ps"><span>${i + 1}</span><p>${T(p)}</p></div>`).join("");
  const css = `<style>.mts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.4mm; margin-top: 4mm } .mt i { display: block; height: 44mm; border-radius: 2mm } .mt b { display: block; font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO}; margin-top: 1.6mm } .mt p { font-size: calc(var(--k)*8.4pt); color: #4a4f55; line-height: 1.38; margin-top: .4mm }
.ps { display: flex; gap: 3mm; align-items: flex-start; margin-top: 2.6mm } .ps span { flex: none; width: 7mm; height: 7mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; text-align: center; line-height: 7mm; font-size: 10pt } .ps p { font-size: calc(var(--k)*9.6pt); color: #3a3f45 }</style>`;
  return pagina(`${css}<div class="occhiello">Montaggio</div><h1 style="margin-top:1.5mm">Una tenda per ogni finestra, anche senza forare</h1>
<div class="mts">${voci}</div>
<div style="display:flex;gap:6mm;margin-top:7mm;align-items:stretch">
  <div style="flex:1"><div class="occhiello">Misure e posa</div><h2 style="margin-top:1mm">Ci pensiamo noi, dall'inizio alla fine</h2>${passi}</div>
  <div style="flex:none;width:72mm;border-radius:2.6mm;background:#eef0ec url(${lab}) center/contain no-repeat;background-blend-mode:multiply"></div>
</div>`, { testa: testa("<b>Montaggio e misure</b>") });
}

async function cambioTessuto(): Promise<string> {
  const lab = await img("laboratorio.jpg", 1300);
  const fan = await img("x-rullo-43.jpg", 900);
  const passi = C.cambioTessuto.passi.map((p, i) => `<div class="ps"><span>${i + 1}</span><p>${T(p)}</p></div>`).join("");
  const css = `<style>.ps { display: flex; gap: 3mm; align-items: flex-start; margin-top: 3mm } .ps span { flex: none; width: 8mm; height: 8mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; text-align: center; line-height: 8mm; font-size: 11pt } .ps p { font-size: 10.4pt; color: #3a3f45; padding-top: .8mm }</style>`;
  return pagina(`${css}
<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:3mm;height:112mm"><div style="border-radius:2.6mm;background:url(${lab}) center 60%/cover"></div><div style="border-radius:2.6mm;background:url(${fan}) center/cover"></div></div>
<div class="occhiello" style="margin-top:6mm">Servizio cambio tessuto</div>
<h1 style="margin-top:1.5mm">${T(C.cambioTessuto.titolo)}</h1>
<p style="margin-top:3mm;color:#3a3f45;font-size:11pt">${T(C.cambioTessuto.testo)}</p>
<div style="margin-top:2mm">${passi}</div>
<div class="box" style="margin-top:6mm;--acc:${ARANCIO_SCURO}"><h4>Buono a sapersi</h4><p>Il cambio tessuto vale per le tende a rullo con meccanica in buono stato; se il tubo o il comando sono rovinati ti proponiamo la tenda nuova. Il prezzo dipende da misura e tessuto: lo prepara il consulente.</p></div>`,
  { testa: testa("<b>Cambio tessuto</b>") });
}

function confronto(): string {
  const righe = GRUPPI.map(({ g, sistemi }) => `<tr class="sezr"><td colspan="6" style="color:${ACCENTO[g.chiave]}">${T(g.nome)}</td></tr>${sistemi.map((s) => {
    const c = s.confronto;
    return `<tr><td><span class="mat" style="background:${ACCENTO[g.chiave]}"></span><b>${T(s.nome)}</b></td><td>${pallini(s.fascia, ACCENTO[g.chiave])}</td><td>${T(c.montaggio)}</td><td>${T(c.comando)}</td><td>${T(c.misure)}</td><td>${T(c.ideale)}</td></tr>`;
  }).join("")}`).join("");
  const tess = C.tessuti.map((t) => `<tr><td><b>${T(t.nome)}</b></td><td style="color:${ACCENTO[t.tipo]};font-weight:700">${T(t.tipo)}</td><td>${t.colori.length}</td>${SISTEMI_RULLO.map((x) => `<td class="c">${t.sistemi.includes(x) ? "●" : "—"}</td>`).join("")}</tr>`).join("");
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.6pt; text-align: left; padding: 1.8mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: calc(var(--k)*8pt); padding: calc(var(--k)*1.4mm) 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.28 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO}; font-size: calc(var(--k)*8.6pt) } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle } table.conf .c { text-align: center; color: ${ACCENTO.rullo} }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.4pt; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 800; padding: 1.4mm 2mm } .conf .dots i { width: 1.9mm; height: 1.9mm } .conf .dots { gap: .6mm }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Tutte le tende, una accanto all'altra</h1>
<table class="conf" style="margin-top:4mm"><tr><th style="width:34mm">Sistema</th><th>Fascia</th><th>Montaggio</th><th>Comando</th><th>Misure max</th><th>Ideale per</th></tr>${righe}</table>
<div class="occhiello" style="margin-top:6mm">Quale tessuto su quale tenda</div>
<table class="conf" style="margin-top:2mm"><tr><th style="width:34mm">Tessuto</th><th>Tipo</th><th>Colori</th>${SISTEMI_RULLO.map((x) => `<th style="text-align:center">${x}</th>`).join("")}</tr>${tess}</table>
<p class="nota">Misure massime indicative, larghezza × altezza; dipendono dal tessuto e dal comando: il consulente verifica la fattibilità sul posto.</p>`,
  { testa: testa("<b>A confronto</b>") });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle tende, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di tessuto, colore e comando, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>`,
  { testa: testa("<b>Glossario</b>") });
}

async function retro(): Promise<string> {
  const foto = await img("copertina.jpg", 1600);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${foto});background-position:center 45%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
  <p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo tende interne, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}


/** Testi brevi «dove si monta» per i disegni di applicazione. */
const APPLICAZIONE: Record<string, { dove: string; testo: string; libero: string }> = {
  xs: { dove: "Sull'anta, dentro il serramento", testo: "Il rullo si fissa sul fermavetro di ogni anta: quando apri o metti a vasistas, la tenda resta al suo posto e si muove con la finestra.", libero: "Ogni anta ha la sua tenda: puoi chiuderne una e lasciare l'altra aperta." },
  catena: { dove: "Sul muro, sopra la finestra", testo: "Il rullo si monta a parete o a soffitto sopra il vano e il tessuto scende davanti a tutta la finestra, telaio compreso.", libero: "Copre anche le fessure ai lati: la scelta per il buio vero e per le grandi vetrate." },
  lookin: { dove: "Sul fermavetro, con le guide", testo: "Un cassonetto piatto sull'anta e due guide sottili ai lati del vetro: il tessuto scorre tenuto ai bordi, la luce non filtra dai lati.", libero: "Ideale sulle finestre che si aprono spesso: tutto resta sull'anta, ordinato." },
  cassonetto: { dove: "Sotto il soffitto o sul muro, tutto nascosto", testo: "Il rullo sta dentro un cassonetto in alluminio: da sotto si vede solo una linea pulita, come un profilo architettonico.", libero: "Il tessuto avvolto resta protetto dalla polvere e dal sole." },
  eclypser: { dove: "Direttamente sul vetro", testo: "La plissé si applica sulla lastra con una chiusura a velcro: nessun foro, e quando apri l'anta viene con lei.", libero: "Si ferma dove vuoi: chiudi solo la parte bassa e lasci entrare il cielo." },
  foxgarden: { dove: "Sotto il lucernario o il tetto in vetro", testo: "Il tessuto plissettato scorre in due guide laterali e lavora in pendenza o in orizzontale, dove una tenda normale cadrebbe.", libero: "Si manovra con l'asta da 120 cm o con il motore a radiocomando." },
};
function dovesiMonta(gruppo: "rullo" | "plisse"): string {
  const acc = ACCENTO[gruppo];
  const chiavi = gruppo === "rullo" ? ["xs", "catena", "lookin", "cassonetto"] : ["eclypser", "foxgarden"];
  const cella = (k: string) => {
    const a = APPLICAZIONE[k], s = SIS(k), d = DISEGNI[k];
    return `<div class="ap"><div class="apt"><b>${T(s.nome)}</b><span>${T(a.dove)}</span></div>
<div class="apd"><div class="apf">${d.fronte()}<em>Vista dalla stanza</em></div><div class="aps">${d.sezione()}<em>Vista di lato</em></div></div>
<p>${T(a.testo)}</p><p class="apl">${T(a.libero)}</p></div>`;
  };
  const sc = `.dm-${gruppo}`;
  const css = `<style>${sc} .aps-g { display: grid; grid-template-columns: ${gruppo === "rullo" ? "1fr 1fr" : "1fr"}; gap: 4mm 6mm; margin-top: 4mm }
${sc} .ap { border-top: 1.2mm solid var(--acc); padding-top: 2mm } ${sc} .apt b { font-size: 13pt; color: ${INCHIOSTRO}; margin-right: 2mm } ${sc} .apt span { display: ${gruppo === "rullo" ? "block" : "inline"}; font-size: 8pt; font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: .8px; margin-top: .4mm }
${sc} .apd { display: flex; gap: 2.4mm; margin-top: 1.8mm; align-items: flex-start } ${sc} .apd svg { display: block; width: 100%; height: auto; border-radius: 1.6mm }
${sc} .apf { flex: 1.5 } ${sc} .aps { flex: 1 } ${sc} .apd em { display: block; font-style: normal; font-size: 6.6pt; color: #8a8f95; margin-top: .6mm; text-align: center; letter-spacing: .4px; text-transform: uppercase }
${sc} .ap p { font-size: ${gruppo === "rullo" ? "8.6pt" : "10pt"}; color: #3a3f45; line-height: 1.38; margin-top: 1.4mm } ${sc} .ap .apl { color: var(--acc); font-weight: 600; margin-top: .6mm }
${gruppo === "plisse" ? `${sc} .ap { display: grid; grid-template-columns: 1.7fr 1fr; gap: 0 5mm; align-content: start } ${sc} .ap .apt { grid-column: span 2 } ${sc} .ap .apd { grid-row: span 2 }` : ""}</style>`;
  return pagina(`${css}<div class="occhiello">Dove si monta</div><h1 style="margin-top:1.5mm">${gruppo === "rullo" ? "Quattro tende a rullo, quattro modi di stare alla finestra" : "Sul vetro o sotto il tetto: dove lavora la plissé"}</h1>
<p style="margin-top:2mm;color:#4a4f55">${gruppo === "rullo" ? "La stessa finestra vista dalla stanza e di lato: così vedi subito dove sta la tenda, che cosa copre e che cosa resta libero." : "Eclypser vive sul vetro della finestra, Fox Garden sotto il lucernario: due plissé, due posti diversi."}</p>
<div class="dm-${gruppo}"><div class="aps-g">${chiavi.map(cella).join("")}</div></div>
<p class="nota">Disegni indicativi. Il consulente sceglie con te il montaggio giusto al sopralluogo, guardando il serramento, il muro e lo spazio sopra la finestra.</p>`,
  { testa: testa(`${gruppo === "rullo" ? "Tende a rullo" : "Tende plissé"} · <b>Dove si monta</b>`), stile: `--acc:${acc}` });
}

// ---------- assemblaggio ----------
async function main() {
  // 1 copertina, 2 manifesto, 3 come scegliere, 4 apertura rullo, 5-8 rullo, 9 apertura plissé, 10 Eclypser, 11 galleria, 12 Fox Garden,
  // 13 tessuti plissé, 14 tessuti a rullo, 15-17 oscuranti/filtranti/screen, 18 comandi, 19 montaggio, 20 cambio tessuto, 21 confronto, 22 glossario, 23 retro
  const pag: Record<string, number> = { xs: 6, catena: 7, lookin: 8, cassonetto: 9, eclypser: 12, foxgarden: 14, tessuti: 16, comandi: 20, servizi: 21, confronto: 23 };
  const html: string[] = [];
  html.push(await copertina());
  html.push(await manifesto(pag));
  html.push(scegliere(pag));
  html.push(await apertura("rullo", 1, "soggiorno.jpg", "center 35%"));
  html.push(dovesiMonta("rullo"));
  for (const s of GRUPPI[0].sistemi) html.push(await sistemaRullo(s));
  html.push(await apertura("plisse", 2, "ecl-porta.jpg", "center 38%"));
  html.push(dovesiMonta("plisse"));
  html.push(await eclypser());
  html.push(await galleriaPlisse());
  html.push(await foxGarden());
  html.push(tessutiPlisse());
  html.push(await luce());
  html.push(await famigliaTessuti("oscurante", "Oscuranti", "Per dormire, guardare un film, riposare di giorno: la luce resta fuori."));
  html.push(await famigliaTessuti("filtrante", "Filtranti", "La luce entra morbida e diffusa, lo sguardo da fuori no."));
  html.push(await famigliaTessuti("screen", "Screen", "Tessuti tecnici: meno calore e abbagliamento, la vista resta libera."));
  html.push(comandi());
  html.push(await montaggio());
  html.push(await cambioTessuto());
  html.push(confronto());
  html.push(glossario());
  html.push(await retro());
  if (numero !== 25) throw new Error(`numerazione: ${numero} pagine, attese 25`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo tende interne P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
      const troppo = () => corpo.scrollHeight > corpo.clientHeight + 1;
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
  const file = path.join(radice, "public", FILE_CATALOGO_TENDE_INTERNE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
main();
