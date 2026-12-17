// Genera il «Catalogo pergole P&C» unico (Ugo 17/12/2026: «crea un catalogo di tutte le pergole, metti anima e cuore, che al cliente rimanga impressa
// l'immagine e il prodotto»): copertina a tutta pagina, manifesto, come scegliere, confronto, poi per ogni pergola un'apertura emozionale (foto al vivo o
// disegno su fondo pieno, racconto in corsivo) e una pagina tecnica (dati, installazioni, colori, optional, versioni, «ideale per»), con separatori per
// tende a pergola, pergole in alluminio e bioclimatiche, coperture All Season; glossario e retro. Ordine dal prezzo più basso; nessun prezzo e nessun fornitore.
// Uso: npx tsx scripts/listini/genera_catalogo_pergole.ts [testi.json]   (di serie scripts/listini/catalogo-pergole-testi.json: per cambiare un testo si
// modifica quel file e si rilancia; serve Playwright, pdftoppm e sharp). Foto e disegni in public/immagini/catalogo-pergole/ (già ripuliti, senza marchi
// di terzi) e public/immagini/<serie>/. Esce in public/cataloghi/catalogo-pergole/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-pergole";
export const FILE_CATALOGO_PERGOLE = `/cataloghi/${SLUG}/Catalogo-pergole-PC.pdf`;

// ---------- contenuti ----------
type Serie = {
  chiave: string; nome: string; famiglia: string; fascia: number; claim: string; racconto: string; punti: string[];
  dati: [string, string][]; installazioni: string[]; colori: string; optional?: string;
  versioni?: { nome: string; nota: string }[]; idealePer: string;
  confronto: { copertura: string; pioggia: string; luce: string; misuraMax: string; motore: string };
};
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  glossario: { termine: string; spiegazione: string }[];
  serie: Serie[];
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-pergole-testi.json", "utf8"));
const S = (k: string) => C.serie.find((s) => s.chiave === k)!;
const TELI = ["nuvola", "lucilla", "panarea"].map(S);
const ALLUMINIO = ["tempra", "wawe", "raincover", "solaria", "cielo", "aurora"].map(S);
const ALLSEASON = ["nubes"].map(S);
const PERGOLE = [...TELI, ...ALLUMINIO, ...ALLSEASON];

// ---------- colori: palette P&C, toni caldi per i teli, salvia/grigio per le bioclimatiche, antracite per Tempra e Cielo ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee", SABBIA = "#f1e6d6";
const ACCENTO: Record<string, string> = {
  nuvola: "#c27a45", lucilla: "#a9623a", panarea: "#8f5a3a",
  tempra: "#2f353b", wawe: "#6f8a76", raincover: "#62786f", solaria: "#5b7a64", cielo: "#2b3036", aurora: "#4d6857",
  nubes: "#3e6b75",
};
const FONDO: Record<string, string> = { nuvola: "#f4e7d7", lucilla: "#efe0cf", panarea: "#ebdccb" };

// ---------- immagini (ridotte e in JPEG, così il PDF resta leggero) ----------
const cache = new Map<string, string>();
async function img(rel: string, lato = 1600, opz: { png?: boolean } = {}): Promise<string> {
  const k = `${rel}@${lato}${opz.png ? "p" : ""}`;
  if (cache.has(k)) return cache.get(k)!;
  const base = sharp(readFileSync(path.join(radice, "public", rel))).resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true });
  const uri = opz.png
    ? `data:image/png;base64,${(await base.flatten({ background: "#ffffff" }).grayscale().png({ compressionLevel: 9, palette: true, colours: 16 }).toBuffer()).toString("base64")}`
    : `data:image/jpeg;base64,${(await base.flatten({ background: "#ffffff" }).jpeg({ quality: 78, progressive: true, mozjpeg: true }).toBuffer()).toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const CP = "immagini/catalogo-pergole";
/** Immagine d'apertura: `foto` = al vivo; altrimenti `disegno` su fondo pieno (moltiplicato, così il bianco sparisce). */
const APERTURA: Record<string, { foto?: string; disegno?: string; pos?: string }> = {
  nuvola: { disegno: `${CP}/disegno-nuvola-isola.png` },
  lucilla: { disegno: `${CP}/lucilla-render.jpg` },
  panarea: { disegno: `${CP}/panarea-render.jpg` },
  tempra: { foto: `${CP}/tempra-giardino.jpg`, pos: "center 85%" },
  wawe: { foto: `${CP}/wawe-giardino.jpg`, pos: "center 55%" },
  raincover: { foto: `${CP}/raincover-piscina.jpg`, pos: "center 50%" },
  solaria: { foto: `${CP}/solaria-piscina.jpg`, pos: "center 55%" },
  cielo: { foto: `${CP}/cielo-piscina.jpg`, pos: "center 50%" },
  aurora: { foto: `${CP}/aurora-tramonto.jpg`, pos: "center 55%" },
  nubes: { foto: `${CP}/nubes-alto.jpg`, pos: "center 50%" },
};
/** Galleria della pagina tecnica: disegni delle installazioni (d) o foto (f). */
const GALLERIA: Record<string, { src: string; nome: string; tipo: "d" | "f" }[]> = {
  nuvola: [["parete", "A parete"], ["isola", "A isola"], ["patio", "Patio a soffitto"], ["nl140", "NL140"]].map(([f, n]) => ({ src: `${CP}/disegno-nuvola-${f}.png`, nome: n, tipo: "d" as const })),
  lucilla: [["parete", "A parete"], ["isola", "A isola"], ["patio", "Patio"], ["tiranti", "Patio con tiranti"], ["trapezoidale", "Trapezoidale"]].map(([f, n]) => ({ src: `${CP}/disegno-lucilla-${f}.png`, nome: n, tipo: "d" as const })),
  panarea: [["parete", "A parete"], ["isola", "A isola"], ["patio", "Patio"]].map(([f, n]) => ({ src: `${CP}/disegno-panarea-${f}.png`, nome: n, tipo: "d" as const })),
  tempra: [["a701", "Tempra base"], ["a703", "Tempra 245"], ["a705", "Tempra Maxy"], ["a707", "Tempra Maxy 260"]].map(([f, n]) => ({ src: `immagini/tempra/${f}.jpg`, nome: n, tipo: "f" as const })),
  wawe: [{ src: "immagini/wawe/wawe_struttura_singola.png", nome: "Struttura singola", tipo: "d" }, { src: "immagini/wawe/wawe_struttura_doppia.png", nome: "Struttura doppia", tipo: "d" }],
  raincover: [{ src: "immagini/raincover/raincover_struttura.png", nome: "Struttura a parete", tipo: "d" }, { src: "immagini/raincover/raincover_doppia.png", nome: "Struttura doppia", tipo: "d" }],
  solaria: [{ src: "immagini/solaria/solaria_parete.png", nome: "A parete", tipo: "d" }, { src: "immagini/solaria/solaria_patio.png", nome: "Patio", tipo: "d" }],
  cielo: [{ src: `${CP}/cielo-ristorante.jpg`, nome: "Lamelle aperte", tipo: "f" }, { src: `${CP}/cielo-lamelle.jpg`, nome: "Le lamelle", tipo: "f" }, { src: `${CP}/cielo-led.jpg`, nome: "Luce LED perimetrale", tipo: "f" }],
  aurora: [{ src: "immagini/aurora/aurora_parete.png", nome: "A parete", tipo: "d" }, { src: "immagini/aurora/aurora_isola.png", nome: "A isola", tipo: "d" }, { src: "immagini/aurora/aurora_patio.png", nome: "Patio", tipo: "d" }],
  nubes: [{ src: `${CP}/nubes-mare.jpg`, nome: "Vista mare", tipo: "f" }, { src: `${CP}/nubes-interno.jpg`, nome: "Giardino d'inverno", tipo: "f" }, { src: `${CP}/nubes-giardino.jpg`, nome: "Copertura vetrata", tipo: "f" }],
};

// ---------- pezzi comuni ----------
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const pallini = (n: number, colore = ARANCIO, spento = "#e3ded3") =>
  n > 0 ? `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i style="background:${i <= n ? colore : spento}"></i>`).join("")}</span>` : "";
const chip = (t: string, colore: string) => `<span class="chip" style="background:${colore}">${esc(t)}</span>`;
const n2 = (i: number) => String(i).padStart(2, "0");
let numero = 0;
function pagina(corpo: string, opz: { classe?: string; senzaPiede?: boolean; testa?: string; stile?: string; piedeChiaro?: boolean } = {}): string {
  numero++;
  const testa = opz.testa ? `<div class="testa">${logo(11)}<span>${opz.testa}</span></div>` : "";
  const piede = opz.senzaPiede ? "" : `<div class="foot${opz.piedeChiaro ? " chiaro" : ""}"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${opz.classe ?? ""}" style="${opz.stile ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}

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
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt } .foot.chiaro { color: rgba(255,255,255,.75); border-top-color: rgba(255,255,255,.3) } .foot.chiaro b { color: #fff }
.serif { font-family: "Crimson Text", Georgia, serif }
h1 { font-size: calc(var(--k) * 28pt); line-height: 1.08; color: ${INCHIOSTRO}; letter-spacing: -.3px }
h2 { font-size: calc(var(--k) * 19pt); color: ${INCHIOSTRO}; letter-spacing: -.2px }
.occhiello { font-size: 8.5pt; letter-spacing: 2.4px; text-transform: uppercase; color: var(--acc, ${ARANCIO_SCURO}); font-weight: 700 }
p { font-size: calc(var(--k) * 10.4pt); line-height: 1.5 }
.dots { display: inline-flex; gap: 1.2mm; vertical-align: middle } .dots i { width: 2.8mm; height: 2.8mm; border-radius: 50%; display: inline-block }
.chip { display: inline-block; color: #fff; font-size: 7.6pt; font-weight: 700; letter-spacing: .7px; text-transform: uppercase; padding: 1mm 2.8mm; border-radius: 4mm; vertical-align: middle }
/* apertura della serie */
.foto { position: absolute; left: 0; right: 0; top: 0; background-size: cover; background-repeat: no-repeat }
.velo { position: absolute; left: 0; right: 0; }
.ap-testo { position: absolute; left: 15mm; right: 15mm; bottom: 22mm; color: #fff }
.ap-num { font-size: 64pt; font-weight: 800; line-height: .9; letter-spacing: -2px; opacity: .9 }
.ap-nome { font-size: 50pt; font-weight: 800; line-height: 1; letter-spacing: -1px; margin-top: 2mm }
.ap-claim { font-size: 15pt; font-weight: 600; margin-top: 3mm; line-height: 1.25 }
.ap-racconto { font-size: 16pt; line-height: 1.5; margin-top: 6mm; font-style: italic; max-width: 165mm }
/* pagina tecnica */
.sez { font-size: calc(var(--k) * 10pt); font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*4.6mm) 0 2mm; padding-left: 2.8mm; border-left: 1.1mm solid var(--acc) }
table { border-collapse: collapse; width: 100% }
table.dati th { width: 36%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.9pt); padding: calc(var(--k) * 1.7mm) 2.6mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 9.1pt); padding: calc(var(--k) * 1.7mm) 2.6mm; border-bottom: .3mm solid #ebe7df; line-height: 1.35 }
.galleria { display: grid; gap: 3mm }
.gal { border-radius: 2mm; overflow: hidden; border: .3mm solid #ece7dc; background: #fff }
.gal .im { height: calc(var(--k) * 30mm); background-position: center; background-repeat: no-repeat }
.gal.d .im { background-size: contain; margin: 2mm } .gal.f .im { background-size: cover }
.gal span { display: block; font-size: calc(var(--k) * 7.6pt); text-align: center; padding: 1.2mm 1mm 1.6mm; color: ${INCHIOSTRO}; font-weight: 600; background: #faf9f6; border-top: .3mm solid #f0ece4 }
.punti { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*2.2mm) 6mm }
.punti li { font-size: calc(var(--k) * 9.4pt); line-height: 1.38; padding-left: 7mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.2mm; width: 4.6mm; height: 4.6mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.55mm; top: .75mm; width: 1.2mm; height: 2.2mm; border: solid #fff; border-width: 0 .45mm .45mm 0; transform: rotate(45deg) }
.due { display: grid; grid-template-columns: 1fr 1fr; gap: 3.5mm }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.8mm) 3.4mm }
.box h4 { font-size: calc(var(--k) * 9.4pt); color: var(--acc); margin-bottom: 1mm }
.box p { font-size: calc(var(--k) * 8.8pt); line-height: 1.4 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(38mm, 1fr)); gap: 2.6mm }
.ver { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*2.2mm) 3mm }
.ver b { display: block; font-size: calc(var(--k) * 9.2pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8.3pt); color: #5c6166; line-height: 1.35 }
.ideale { position: absolute; left: 0; right: 0; bottom: 0; background: var(--acc); color: #fff; border-radius: 2.5mm; padding: 4mm 5mm; display: flex; gap: 4mm; align-items: center }
.ideale small { font-size: 7.8pt; letter-spacing: 1.8px; text-transform: uppercase; opacity: .85; white-space: nowrap; font-weight: 700 }
.ideale p { font-size: calc(var(--k) * 11pt); font-weight: 600; line-height: 1.35 }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const foto = await img(`${CP}/nubes-mare.jpg`, 1600);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:42% center"></div>
<div class="velo" style="top:0;height:70mm;background:linear-gradient(180deg,rgba(255,255,255,.94) 0%,rgba(255,255,255,.7) 45%,rgba(255,255,255,0) 100%)"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(18,24,30,.88) 0%,rgba(18,24,30,.55) 55%,rgba(18,24,30,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm">${logo(24)}</div>
<div style="position:absolute;right:15mm;top:15mm;font-size:8.5pt;color:#4a4f55;letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:${INCHIOSTRO}">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Catalogo</div>
  <div style="font-size:58pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${esc(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:160mm;opacity:.95">${esc(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. +39 011 198 874 97</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifestoFoto(): Promise<string> {
  const foto = await img(`${CP}/cielo-ristorante.jpg`, 1600);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:center"></div>
<div class="velo" style="bottom:0;height:170mm;background:linear-gradient(0deg,rgba(18,24,30,.9) 0%,rgba(18,24,30,.6) 50%,rgba(18,24,30,0) 100%)"></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:26mm;color:#fff">
  <div class="occhiello" style="color:${ARANCIO}">Il nostro manifesto</div>
  <div class="serif" style="font-size:50pt;font-style:italic;line-height:1.02;margin-top:3mm">${esc(C.manifesto.titolo)}</div>
</div>`, { classe: "vivo", piedeChiaro: true });
}

async function manifestoTesto(pag: Record<string, number>): Promise<string> {
  const voci = await Promise.all(PERGOLE.map(async (s, i) => {
    const a = APERTURA[s.chiave];
    const src = a.foto ?? a.disegno!;
    const u = await img(src, 360);
    const bg = a.foto ? `background:url(${u}) center/cover` : `background:${FONDO[s.chiave] ?? SABBIA} url(${u}) center/contain no-repeat;background-blend-mode:multiply`;
    return `<div class="iv"><div class="th" style="${bg}"></div><div class="tx"><span class="n" style="color:${ACCENTO[s.chiave]}">${n2(i + 1)}</span><b>${esc(s.nome)}</b><small>${esc(s.famiglia)}</small></div>${pallini(s.fascia)}<span class="p">${pag[s.chiave]}</span></div>`;
  }));
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: 1.5mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 22mm; height: 13mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1 } .iv .n { font-weight: 800; font-size: 9.5pt; margin-right: 2mm } .iv b { font-size: 11pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.4pt; color: #8a8f95; letter-spacing: .4px; text-transform: uppercase; margin-top: .4mm }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt }</style>`;
  return pagina(`${css}
<div class="serif" style="font-size:16.5pt;line-height:1.5;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:6mm">${esc(C.manifesto.testo)}</div>
<div class="occhiello" style="margin-top:9mm">Le nostre pergole · dalla più semplice alla più evoluta</div>
<div style="margin-top:2mm">${voci.join("")}</div>
<p class="nota" style="margin-top:3mm">I pallini indicano la fascia, dalla soluzione più accessibile ${pallini(1)} alla più prestigiosa ${pallini(5)}. Il prezzo dipende da misure, installazione e finiture: lo prepara il tuo consulente P&amp;C.</p>`,
  { testa: "Catalogo pergole P&amp;C · <b>Manifesto e indice</b>" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${esc(q.domanda)}</b><p>${esc(q.risposta)}</p></div></div>`).join("");
  const scala = PERGOLE.filter((s) => s.fascia > 0).map((s, i) => {
    const acc = ACCENTO[s.chiave];
    return `<div class="sc"><span class="n" style="color:${acc}">${n2(i + 1)}</span><span class="nm"><b>${esc(s.nome)}</b></span><span class="cl">${esc(s.claim)}</span>${pallini(s.fascia)}<span class="p">pag. ${pag[s.chiave]}</span></div>`;
  }).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.8mm) 3.4mm } .qa > span { flex: none; width: 6.5mm; height: 6.5mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.5mm }
.qa b { font-size: calc(var(--k)*10pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .8mm } .qa p { font-size: calc(var(--k)*8.9pt); line-height: 1.42; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm } .qas .qa:last-child:nth-child(odd) { grid-column: span 2 }
.sc { display: flex; align-items: center; gap: 3mm; padding: calc(var(--k)*1.7mm) 0; border-bottom: .3mm solid #efeae0 } .sc .n { font-weight: 800; font-size: 11pt; width: 7mm }
.sc .nm { width: 30mm } .sc .nm b { font-size: 10.6pt; color: ${INCHIOSTRO} } .sc .cl { flex: 1; font-size: 8.8pt; color: #5c6166; line-height: 1.3; font-style: italic }
.sc .p { width: 14mm; text-align: right; font-size: 8pt; color: #8a8f95 }
.freccia { display: flex; justify-content: space-between; font-size: 7.6pt; letter-spacing: 1.5px; text-transform: uppercase; color: #8a8f95; font-weight: 700; margin-top: 2mm; padding: 1.5mm 0; border-top: .6mm solid; border-image: linear-gradient(90deg, #f8dca5, ${ARANCIO_SCURO}) 1 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:2mm">Cinque domande per trovare la tua pergola</h1>
<div class="qas" style="margin-top:5mm">${qa}</div>
<div class="occhiello" style="margin-top:7mm">La scala</div><h2 style="margin-top:1.5mm">Dalla più accessibile alla più prestigiosa</h2>
<div style="margin-top:3mm">${scala}</div>
<div class="freccia"><span>Più accessibile</span><span>Più prestigiosa</span></div>
<p class="nota">In fondo al catalogo trovi anche Nubes, la copertura All Season per creare un giardino d'inverno con le vetrate.</p>`, { testa: "Catalogo pergole P&amp;C · <b>Come scegliere</b>" });
}

async function confronto(): Promise<string> {
  const foto = await img(`${CP}/solaria-piscina.jpg`, 1400);
  const righe = (lista: Serie[]) => lista.map((s) => {
    const c = s.confronto;
    return `<tr><td><span class="mat" style="background:${ACCENTO[s.chiave]}"></span><b>${esc(s.nome)}</b></td><td>${esc(c.copertura)}</td><td>${esc(c.pioggia)}</td><td>${esc(c.luce)}</td><td>${esc(c.misuraMax)}</td><td>${esc(c.motore)}</td><td>${pallini(s.fascia)}</td></tr>`;
  }).join("");
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.8pt; text-align: left; padding: 2.4mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: 8.3pt; padding: 2.2mm 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.32 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO}; font-size: 9pt } .mat { display: inline-block; width: 2.6mm; height: 2.6mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.6pt; letter-spacing: 1.6px; text-transform: uppercase; color: ${ARANCIO_SCURO}; font-weight: 700; padding: 1.8mm 2mm }
table.conf .dots i { width: 2.2mm; height: 2.2mm } table.conf .dots { gap: .8mm }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:2mm">Le pergole una accanto all'altra</h1>
<table class="conf" style="margin-top:6mm"><tr><th style="width:27mm">Pergola</th><th>Copertura</th><th>Con la pioggia</th><th>Luce</th><th>Misure massime</th><th>Motore</th><th style="width:19mm">Fascia</th></tr>
<tr class="sezr"><td colspan="7">Tende a pergola</td></tr>${righe(TELI)}
<tr class="sezr"><td colspan="7">Pergole in alluminio e bioclimatiche</td></tr>${righe(ALLUMINIO)}
<tr class="sezr"><td colspan="7">Coperture All Season</td></tr>${righe(ALLSEASON)}</table>
<p class="nota">«—» = non previsto per quel modello. Le misure massime sono quelle del singolo modulo o della configurazione indicata nelle sue pagine; si possono affiancare più moduli.</p>
<div style="position:absolute;left:0;right:0;bottom:0;height:62mm;border-radius:2.5mm;background:url(${foto}) center 60%/cover no-repeat"></div>
<div style="position:absolute;left:0;right:0;bottom:0;height:62mm;border-radius:2.5mm;background:linear-gradient(90deg,rgba(20,26,32,.75) 0%,rgba(20,26,32,0) 60%)"></div>
<div class="serif" style="position:absolute;left:7mm;bottom:9mm;color:#fff;font-size:17pt;font-style:italic;line-height:1.3;max-width:95mm">Ogni pergola è fatta su misura: il tuo consulente ti aiuta a scegliere quella giusta per la tua casa.</div>`,
  { testa: "Catalogo pergole P&amp;C · <b>A confronto</b>" });
}

async function separatore(titolo: string, occhiello: string, testo: string, lista: Serie[], colore: string, foto?: string): Promise<string> {
  const miniature = await Promise.all(lista.map(async (s) => {
    const a = APERTURA[s.chiave];
    const u = await img(a.foto ?? a.disegno!, 500);
    const bg = a.foto ? `background:url(${u}) center/cover` : `background:${FONDO[s.chiave] ?? SABBIA} url(${u}) center/82% no-repeat;background-blend-mode:multiply`;
    return `<div style="flex:1"><div style="height:34mm;border-radius:2mm;${bg};box-shadow:0 1.5mm 4mm rgba(0,0,0,.18)"></div><div style="color:#fff;font-weight:700;font-size:10.5pt;margin-top:2.2mm">${esc(s.nome)}</div><div style="color:rgba(255,255,255,.75);font-size:7.6pt;letter-spacing:.5px;text-transform:uppercase">${esc(s.famiglia)}</div></div>`;
  }));
  const fondo = foto ? `<div class="foto" style="height:297mm;background-image:url(${await img(foto, 1600)});background-position:center"></div><div class="velo" style="top:0;bottom:0;background:${colore};opacity:.82"></div>`
    : `<div class="velo" style="top:0;bottom:0;background:${colore}"></div>`;
  return pagina(`${fondo}
<div style="position:absolute;left:15mm;right:15mm;top:70mm;color:#fff">
  <div style="font-size:9pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.85">${esc(occhiello)}</div>
  <div style="font-size:44pt;font-weight:800;line-height:1.02;letter-spacing:-1px;margin-top:3mm">${esc(titolo)}</div>
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin:7mm 0"></div>
  <div class="serif" style="font-size:16pt;font-style:italic;line-height:1.45;max-width:160mm;opacity:.95">${esc(testo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:26mm;display:flex;gap:5mm">${miniature.join("")}</div>`, { classe: "vivo", piedeChiaro: true });
}

/** «In breve»: tre fatti chiave in fondo all'apertura (dal confronto). */
function inBreve(s: Serie): string {
  const f: [string, string][] = [["Con la pioggia", s.confronto.pioggia], ["Luce", s.confronto.luce], ["Misure massime", s.confronto.misuraMax]];
  return `<div style="position:absolute;left:15mm;right:15mm;bottom:19mm;display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;color:#fff">${f.map(([k, v]) =>
    `<div style="border-top:.5mm solid rgba(255,255,255,.35);padding-top:2.4mm"><div style="font-size:7.4pt;letter-spacing:1.6px;text-transform:uppercase;opacity:.7;font-weight:700">${esc(k)}</div><div style="font-size:11.5pt;font-weight:700;margin-top:1mm;line-height:1.25">${esc(v)}</div></div>`).join("")}</div>`;
}

async function apertura(s: Serie, n: number): Promise<string> {
  const a = APERTURA[s.chiave], acc = ACCENTO[s.chiave];
  if (a.foto) {
    // la foto intera in una fascia alta, alla sua proporzione (le foto sono orizzontali: tagliarle in verticale le sgranerebbe e perderebbe la pergola)
    const u = await img(a.foto, 1600);
    const meta = await sharp(readFileSync(path.join(radice, "public", a.foto))).metadata();
    const alta = Math.min(160, Math.round((210 / ((meta.width ?? 16) / (meta.height ?? 9))) * 1.32));
    return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:${alta}mm;background-image:url(${u});background-position:${a.pos ?? "center"}"></div>
<div class="velo" style="top:${alta - 22}mm;height:22mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.92);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div class="ap-num" style="position:absolute;right:15mm;top:12mm;color:#fff;text-shadow:0 1mm 4mm rgba(0,0,0,.4)">${n2(n)}</div>
<div class="ap-testo" style="top:${alta + 4}mm;bottom:auto">
  <div style="display:flex;align-items:center;gap:3mm">${chip(s.famiglia, "rgba(255,255,255,.18)")}${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.3)")}</div>
  <div class="ap-nome">${esc(s.nome)}</div>
  <div class="ap-claim" style="color:${ARANCIO}">${esc(s.claim)}</div>
  <div class="ap-racconto serif">${esc(s.racconto)}</div>
</div>
${inBreve(s)}`, { classe: "vivo", piedeChiaro: true });
  }
  // senza foto ambientata: il disegno grande su fondo pieno caldo
  const u = await img(a.disegno!, 1600);
  const fondo = FONDO[s.chiave] ?? SABBIA;
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${fondo}"></div>
<div style="position:absolute;left:12mm;right:12mm;top:28mm;height:126mm;background:url(${u}) center/contain no-repeat;mix-blend-mode:multiply"></div>
<div style="position:absolute;left:15mm;top:12mm">${logo(13)}</div>
<div class="ap-num" style="position:absolute;right:15mm;top:12mm;color:${acc}">${n2(n)}</div>
<div class="velo" style="bottom:0;height:134mm;background:${acc}"></div>
<div class="ap-testo" style="top:172mm;bottom:auto">
  <div style="display:flex;align-items:center;gap:3mm">${chip(s.famiglia, "rgba(0,0,0,.25)")}${pallini(s.fascia, ARANCIO, "rgba(255,255,255,.35)")}</div>
  <div class="ap-nome">${esc(s.nome)}</div>
  <div class="ap-claim" style="color:#ffe1ad">${esc(s.claim)}</div>
  <div class="ap-racconto serif">${esc(s.racconto)}</div>
</div>
${inBreve(s)}`, { classe: "vivo", piedeChiaro: true });
}

async function tecnica(s: Serie, sezione: string): Promise<string> {
  const acc = ACCENTO[s.chiave];
  const gal = GALLERIA[s.chiave] ?? [];
  const celle = await Promise.all(gal.map(async (g) => {
    const u = g.tipo === "d" ? await img(g.src, 700, { png: true }) : await img(g.src, 700);
    return `<div class="gal ${g.tipo}"><div class="im" style="background-image:url(${u})"></div><span>${esc(g.nome)}</span></div>`;
  }));
  const colonne = Math.min(gal.length, 5);
  const versioni = s.versioni?.length ? `<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${esc(v.nome)}</b><span>${esc(v.nota)}</span></div>`).join("")}</div>` : "";
  const inst = s.installazioni.map((i) => `<span style="display:inline-block;border:.3mm solid ${acc};color:${acc};border-radius:3mm;padding:.6mm 2.4mm;margin:0 1.2mm 1.2mm 0;font-size:calc(var(--k)*7.8pt);font-weight:600">${esc(i)}</span>`).join("");
  return pagina(`
<div style="display:flex;align-items:baseline;justify-content:space-between;gap:5mm"><h1 style="color:${acc}">${esc(s.nome)}</h1>${pallini(s.fascia)}</div>
<div class="occhiello" style="margin-top:1mm;color:#8a8f95">${esc(s.famiglia)}</div>
${celle.length ? `<div class="galleria" style="grid-template-columns:repeat(${colonne},1fr);margin-top:4mm">${celle.join("")}</div>` : ""}
<div style="margin-top:2.5mm">${inst}</div>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>
<div class="due" style="margin-top:3.5mm"><div class="box"><h4>Colori</h4><p>${esc(s.colori)}</p></div>${s.optional ? `<div class="box"><h4>Optional</h4><p>${esc(s.optional)}</p></div>` : ""}</div>
${versioni}
<div class="ideale"><small>Ideale per</small><p>${esc(s.idealePer)}</p></div>`,
  { testa: `Catalogo pergole P&amp;C · ${esc(sezione)} · <b>${esc(s.nome)}</b>`, stile: `--acc:${acc}` });
}

async function glossario(): Promise<string> {
  const foto = await img(`${CP}/raincover-piscina.jpg`, 1400);
  const voci = C.glossario.map((g) => `<div class="gl"><b>${esc(g.termine)}</b><p>${esc(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm 8mm; margin-top: 6mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.6mm } .gl b { font-size: calc(var(--k)*11.5pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9.8pt); margin-top: 1.2mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:2mm">Le parole delle pergole, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:10mm;background:${CREMA};border-radius:2.5mm;padding:5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:2mm">Sopralluogo e misure, progetto su misura, scelta di colori, tessuti e accessori, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>
<div style="position:absolute;left:0;right:0;bottom:0;height:60mm;border-radius:2.5mm;background:url(${foto}) center 55%/cover no-repeat"></div>`,
  { testa: "Catalogo pergole P&amp;C · <b>Glossario</b>" });
}

async function retro(): Promise<string> {
  const foto = await img(`${CP}/aurora-tramonto.jpg`, 1600);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${foto});background-position:center 60%"></div>
<div class="velo" style="top:110mm;height:40mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:34pt;font-style:italic;line-height:1.1">Vieni a vederle dal vero</div>
  <p style="font-size:11.5pt;margin-top:4mm;opacity:.88;line-height:1.55">Sotto una pergola vera capisci subito la differenza: la luce tra le lamelle, il fruscio del telo, la sensazione di un tetto sopra la testa. Ti aspettiamo in showroom.</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:10mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:14mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo pergole, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
async function main() {
  // 1 copertina, 2 foto manifesto, 3 manifesto e indice, 4 come scegliere, 5 confronto, 6 separatore teli, 2 pagine per tela,
  // separatore alluminio, 2 pagine per pergola in alluminio, separatore All Season, 2 pagine Nubes, glossario, retro
  const pag: Record<string, number> = {};
  let p = 7;
  for (const s of TELI) { pag[s.chiave] = p; p += 2; }
  p++;
  for (const s of ALLUMINIO) { pag[s.chiave] = p; p += 2; }
  p++;
  for (const s of ALLSEASON) { pag[s.chiave] = p; p += 2; }
  const totale = p + 1;

  const html: string[] = [];
  html.push(await copertina());
  html.push(await manifestoFoto());
  html.push(await manifestoTesto(pag));
  html.push(scegliere(pag));
  html.push(await confronto());
  let i = 0;
  html.push(await separatore("Tende a pergola", "Prima sezione", "Un telo che scorre, si apre e si chiude: la pergola più leggera, per avere ombra quando la vuoi e il cielo quando ti manca.", TELI, "#9a5a35"));
  for (const s of TELI) { html.push(await apertura(s, ++i)); html.push(await tecnica(s, "Tende a pergola")); }
  html.push(await separatore("Alluminio e bioclimatiche", "Seconda sezione", "Un tetto vero sopra la testa: pannelli coibentati per tutte le stagioni, lamelle che si orientano per dosare luce e aria, fino al tetto che si apre sul cielo.", ALLUMINIO, "#3f5548"));
  for (const s of ALLUMINIO) { html.push(await apertura(s, ++i)); html.push(await tecnica(s, "Alluminio e bioclimatiche")); }
  html.push(await separatore("All Season", "Terza sezione", "Chiudi tutto con le vetrate e vivi il giardino anche d'inverno: una stanza di luce, che d'estate si apre.", ALLSEASON, "#24434b", `${CP}/nubes-interno.jpg`));
  for (const s of ALLSEASON) { html.push(await apertura(s, ++i)); html.push(await tecnica(s, "All Season")); }
  html.push(await glossario());
  html.push(await retro());
  if (numero !== totale) throw new Error(`numerazione: ${numero} pagine, attese ${totale}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo pergole P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  // adatta i testi lunghi: rimpicciolisce il carattere della pagina (fino al 78%) finché il contenuto non sta nel riquadro e sopra «Ideale per»
  const ritocchi: string[] = await page.evaluate(`(() => {
    const note = [];
    document.querySelectorAll(".pag").forEach((pg, i) => {
      if (pg.classList.contains("vivo")) {
        const t = pg.querySelector(".ap-testo");
        if (t && (t.getBoundingClientRect().top < pg.getBoundingClientRect().top + 120 || t.getBoundingClientRect().bottom > pg.getBoundingClientRect().bottom - 64)) note.push("pagina " + (i + 1) + ": testo dell'apertura troppo lungo (ANCORA TROPPO LUNGO)");
        return;
      }
      const corpo = pg.querySelector(".corpo");
      const ideale = corpo.querySelector(".ideale");
      const troppo = () => {
        if (corpo.scrollHeight > corpo.clientHeight + 1) return true;
        if (!ideale) return false;
        const fine = ideale.getBoundingClientRect().top - 3;
        return [...corpo.children].some((c) => c !== ideale && c.tagName !== "STYLE" && c.getBoundingClientRect().bottom > fine);
      };
      const k0 = parseFloat(pg.style.getPropertyValue("--k")) || 1;
      let k = k0;
      while (troppo() && k > 0.78) { k = Math.round((k - 0.02) * 100) / 100; pg.style.setProperty("--k", String(k)); }
      if (k < k0) note.push("pagina " + (i + 1) + ": testo da " + Math.round(k0 * 100) + "% a " + Math.round(k * 100) + "%" + (troppo() ? " (ANCORA TROPPO LUNGO)" : ""));
    });
    return note;
  })()`);
  ritocchi.forEach((r) => console.log(r));
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(cartella, { recursive: true });
  const file = path.join(radice, "public", FILE_CATALOGO_PERGOLE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
main();
