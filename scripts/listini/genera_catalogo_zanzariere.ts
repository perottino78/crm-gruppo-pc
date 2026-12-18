// Genera il «Catalogo zanzariere P&C» unico (Ugo 18/12/2026: «procediamo con le zanzariere, metti in campo i migliori per il catalogo zanzariere»):
// le famiglie del listino in ordine di prezzo d'ingresso, divise fra finestre (pannello fisso Pratik, verticali a molla, da incasso) e porte-finestre
// (antivento Irene, pannelli scorrevoli, plissé, laterali a rullo Bora, anta battente Antarex); poi reti e teli, colori, accessori, montaggio e misure,
// cura e cambio rete, confronto, glossario. Nessun prezzo (solo la fascia a pallini) e nessun nome dei fornitori o di marchi di terzi delle reti.
// Uso: npx tsx scripts/listini/genera_catalogo_zanzariere.ts [testi.json]   (di serie scripts/listini/catalogo-zanzariere-testi.json; serve Playwright,
// pdftoppm e sharp). Foto e dettagli in public/immagini/catalogo-zanzariere/ (dai siti e dalla guida dei fornitori, senza scritte né marchi; disegni
// «come si apre» nostri in scripts/listini/zanzariere-disegni.ts, schemi delle plissé nostri). Esce in public/cataloghi/catalogo-zanzariere/.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";
import { DISEGNI } from "./zanzariere-disegni";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-zanzariere";
export const FILE_CATALOGO_ZANZARIERE = `/cataloghi/${SLUG}/Catalogo-zanzariere-PC.pdf`;

// ---------- contenuti ----------
type Sistema = {
  chiave: string; gruppo: string; nome: string; fascia: number; disegno: string; claim: string; descrizione: string; punti: string[]; foto: string;
  dettagli: [string, string][]; versioni: { nome: string; nota: string }[]; dati: [string, string][];
  confronto: { per: string; apertura: string; rete: string; ideale: string };
};
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  gruppi: { chiave: string; nome: string; titolo: string; racconto: string; intro: string }[];
  sistemi: Sistema[];
  reti: { nome: string; testo: string; dove: string; tono: string }[];
  retiPlisse: string[];
  colori: { fasce: { nome: string; testo: string; colori: [string, string][] }[]; accessori: string };
  accessori: { nome: string; testo: string; file: string }[];
  montaggio: { nome: string; testo: string; file: string }[];
  misure: string[];
  cura: { nome: string; testo: string }[];
  cambioRete: { titolo: string; testo: string; passi: string[] };
  glossario: { termine: string; spiegazione: string }[];
  chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-zanzariere-testi.json", "utf8"));

/** Ordine fisso: prezzo d'ingresso al m² (colore di cartella, rete di serie). */
const ORDINE: [string, string[]][] = [["finestre", ["pratik", "verticali", "incasso"]], ["porte", ["pannelli", "irene", "plisse", "bora", "antarex"]]];
const SIS = (k: string) => C.sistemi.find((s) => s.chiave === k)!;
const GRUPPI = ORDINE.map(([g, ss]) => ({ g: C.gruppi.find((x) => x.chiave === g)!, sistemi: ss.map(SIS) }));

// ---------- colori ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = { finestre: "#3f6f7d", porte: "#5b6b3f" };

// ---------- immagini ----------
const CI = "immagini/catalogo-zanzariere";
const cache = new Map<string, string>();
async function img(rel: string, lato = 1600, q = 74): Promise<string> {
  const k = `${rel}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", CI, rel)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: q, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
/** Prodotto o dettaglio su fondo bianco: multiply toglie il bianco sul fondo chiaro. */
const disegno = async (f: string, lato: number, fondo = "#f2efe8", pad = 4) =>
  `background:${fondo} url(${await img(f, lato)}) center/contain no-repeat;background-blend-mode:multiply;background-origin:content-box;padding:${pad}mm`;
const foto = async (f: string, lato = 1300, pos = "center") => `background:url(${await img(f, lato)}) ${pos}/cover`;
const suBianco = (f: string) => /^(p|d|s|pl)-/.test(f);

// ---------- pezzi comuni ----------
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const pallini = (n: number, colore = ARANCIO, spento = "#e3ded3") =>
  `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i style="background:${i <= n ? colore : spento}"></i>`).join("")}</span>`;
const n2 = (i: number) => String(i).padStart(2, "0");
let numero = 0;
function pagina(corpo: string, opz: { classe?: string; senzaPiede?: boolean; testa?: string; stile?: string; piedeChiaro?: boolean } = {}): string {
  numero++;
  const testa = opz.testa ? `<div class="testa">${logo(11)}<span>${opz.testa}</span></div>` : "";
  const piede = opz.senzaPiede ? "" : `<div class="foot${opz.piedeChiaro ? " chiaro" : ""}"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${opz.classe ?? ""}" style="${opz.stile ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const T = (t?: string) => esc(t ?? "");
const testa = (s: string) => `Catalogo zanzariere P&amp;C · ${s}`;
const gruppoDi = (s: Sistema) => C.gruppi.find((g) => g.chiave === s.gruppo)!;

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
table.dati th { width: 28%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.4pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 8.6pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #ebe7df; line-height: 1.32 }
.punti { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*1.6mm) 5mm }
.punti li { font-size: calc(var(--k) * 9pt); line-height: 1.36; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm }
.box h4 { font-size: calc(var(--k) * 8.8pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.4pt); line-height: 1.4 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(38mm, 1fr)); gap: 2.4mm }
.ver { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*1.8mm) 2.8mm }
.ver b { display: block; font-size: calc(var(--k) * 8.8pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8pt); color: #5c6166; line-height: 1.32 }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }
.det { display: grid; grid-template-columns: repeat(6, 1fr); gap: 2.4mm }
.det div { text-align: center } .det i { display: block; height: calc(var(--k)*25mm); border-radius: 1.8mm }
.det span { display: block; font-size: calc(var(--k)*7.2pt); color: #4a4f55; margin-top: 1mm; line-height: 1.2 }
.svgbox svg { display: block; width: 100%; height: auto; border-radius: 2mm }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const f = await img("copertina.jpg", 2000, 80);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${f});background-position:center center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.62) 0%,rgba(14,20,28,.25) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:155mm;background:linear-gradient(0deg,rgba(12,18,24,.9) 0%,rgba(12,18,24,.55) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Finestre · Porte-finestre · Su misura</div>
  <div style="font-size:58pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifesto(pag: Record<string, number>): Promise<string> {
  const f = await img("mano-rete.jpg", 1600);
  const voci: [string, string, string, string][] = [
    ...GRUPPI.flatMap(({ g, sistemi }) => sistemi.map((s) => [s.foto, s.nome, `${g.nome} · ${s.claim}`, s.chiave] as [string, string, string, string])),
    ["rete-prato.jpg", "Reti, colori e accessori", "Fibra, alluminio, antigraffio, teli; tinte e dettagli", "reti"],
    ["d-ketty50.jpg", "Montaggio, cura e cambio rete", "In luce, frontale, a incasso; come farla durare", "montaggio"],
    ["d-telaio-z.jpg", "Confronto e glossario", "Tutte le zanzariere a colpo d'occhio", "confronto"],
  ];
  const righe = (await Promise.all(voci.map(async ([fi, n, s, k], i) => {
    const st = suBianco(fi) ? await disegno(fi, 360, "#f1eee7", 0.6) : await foto(fi, 420);
    return `<div class="iv"><div class="th" style="${st}"></div><div class="tx"><span class="n">${n2(i + 1)}</span><b>${T(n)}</b><small>${T(s)}</small></div><span class="p">${pag[k]}</span></div>`;
  }))).join("");
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: .8mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 17mm; height: 10mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1 } .iv .n { font-weight: 800; font-size: 9.3pt; margin-right: 2mm; color: ${ARANCIO_SCURO} } .iv b { font-size: 10.2pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.4pt; color: #8a8f95; font-style: italic; margin-top: .2mm }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt }</style>`;
  return pagina(`${css}
<div class="foto" style="height:96mm;background-image:url(${f});background-position:center 45%"></div>
<div class="velo" style="top:58mm;height:39mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:78mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:12pt;line-height:1.45;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:4mm">In questo catalogo · dalla più semplice alla più evoluta</div>
  <div style="margin-top:1mm">${righe}</div>
</div>`, { classe: "vivo" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.domanda)}</b><p>${T(q.risposta)}</p></div></div>`).join("");
  const mappa = GRUPPI.flatMap(({ g, sistemi }) => sistemi.map((s) => `<div class="mp" style="border-color:${ACCENTO[g.chiave]}"><div class="mh" style="background:${ACCENTO[g.chiave]}"><b>${T(s.nome)}</b><span>pag. ${pag[s.chiave]}</span></div>
<div class="ms"><span>${T(s.confronto.per)}</span>${pallini(s.fascia, ACCENTO[g.chiave])}</div><div class="mi">${T(s.confronto.apertura)}<br><i>${T(s.confronto.ideale)}</i></div></div>`)).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.2mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .6mm } .qa p { font-size: calc(var(--k)*8.4pt); line-height: 1.38; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm }
.mps { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 2.4mm; margin-top: 3mm } .mp { border: .35mm solid; border-radius: 2mm; overflow: hidden }
.mh { display: flex; justify-content: space-between; align-items: center; color: #fff; padding: 1.4mm 2.4mm } .mh b { font-size: calc(var(--k)*9pt) } .mh span { font-size: 6.8pt; opacity: .85; white-space: nowrap }
.ms { padding: 1.4mm 2.4mm 0; display: flex; justify-content: space-between; align-items: center; font-size: 7.2pt; color: #6a6f75; font-weight: 600 } .ms .dots i { width: 1.8mm; height: 1.8mm } .ms .dots { gap: .5mm }
.mi { padding: 1mm 2.4mm 1.8mm; font-size: calc(var(--k)*7.6pt); color: #3a3f45; line-height: 1.32 } .mi i { color: #7a7f85 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare la tua zanzariera</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:6mm">La mappa</div><h2 style="margin-top:1mm">Otto famiglie, una per ogni apertura di casa</h2>
<div class="mps">${mappa}</div>
<p class="nota">I pallini indicano la fascia: ${pallini(1)} la più accessibile, ${pallini(5)} la più completa. Il prezzo dipende da misure, rete, colore e accessori: lo prepara il tuo consulente P&amp;C.</p>`,
  { testa: testa("<b>Come scegliere</b>") });
}

function comeSiApre(pag: Record<string, number>): string {
  const celle = GRUPPI.flatMap(({ g, sistemi }) => sistemi.map((s) => `<div class="ca" style="--acc:${ACCENTO[g.chiave]}"><div class="svgbox">${DISEGNI[s.disegno]()}</div>
<div class="cat"><b>${T(s.nome)}</b><span>pag. ${pag[s.chiave]}</span></div><p>${T(s.confronto.apertura)}</p></div>`)).join("");
  const css = `<style>.cas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm 4mm; margin-top: 5mm } .ca { border-top: 1.2mm solid var(--acc); padding-top: 2mm }
.cat { display: flex; justify-content: space-between; align-items: baseline; margin-top: 1.6mm } .cat b { font-size: 11pt; color: ${INCHIOSTRO} } .cat span { font-size: 7pt; color: #8a8f95; white-space: nowrap; margin-left: 1mm } .ca p { font-size: 8.4pt; color: var(--acc); font-weight: 600; line-height: 1.3; margin-top: .4mm }
.leg { display: flex; gap: 7mm; margin-top: 6mm } .leg div { display: flex; align-items: center; gap: 2mm; font-size: 9pt; color: #3a3f45 } .leg i { width: 5mm; height: 5mm; border-radius: 1mm }</style>`;
  return pagina(`${css}<div class="occhiello">Come si aprono</div><h1 style="margin-top:1.5mm">Otto modi di aprire, uno giusto per ogni passaggio</h1>
<p style="margin-top:2mm;color:#4a4f55">Ogni disegno mostra la stessa apertura vista dalla stanza: dove sta la zanzariera, dove va la rete quando la apri, che cosa resta a terra. Le prime tre per le finestre, le altre per porte-finestre e porte.</p>
<div class="cas">${celle}</div>
<div class="leg"><div><i style="background:${ACCENTO.finestre}"></i>Per le finestre</div><div><i style="background:${ACCENTO.porte}"></i>Per porte-finestre e porte</div><div><i style="background:${ARANCIO}"></i>Movimento della rete</div></div>
<div class="box" style="margin-top:6mm;--acc:${ARANCIO_SCURO}"><h4>La regola d'oro</h4><p>Dove si passa spesso, niente gradini e apertura con una mano; dove non si passa, la soluzione più semplice è spesso la migliore. Il consulente guarda con te ogni apertura e ti propone il sistema giusto, anche diverso da stanza a stanza.</p></div>`,
  { testa: testa("<b>Come si aprono</b>") });
}

async function apertura(chiave: string, n: number, f: string, pos: string): Promise<string> {
  const { g, sistemi } = GRUPPI.find((x) => x.g.chiave === chiave)!;
  const acc = ACCENTO[chiave];
  const u = await img(f, 2000);
  const elenco = sistemi.map((s) => `<div class="as"><b>${T(s.nome)}</b>${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.28)")}</div>`).join("");
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:165mm;background-image:url(${u});background-position:${pos}"></div>
<div class="velo" style="top:132mm;height:34mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div style="position:absolute;right:15mm;top:10mm;color:#fff;font-size:64pt;font-weight:800;line-height:.9;letter-spacing:-2px;text-shadow:0 1mm 5mm rgba(0,0,0,.45)">${n2(n)}</div>
<div class="ap-tx" style="position:absolute;left:15mm;right:15mm;top:158mm;color:#fff">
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

/** Pagina di una famiglia: prodotto e disegno a sinistra, racconto a destra, punti, dettagli, versioni e dati. */
async function sistema(s: Sistema): Promise<string> {
  const g = gruppoDi(s), acc = ACCENTO[g.chiave];
  const det = s.dettagli.length ? `<div class="sez">Com'è fatta</div><div class="det">${(await Promise.all(s.dettagli.map(async ([f, d]) => `<div><i style="${suBianco(f) ? await disegno(f, 420, "#f2efe8", 0.6) : await foto(f, 500)}"></i><span>${T(d)}</span></div>`))).join("")}</div>` : "";
  const fotoBox = suBianco(s.foto) ? await disegno(s.foto, 900, "#eef0ec", 3) : await foto(s.foto, 1100);
  return pagina(`
<div style="display:flex;gap:5mm;align-items:stretch">
  <div style="flex:none;width:52mm;height:70mm;border-radius:2.6mm;${fotoBox}"></div>
  <div style="flex:none;width:40mm"><div class="svgbox">${DISEGNI[s.disegno]()}</div><div style="font-size:6.8pt;color:#8a8f95;text-align:center;margin-top:1mm;text-transform:uppercase;letter-spacing:.5px">Come si apre</div></div>
  <div style="flex:1;min-width:0">
    <div class="occhiello">${T(g.nome)}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:2mm;margin-top:1mm"><div style="font-size:calc(var(--k)*24pt);font-weight:800;letter-spacing:-.7px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:calc(var(--k)*13pt);font-style:italic;color:#4a4f55;margin-top:1.4mm;line-height:1.25">${T(s.claim)}</div>
  </div>
</div>
<p style="margin-top:3mm;font-size:calc(var(--k)*9.8pt);color:#3a3f45">${T(s.descrizione)}</p>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
${det}
<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>`,
  { testa: testa(`${T(g.nome)} · <b>${T(s.nome)}</b>`), stile: `--acc:${acc}` });
}

/** Galleria di foto ambientate con una frase e un testo. */
async function galleria(o: { gruppo: string; testa: string; occhiello: string; frase: string; testo: string; foto: [string, string?][] }): Promise<string> {
  const acc = ACCENTO[o.gruppo];
  const [a, b, c, d] = await Promise.all(o.foto.map(([f, pos]) => foto(f, 1400, pos ?? "center")));
  return pagina(`
<div style="display:grid;grid-template-columns:1.25fr 1fr;grid-template-rows:104mm 92mm;gap:3mm">
  <div style="grid-row:span 2;border-radius:2.6mm;${a}"></div>
  <div style="border-radius:2.6mm;${b}"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm"><div style="border-radius:2.6mm;${c}"></div><div style="border-radius:2.6mm;${d}"></div></div>
</div>
<div style="display:flex;gap:8mm;margin-top:5mm;align-items:flex-start">
  <div style="flex:1"><div class="occhiello">${T(o.occhiello)}</div><div class="serif" style="font-size:20pt;font-style:italic;line-height:1.15;color:${INCHIOSTRO};margin-top:1mm">${T(o.frase)}</div></div>
  <p style="flex:1.2;font-size:9.6pt;color:#4a4f55">${T(o.testo)}</p>
</div>`, { testa: testa(o.testa), stile: `--acc:${acc}` });
}

async function plisse(): Promise<string> {
  const s = SIS("plisse"), acc = ACCENTO.porte;
  const hero = await img("plisse-balcone.jpg", 1600);
  return pagina(`
<div style="height:84mm;border-radius:2.6mm;background:url(${hero}) center 55%/cover;position:relative">
  <div style="position:absolute;left:6mm;bottom:5mm;background:rgba(255,255,255,.93);border-radius:2mm;padding:3mm 4mm;max-width:110mm">
    <div class="occhiello">Per porte-finestre e porte</div>
    <div style="display:flex;gap:4mm;align-items:center;margin-top:.8mm"><div style="font-size:28pt;font-weight:800;letter-spacing:-.8px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:12.5pt;font-style:italic;color:#4a4f55;margin-top:1mm">${T(s.claim)}</div>
  </div>
</div>
<p style="margin-top:4mm;font-size:calc(var(--k)*9.8pt);color:#3a3f45">${T(s.descrizione)}</p>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table>`,
  { testa: testa("Per porte-finestre e porte · <b>Plissé</b>"), stile: `--acc:${acc}` });
}

async function plisseConfigurazioni(): Promise<string> {
  const acc = ACCENTO.porte;
  const conf: [string, string, string][] = [
    ["pl-plisse_08.jpg", "Da un lato", "La rete si raccoglie su un fianco: la più semplice."],
    ["pl-apertura_centrale.jpg", "Apertura centrale", "Due reti si incontrano al centro, come una tenda."],
    ["pl-bilaterale_08.jpg", "Bilaterale", "Due reti indipendenti: apri a destra, a sinistra o tutte e due."],
    ["pl-doppia_bilaterale.jpg", "Doppia bilaterale", "Due moduli affiancati per vetrate larghe."],
    ["pl-tripla_bilaterale.jpg", "Tripla bilaterale", "Tre moduli: fino a 6 metri di vetrata."],
    ["pl-xxl_plisse_08.jpg", "XXL", "Un'unica luce molto ampia, in più moduli."],
  ];
  const celle = (await Promise.all(conf.map(async ([f, n, t]) => `<div class="cf"><i style="${await disegno(f, 600, "#f6f2ea", 1.4)}"></i><b>${T(n)}</b><span>${T(t)}</span></div>`))).join("");
  const [a, b, c] = await Promise.all([foto("plisse-veranda.jpg", 1000), foto("plisse-soggiorno.jpg", 900), foto("plisse-casa.jpg", 1000)]);
  const porta = await disegno("pl-portapliss.jpg", 500, "#f6f2ea", 1.4);
  const css = `<style>.cfs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm 3.4mm; margin-top: 4mm } .cf i { display: block; height: 30mm; border-radius: 2mm } .cf b { display: block; font-size: 10pt; color: ${INCHIOSTRO}; margin-top: 1.4mm } .cf span { font-size: 8.2pt; color: #5c6166; line-height: 1.3 }
.gal { display: grid; grid-template-columns: 1fr .8fr 1fr; gap: 3mm; height: 52mm; margin-top: 5mm } .gal div { border-radius: 2.4mm }
.rp { display: flex; flex-wrap: wrap; gap: 1.6mm; margin-top: 1.4mm } .rp em { font-style: normal; font-size: 8pt; font-weight: 600; padding: .8mm 2.4mm; border-radius: 3mm; background: ${CREMA}; color: #3a3f45; border: .3mm solid #e7dfcc }</style>`;
  return pagina(`${css}<div class="occhiello">Plissé · le configurazioni</div><h1 style="margin-top:1.5mm">Da un lato, dal centro o da tutti e due</h1>
<div class="cfs">${celle}</div>
<div class="gal"><div style="${a}"></div><div style="${b}"></div><div style="${c}"></div></div>
<div style="display:flex;gap:6mm;margin-top:5mm;align-items:stretch">
  <div style="flex:none;width:30mm;border-radius:2mm;${porta}"></div>
  <div style="flex:1"><div class="sez" style="margin-top:0">Porta plissé in tessuto</div><p style="font-size:9pt;color:#3a3f45">Al posto della rete, un tessuto pieghettato: una porta leggera a soffietto che separa e fa ombra senza togliere spazio. Fino a 180 × 290 cm, anche centrale o bilaterale. Non oscura del tutto.</p>
  <div class="sez">Reti delle plissé</div><div class="rp">${C.retiPlisse.map((r) => `<em>${T(r)}</em>`).join("")}</div></div>
</div>`, { testa: testa("Per porte-finestre e porte · <b>Plissé, le configurazioni</b>"), stile: `--acc:${acc}` });
}

async function reti(): Promise<string> {
  const [a, b] = await Promise.all([foto("rete-prato.jpg", 900, "center 30%"), foto("grande-vetrata.jpg", 1200, "center 40%")]);
  const voci = C.reti.map((r) => `<div class="rt"><i style="background:${r.tono};background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.16) 0 .35mm,transparent .35mm 1.1mm),repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0 .35mm,transparent .35mm 1.1mm)"></i><div><b>${T(r.nome)}</b><p>${T(r.testo)}</p><small>${T(r.dove)}</small></div></div>`).join("");
  const css = `<style>.rts { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*3mm) 6mm; margin-top: 4mm } .rt { display: flex; gap: 3.4mm; align-items: flex-start } .rt i { flex: none; width: 15mm; height: 15mm; border-radius: 2mm; box-shadow: 0 .6mm 1.6mm rgba(0,0,0,.18) }
.rt b { font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO} } .rt p { font-size: calc(var(--k)*8.5pt); color: #4a4f55; line-height: 1.36; margin-top: .4mm } .rt small { display: block; font-size: 7.4pt; color: ${ARANCIO_SCURO}; font-weight: 700; margin-top: .6mm }</style>`;
  return pagina(`${css}
<div style="display:grid;grid-template-columns:.7fr 1.3fr;gap:3mm;height:92mm"><div style="border-radius:2.6mm;${a}"></div><div style="border-radius:2.6mm;${b}"></div></div>
<div class="occhiello" style="margin-top:5mm">Reti e teli</div><h1 style="margin-top:1.5mm">La rete giusta cambia tutto</h1>
<p style="margin-top:1.6mm;color:#4a4f55">Ogni modello ha la sua rete di serie, ma quasi sempre puoi scegliere: più trasparente, più robusta, a prova di gatto, oppure un telo che fa ombra o buio.</p>
<div class="rts">${voci}</div>
<p class="nota">Vicino al mare scegli fibra di vetro o rete nera: alluminio e acciaio inox soffrono la salsedine. I teli filtranti e oscuranti sono per l'uso interno. Fa fede il campionario.</p>`,
  { testa: testa("<b>Reti e teli</b>") });
}

async function colori(): Promise<string> {
  const fasce = C.colori.fasce.map((f, i) => `<div class="cl"><div class="clh"><b>${T(f.nome)}</b>${pallini(i + 1, ARANCIO)}</div><p>${T(f.testo)}</p>
<div class="pcs">${f.colori.map(([n, h]) => `<div class="pc"><i style="background:${h}${i === 2 ? `;background-image:repeating-linear-gradient(100deg,rgba(255,255,255,.10) 0 .5mm,rgba(0,0,0,.08) .5mm 1.3mm,transparent 1.3mm 2.4mm)` : ""}"></i><span>${T(n)}</span></div>`).join("")}</div></div>`).join("");
  const sfondo = await foto("soggiorno-pianta.jpg", 1200, "center 40%");
  const css = `<style>.cl { margin-top: calc(var(--k)*4.5mm); padding-top: 2.6mm; border-top: .3mm solid #ece7dc } .clh { display: flex; justify-content: space-between; align-items: center } .clh b { font-size: calc(var(--k)*14pt); color: ${INCHIOSTRO} }
.cl p { font-size: calc(var(--k)*9pt); color: #4a4f55; margin-top: .6mm } .pcs { display: flex; flex-wrap: wrap; gap: 3mm 4mm; margin-top: 2.6mm } .pc { width: 18mm; text-align: center }
.pc i { display: block; width: 14mm; height: 14mm; border-radius: 50%; margin: 0 auto; box-shadow: inset 0 -1.6mm 3mm rgba(0,0,0,.18), inset 0 1.2mm 2.4mm rgba(255,255,255,.4), 0 .8mm 2mm rgba(0,0,0,.14); border: .3mm solid rgba(0,0,0,.08) }
.pc span { display: block; font-size: 7.2pt; font-weight: 600; color: ${INCHIOSTRO}; margin-top: 1.3mm; line-height: 1.15 }</style>`;
  return pagina(`${css}
<div style="display:flex;gap:6mm;align-items:stretch"><div style="flex:1"><div class="occhiello">Colori</div><h1 style="margin-top:1.5mm">Dello stesso colore del serramento</h1>
<p style="margin-top:2.4mm;color:#4a4f55">Il profilo della zanzariera si sceglie in tre famiglie di colore: le tinte di cartella e tutte le RAL, le tinte speciali e gli effetti legno. Così sparisce sul serramento, sul muro o sulla persiana.</p></div>
<div style="flex:none;width:58mm;height:60mm;border-radius:2.6mm;${sfondo}"></div></div>
${fasce}
<div class="box" style="margin-top:5mm;--acc:${ARANCIO_SCURO}"><h4>Accessori in vista abbinati</h4><p>${T(C.colori.accessori)}</p></div>
<p class="nota">I pallini indicano il passaggio di fascia di prezzo fra le tre famiglie. Pastiglie stampate indicative: fa fede la mazzetta colori del consulente.</p>`,
  { testa: testa("<b>Colori</b>") });
}

async function accessori(): Promise<string> {
  const voci = (await Promise.all(C.accessori.map(async (a) => `<div class="ac"><i style="${suBianco(a.file) ? await disegno(a.file, 420, "#f2efe8", 0.8) : await foto(a.file, 500)}"></i><b>${T(a.nome)}</b><p>${T(a.testo)}</p></div>`))).join("");
  const css = `<style>.acs { display: grid; grid-template-columns: repeat(4, 1fr); gap: calc(var(--k)*4.5mm) 3.4mm; margin-top: 5mm } .ac i { display: block; height: calc(var(--k)*40mm); border-radius: 2mm } .ac b { display: block; font-size: calc(var(--k)*9.8pt); color: ${INCHIOSTRO}; margin-top: 1.6mm } .ac p { font-size: calc(var(--k)*8.2pt); color: #4a4f55; line-height: 1.34; margin-top: .3mm }</style>`;
  return pagina(`${css}<div class="occhiello">Accessori e comfort</div><h1 style="margin-top:1.5mm">I dettagli che si sentono ogni giorno</h1>
<div class="acs">${voci}</div>
<p class="nota">Non tutti gli accessori sono disponibili su tutti i modelli: il consulente ti indica quali si possono avere sulla zanzariera che scegli.</p>`,
  { testa: testa("<b>Accessori e comfort</b>") });
}

async function montaggio(): Promise<string> {
  const voci = (await Promise.all(C.montaggio.map(async (m) => `<div class="mt"><i style="${await disegno(m.file, 600, "#f2efe8", 1.2)}"></i><b>${T(m.nome)}</b><p>${T(m.testo)}</p></div>`))).join("");
  const passi = C.misure.map((p, i) => `<div class="ps"><span>${i + 1}</span><p>${T(p)}</p></div>`).join("");
  const f = await foto("finestra-incasso.jpg", 1000, "center 40%");
  const css = `<style>.mts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.4mm; margin-top: 4mm } .mt i { display: block; height: 44mm; border-radius: 2mm } .mt b { display: block; font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO}; margin-top: 1.6mm } .mt p { font-size: calc(var(--k)*8.4pt); color: #4a4f55; line-height: 1.38; margin-top: .4mm }
.ps { display: flex; gap: 3mm; align-items: flex-start; margin-top: 2.8mm } .ps span { flex: none; width: 7mm; height: 7mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; text-align: center; line-height: 7mm; font-size: 10pt } .ps p { font-size: calc(var(--k)*9.6pt); color: #3a3f45 }</style>`;
  return pagina(`${css}<div class="occhiello">Montaggio</div><h1 style="margin-top:1.5mm">Quattro modi di montarla, uno giusto per ogni vano</h1>
<div class="mts">${voci}</div>
<div style="display:flex;gap:6mm;margin-top:7mm;align-items:stretch">
  <div style="flex:1"><div class="occhiello">Misure e posa</div><h2 style="margin-top:1mm">Ci pensiamo noi, dall'inizio alla fine</h2>${passi}</div>
  <div style="flex:none;width:62mm;border-radius:2.6mm;${f}"></div>
</div>`, { testa: testa("<b>Montaggio e misure</b>") });
}

async function cura(): Promise<string> {
  const [a, b] = await Promise.all([foto("bora-dettaglio.jpg", 1100), foto("vera-cassonetto.jpg", 900)]);
  const voci = C.cura.map((c) => `<div class="cu"><b>${T(c.nome)}</b><p>${T(c.testo)}</p></div>`).join("");
  const passi = C.cambioRete.passi.map((p, i) => `<div class="ps"><span>${i + 1}</span><p>${T(p)}</p></div>`).join("");
  const css = `<style>.cus { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 6mm; margin-top: 3mm } .cu { border-top: .8mm solid ${ARANCIO}; padding-top: 2mm } .cu b { font-size: 10.4pt; color: ${INCHIOSTRO} } .cu p { font-size: 8.8pt; color: #4a4f55; margin-top: .6mm }
.ps { display: flex; gap: 3mm; align-items: flex-start; margin-top: 2.6mm } .ps span { flex: none; width: 7.5mm; height: 7.5mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; text-align: center; line-height: 7.5mm; font-size: 10.5pt } .ps p { font-size: 10pt; color: #3a3f45; padding-top: .6mm }</style>`;
  return pagina(`${css}
<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:3mm;height:82mm"><div style="border-radius:2.6mm;${a}"></div><div style="border-radius:2.6mm;${b}"></div></div>
<div class="occhiello" style="margin-top:5mm">Cura</div><h2 style="margin-top:1mm">Poche attenzioni, tanti anni</h2>
<div class="cus">${voci}</div>
<div class="occhiello" style="margin-top:6mm">Servizio cambio rete</div><h1 style="margin-top:1.2mm">${T(C.cambioRete.titolo)}</h1>
<p style="margin-top:2.4mm;color:#3a3f45;font-size:10.4pt">${T(C.cambioRete.testo)}</p>
<div style="margin-top:1mm">${passi}</div>`, { testa: testa("<b>Cura e cambio rete</b>") });
}

function confronto(): string {
  const righe = GRUPPI.map(({ g, sistemi }) => `<tr class="sezr"><td colspan="6" style="color:${ACCENTO[g.chiave]}">${T(g.nome)}</td></tr>${sistemi.map((s) => {
    const c = s.confronto;
    return `<tr><td><span class="mat" style="background:${ACCENTO[g.chiave]}"></span><b>${T(s.nome)}</b></td><td>${pallini(s.fascia, ACCENTO[g.chiave])}</td><td>${T(c.per)}</td><td>${T(c.apertura)}</td><td>${T(c.rete)}</td><td>${T(c.ideale)}</td></tr>`;
  }).join("")}`).join("");
  const sintesi: [string, string][] = [["Soglia senza gradino", "Plissé, Bora, Antarex"], ["Vento forte", "Irene, Bora"], ["Grandi vetrate", "Plissé, Irene 65, pannelli scorrevoli"], ["Animali", "Antarex con sportellino, reti antigraffio"], ["Invisibile", "Da incasso, Bora Incas, Irene Incas"], ["Anche ombra o buio", "Verticali, incasso e Irene con telo"]];
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.6pt; text-align: left; padding: 1.8mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: calc(var(--k)*8.2pt); padding: calc(var(--k)*1.7mm) 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.28 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO}; font-size: calc(var(--k)*8.8pt) } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.4pt; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 800; padding: 1.4mm 2mm } .conf .dots i { width: 1.9mm; height: 1.9mm } .conf .dots { gap: .6mm }
.sin { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2.4mm; margin-top: 3mm } .sin div { background: ${CREMA}; border-radius: 2mm; padding: 2.4mm 3mm } .sin b { display: block; font-size: 9.4pt; color: ${ARANCIO_SCURO} } .sin span { font-size: 8.6pt; color: #3a3f45 }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Tutte le zanzariere, una accanto all'altra</h1>
<table class="conf" style="margin-top:4mm"><tr><th style="width:36mm">Famiglia</th><th>Fascia</th><th>Per</th><th>Come si apre</th><th>Rete di serie</th><th>Ideale per</th></tr>${righe}</table>
<div class="occhiello" style="margin-top:7mm">Se ti serve…</div>
<div class="sin">${sintesi.map(([a, b]) => `<div><b>${T(a)}</b><span>${T(b)}</span></div>`).join("")}</div>
<p class="nota">Misure massime, reti e accessori dipendono dal modello e dalla versione: il consulente verifica la fattibilità sul posto.</p>`,
  { testa: testa("<b>A confronto</b>") });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle zanzariere, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di modello, rete e colore, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>`,
  { testa: testa("<b>Glossario</b>") });
}

async function retro(): Promise<string> {
  const f = await img("bora-top-esterno.jpg", 1600);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${f});background-position:center 55%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
  <p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo zanzariere, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
export const PAGINE_CATALOGO_ZANZARIERE = 25;
async function main() {
  // 1 copertina, 2 manifesto, 3 come scegliere, 4 come si aprono, 5 apertura finestre, 6 Pratik, 7 verticali, 8 verticali in casa, 9 incasso,
  // 10 apertura porte, 11 Irene, 12 pannelli, 13 plissé, 14 configurazioni plissé, 15 Bora, 16 Bora in casa, 17 Antarex, 18 reti, 19 colori,
  // 20 accessori, 21 montaggio, 22 cura e cambio rete, 23 confronto, 24 glossario, 25 retro
  const pag: Record<string, number> = { pratik: 6, verticali: 7, incasso: 9, pannelli: 11, irene: 12, plisse: 13, bora: 15, antarex: 17, reti: 18, montaggio: 21, confronto: 23 };
  const html: string[] = [];
  html.push(await copertina());
  html.push(await manifesto(pag));
  html.push(scegliere(pag));
  html.push(comeSiApre(pag));
  html.push(await apertura("finestre", 1, "finestre.jpg", "62% center"));
  html.push(await sistema(SIS("pratik")));
  html.push(await sistema(SIS("verticali")));
  html.push(await galleria({ gruppo: "finestre", testa: "Per le finestre · <b>Verticali in casa</b>", occhiello: "Verticali a molla in casa", frase: "Si abbassa la sera, si rialza al mattino",
    testo: "Il cassonetto sta sopra la finestra, sottile e del colore del serramento; la rete scende fino al davanzale e la barra si appoggia con lo spazzolino. Quando la rialzi, la finestra torna libera come prima.",
    foto: [["vera-soggiorno.jpg", "center"], ["vera-finestre.jpg", "center"], ["vera-cassonetto.jpg", "center"], ["finestra-incasso.jpg", "center 35%"]] }));
  html.push(await sistema(SIS("incasso")));
  html.push(await apertura("porte", 2, "porte.jpg", "70% center"));
  html.push(await sistema(SIS("pannelli")));
  html.push(await sistema(SIS("irene")));
  html.push(await plisse());
  html.push(await plisseConfigurazioni());
  html.push(await sistema(SIS("bora")));
  html.push(await galleria({ gruppo: "porte", testa: "Per porte-finestre e porte · <b>Bora in casa</b>", occhiello: "Bora in casa", frase: "Si attraversa senza accorgersene",
    testo: "La guida a terra è un filo di alluminio: niente gradino per i bambini, per il robot aspirapolvere o per chi cammina con il bastone. La rete si ferma dove la lasci e resta tesa anche quando sul terrazzo tira vento.",
    foto: [["bora-orienta.jpg", "center"], ["bora-soggiorno.jpg", "center"], ["bora-piscina.jpg", "center"], ["bora-mare.jpg", "center"]] }));
  html.push(await sistema(SIS("antarex")));
  html.push(await reti());
  html.push(await colori());
  html.push(await accessori());
  html.push(await montaggio());
  html.push(await cura());
  html.push(confronto());
  html.push(glossario());
  html.push(await retro());
  if (numero !== PAGINE_CATALOGO_ZANZARIERE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_CATALOGO_ZANZARIERE}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo zanzariere P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
  const file = path.join(radice, "public", FILE_CATALOGO_ZANZARIERE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
if (process.argv[1]?.endsWith("genera_catalogo_zanzariere.ts")) main();
