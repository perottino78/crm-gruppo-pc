// Genera il «Catalogo tapparelle P&C» unico, rifatto nello stile dei cataloghi di serramenti, pergole, tende e zanzariere
// (Ugo 18/12/2026: «rifare quello delle tapparelle con lo stesso sistema e forma»). Quattro capitoli in ordine di prezzo d'ingresso al m²:
// PVC (Vega, Soleil), alluminio e acciaio coibentati (le classiche L14, L09, L08, L8P, L15 e l'acciaio C12, C09), linee di design
// (Ariel, Bicolore, Aléa, Zazà, Panoramica), sicurezza e frangisole (Secure E09-E13, Obliqua, Lupin); poi colori, comandi e motori con la guida
// alla scelta, accessori, misure e cura, confronto, glossario. Nessun prezzo (solo la fascia a pallini) e nessun nome del fornitore o di marchi di terzi.
// Uso: npx tsx scripts/listini/genera_catalogo_tapparelle.ts   (serve Playwright, pdftoppm e sharp). Testi in catalogo-tapparelle-testi.json,
// cartella colori in catalogo-tapparelle-colori.json, foto in public/immagini/catalogo-tapparelle/ (dal sito del fornitore, senza scritte né marchi;
// c-*.jpg = pastiglie colore), disegni nostri in tapparelle-disegni.ts. Dati della guida motori da src/lib/listini/catalogo-tapparelle.ts.
// Esce in public/cataloghi/catalogo-tapparelle/.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { coppiaConsigliata } from "../../src/lib/listini/catalogo-tapparelle";
import { esc, PIEDE_PC } from "./tapparelle-pagina";
import { anatomia, ICONE, misure as disegnoMisure } from "./tapparelle-disegni";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-tapparelle";
export const FILE_CATALOGO_TAPPARELLE = `/cataloghi/${SLUG}/Catalogo-tapparelle-PC.pdf`;
export const PAGINE_CATALOGO_TAPPARELLE = 30;

// ---------- contenuti ----------
type Sistema = {
  chiave: string; capitolo: string; nome: string; fascia: number; claim: string; descrizione: string; punti: string[]; foto: string; posFoto?: string;
  dettagli: [string, string][]; box?: { titolo: string; testo: string }; versioni: { nome: string; nota: string }[]; dati: [string, string][];
  confronto: { materiale: string; luce: string; plus: string; ideale: string };
};
type Profilo = { nome: string; file: string; stecca: string; larghezza: string; densita?: string; nota: string };
type Gruppo = { titolo: string; testo: string; fascia: number; profili: Profilo[] };
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  manifesto: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  capitoli: { chiave: string; nome: string; titolo: string; racconto: string; intro: string }[];
  sistemi: Sistema[];
  classiche: Gruppo; acciaio: Gruppo; secure: Gruppo;
  anatomia: { parti: { n: number; nome: string; testo: string }[]; densita: string; perche: { titolo: string; testo: string }[] };
  colori: { intro: string; nomiCategorie: Record<string, string> };
  comandi: { nome: string; testo: string; file: string }[];
  motori: { nome: string; testo: string }[];
  accessori: { nome: string; testo: string; file: string }[];
  misure: string[];
  rinnovo: { titolo: string; testo: string };
  cura: { nome: string; testo: string }[];
  glossario: { termine: string; spiegazione: string }[];
  chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(path.join(radice, "scripts/listini/catalogo-tapparelle-testi.json"), "utf8"));
type Tavolozza = Record<string, [string, string][]>;
const COL: { design: Tavolozza; pvc: Tavolozza; matt: [string, string][]; acciaio: Tavolozza; classicheTotale: number } =
  JSON.parse(readFileSync(path.join(radice, "scripts/listini/catalogo-tapparelle-colori.json"), "utf8"));

const SIS = (k: string) => C.sistemi.find((s) => s.chiave === k)!;
const CAP = (k: string) => C.capitoli.find((c) => c.chiave === k)!;
/** Ordine fisso: prezzo d'ingresso al m² (colore di base, media densità). */
const INDICE: { cap: string; voci: { chiave: string; nome: string; fascia: number; sub: string }[] }[] = [
  { cap: "pvc", voci: [SIS("vega"), SIS("soleil")].map((s) => ({ chiave: s.chiave, nome: s.nome, fascia: s.fascia, sub: s.claim })) },
  { cap: "coibentate", voci: [
    { chiave: "classiche", nome: "Le classiche", fascia: C.classiche.fascia, sub: "L14, L09, L08, L8P, L15 in alluminio coibentato" },
    { chiave: "acciaio", nome: "Acciaio", fascia: C.acciaio.fascia, sub: "C12 e C09, la stecca più robusta" }] },
  { cap: "design", voci: ["ariel", "bicolore", "alea", "zaza", "panoramica"].map(SIS).map((s) => ({ chiave: s.chiave, nome: s.nome, fascia: s.fascia, sub: s.claim })) },
  { cap: "sicurezza", voci: [
    { chiave: "secure", nome: "Secure", fascia: C.secure.fascia, sub: "La tapparella blindata in alluminio estruso" },
    ...["obliqua", "lupin"].map(SIS).map((s) => ({ chiave: s.chiave, nome: s.nome, fascia: s.fascia, sub: s.claim }))] },
];

// ---------- colori ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = { pvc: "#3f6f7d", coibentate: "#5b6b3f", design: "#8a5a3c", sicurezza: "#34424f" };

// ---------- immagini ----------
const CI = "immagini/catalogo-tapparelle";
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
/** Prodotto o dettaglio su fondo chiaro: multiply toglie il bianco/grigio del fondo. */
const disegno = async (f: string, lato: number, fondo = "#f2efe8", pad = 4) =>
  `background:${fondo} url(${await img(f, lato)}) center/contain no-repeat;background-blend-mode:multiply;background-origin:content-box;padding:${pad}mm`;
const foto = async (f: string, lato = 1300, pos = "center") => `background:url(${await img(f, lato)}) ${pos}/cover`;
const suBianco = (f: string) => /^(r|d|a)-/.test(f);
const tassello = async (f: string, lato = 600, pos = "center") => (suBianco(f) ? disegno(f, lato, "#f2efe8", 1.2) : foto(f, lato, pos));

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
const testa = (s: string) => `Catalogo tapparelle P&amp;C · ${s}`;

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
table.dati th { width: 34%; text-align: left; font-weight: 600; color: #555b61; background: #f3f2ef; font-size: calc(var(--k) * 8.4pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 8.6pt); padding: calc(var(--k) * 1.3mm) 2.4mm; border-bottom: .3mm solid #ebe7df; line-height: 1.32 }
.punti { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*1.6mm) 5mm }
.punti li { font-size: calc(var(--k) * 9pt); line-height: 1.36; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.4mm) 3.2mm }
.box h4 { font-size: calc(var(--k) * 9.4pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.8pt); line-height: 1.42 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(36mm, 1fr)); gap: 2.4mm }
.ver { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*1.8mm) 2.8mm }
.ver b { display: block; font-size: calc(var(--k) * 8.8pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8pt); color: #5c6166; line-height: 1.32 }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }
.det { display: grid; gap: 2.6mm } .det div { text-align: left } .det i { display: block; height: calc(var(--k)*34mm); border-radius: 1.8mm }
.det span { display: block; font-size: calc(var(--k)*7.6pt); color: #4a4f55; margin-top: 1mm; line-height: 1.2; font-style: italic }
.svgbox svg { display: block; width: 100%; height: auto; border-radius: 2mm }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const f = await img("copertina.jpg", 2200, 82);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${f});background-position:38% center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.62) 0%,rgba(14,20,28,.25) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:160mm;background:linear-gradient(0deg,rgba(12,18,24,.92) 0%,rgba(12,18,24,.55) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">PVC · Alluminio · Acciaio · Sicurezza</div>
  <div style="font-size:62pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

const MINI: Record<string, string> = { vega: "p-vega.jpg", soleil: "p-soleil.jpg", classiche: "r-l14.jpg", acciaio: "r-c09.jpg", ariel: "ariel-soggiorno.jpg", bicolore: "p-bicolore.jpg",
  alea: "alea-facciata.jpg", zaza: "p-zaza.jpg", panoramica: "panoramica-sera.jpg", secure: "r-e12.jpg", obliqua: "obliqua-terrazza.jpg", lupin: "p-lupin.jpg" };

async function manifesto(pag: Record<string, number>): Promise<string> {
  const f = await img("stecca-macro.jpg", 1800);
  const voci: [string, string, string, string][] = [
    ...INDICE.flatMap(({ cap, voci }) => voci.map((v) => [MINI[v.chiave], v.nome, `${CAP(cap).nome} · ${v.sub}`, v.chiave] as [string, string, string, string])),
    ["c-legno-rovere.jpg", "Colori, comandi e motori", "Oltre 70 colori, cinghia, argano, motore e domotica", "colori"],
    ["a-guide.jpg", "Accessori, misure e cura", "Guide, catenaccioli, cambio del telo", "accessori"],
    ["d-sez-densita.jpg", "Confronto e glossario", "Tutte le tapparelle a colpo d'occhio", "confronto"],
  ];
  const righe = (await Promise.all(voci.map(async ([fi, n, s, k], i) => {
    const st = suBianco(fi) ? await disegno(fi, 360, "#f1eee7", 0.4) : await foto(fi, 420);
    return `<div class="iv"><div class="th" style="${st}"></div><div class="tx"><span class="n">${n2(i + 1)}</span><b>${T(n)}</b><small>${T(s)}</small></div><span class="p">${pag[k]}</span></div>`;
  }))).join("");
  const css = `<style>.iv { display: flex; align-items: center; gap: 3.5mm; padding: .55mm 0; border-bottom: .3mm solid #efeae0 } .iv .th { width: 16mm; height: 8.6mm; border-radius: 1.6mm; flex: none }
.iv .tx { flex: 1; min-width: 0 } .iv .n { font-weight: 800; font-size: 9pt; margin-right: 2mm; color: ${ARANCIO_SCURO} } .iv b { font-size: 9.8pt; color: ${INCHIOSTRO} } .iv small { display: block; font-size: 7.2pt; color: #8a8f95; font-style: italic; margin-top: .1mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.iv .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt }</style>`;
  return pagina(`${css}
<div class="foto" style="height:84mm;background-image:url(${f});background-position:center 40%"></div>
<div class="velo" style="top:50mm;height:35mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:66mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:11.6pt;line-height:1.42;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:4mm">In questo catalogo · dalla più semplice alla più evoluta</div>
  <div style="margin-top:1mm">${righe}</div>
</div>`, { classe: "vivo" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.domanda)}</b><p>${T(q.risposta)}</p></div></div>`).join("");
  const mappa = INDICE.map(({ cap, voci }) => `<div class="mc" style="--acc:${ACCENTO[cap]}"><div class="mct">${T(CAP(cap).nome)}</div>${voci.map((v) =>
    `<div class="mv"><b>${T(v.nome)}</b>${pallini(v.fascia, ACCENTO[cap])}<span>pag. ${pag[v.chiave]}</span></div>`).join("")}</div>`).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.2mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .6mm } .qa p { font-size: calc(var(--k)*8.4pt); line-height: 1.38; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm }
.mcs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; margin-top: 3mm } .mc { border-top: 1.4mm solid var(--acc); background: #fbfaf7; border-radius: 0 0 2mm 2mm; padding: 2mm 2.6mm 2.4mm }
.mct { font-size: 8pt; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: var(--acc); margin-bottom: 1.6mm; min-height: 7mm }
.mv { display: grid; grid-template-columns: 1fr auto; align-items: center; row-gap: .2mm; padding: 1.3mm 0; border-bottom: .3mm solid #ece7dc } .mv b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO} }
.mv span { grid-column: 1 / 3; font-size: 6.8pt; color: #8a8f95 } .mv .dots { gap: .5mm } .mv .dots i { width: 1.9mm; height: 1.9mm }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare la tua tapparella</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:6mm">La mappa</div><h2 style="margin-top:1mm">Quattro capitoli, dalla più semplice alla più evoluta</h2>
<div class="mcs">${mappa}</div>
<p class="nota">I pallini indicano la fascia: ${pallini(1)} la più accessibile, ${pallini(5)} la più completa. Il prezzo dipende da misure, colore, densità e comando: lo prepara il tuo consulente P&amp;C.</p>`,
  { testa: testa("<b>Come scegliere</b>") });
}

async function comEFatta(): Promise<string> {
  const A = C.anatomia;
  const parti = A.parti.map((p) => `<div class="pt"><span>${p.n}</span><div><b>${T(p.nome)}</b><p>${T(p.testo)}</p></div></div>`).join("");
  const [cass, dens, stecca] = await Promise.all([disegno("d-cass-l13.jpg", 700, "#f2efe8", 2), disegno("d-sez-densita.jpg", 700, "#f6f3ec", 2), foto("alea-stecca.jpg", 1000, "center")]);
  const perche = A.perche.map((x) => `<div class="prc"><b>${T(x.titolo)}</b><p>${T(x.testo)}</p></div>`).join("");
  const css = `<style>.pt { display: flex; gap: 2.6mm; align-items: flex-start; margin-bottom: calc(var(--k)*2.2mm) } .pt > span { flex: none; width: 6mm; height: 6mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 8.6pt; text-align: center; line-height: 6mm }
.pt b { font-size: calc(var(--k)*9.8pt); color: ${INCHIOSTRO} } .pt p { font-size: calc(var(--k)*8.4pt); color: #4a4f55; line-height: 1.36 }
.trio { display: grid; grid-template-columns: .8fr .8fr 1.4fr; gap: 3mm; margin-top: 5mm } .trio i { display: block; height: 52mm; border-radius: 2mm } .trio span { display: block; font-size: 7.6pt; color: #4a4f55; font-style: italic; margin-top: 1mm }
.prcs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-top: 3mm } .prc { border-top: .8mm solid ${ARANCIO}; padding-top: 2mm } .prc b { font-size: 11pt; color: ${INCHIOSTRO} } .prc p { font-size: 8.8pt; color: #4a4f55; margin-top: .6mm }</style>`;
  return pagina(`${css}<div class="occhiello">Com'è fatta</div><h1 style="margin-top:1.5mm">Sei parti, un solo gesto</h1>
<div style="display:flex;gap:6mm;margin-top:4mm;align-items:flex-start">
  <div class="svgbox" style="flex:none;width:92mm">${anatomia()}</div>
  <div style="flex:1;padding-top:1mm">${parti}</div>
</div>
<div class="trio"><div><i style="${cass}"></i><span>Il telo si avvolge nel cassonetto</span></div><div><i style="${dens}"></i><span>Media e alta densità della schiuma</span></div><div><i style="${stecca}"></i><span>La stecca coibentata, vista da vicino</span></div></div>
<p style="margin-top:3mm;font-size:9.4pt;color:#3a3f45">${T(A.densita)}</p>
<div class="occhiello" style="margin-top:5mm">Perché una buona tapparella</div>
<div class="prcs">${perche}</div>`, { testa: testa("<b>Com'è fatta</b>") });
}

async function apertura(cap: string, n: number, f: string, pos: string, pag: Record<string, number>): Promise<string> {
  const c = CAP(cap), acc = ACCENTO[cap];
  const u = await img(f, 2000);
  const voci = INDICE.find((x) => x.cap === cap)!.voci;
  const elenco = voci.map((v) => `<div class="as"><b>${T(v.nome)}</b>${pallini(v.fascia, ARANCIO, "rgba(255,255,255,.28)")}<span>pag. ${pag[v.chiave]}</span></div>`).join("");
  return pagina(`
<div class="velo" style="top:0;bottom:0;background:${acc}"></div>
<div class="foto" style="height:165mm;background-image:url(${u});background-position:${pos}"></div>
<div class="velo" style="top:132mm;height:34mm;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,${acc} 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:2mm 3mm">${logo(10)}</div>
<div style="position:absolute;right:15mm;top:10mm;color:#fff;font-size:64pt;font-weight:800;line-height:.9;letter-spacing:-2px;text-shadow:0 1mm 5mm rgba(0,0,0,.45)">${n2(n)}</div>
<div class="ap-tx" style="position:absolute;left:15mm;right:15mm;top:158mm;color:#fff">
  <div style="font-size:9pt;letter-spacing:3.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(c.nome)}</div>
  <div style="font-size:34pt;font-weight:800;line-height:1.02;letter-spacing:-1px;margin-top:2mm">${T(c.titolo)}</div>
  <div class="serif" style="font-size:14.5pt;font-style:italic;line-height:1.46;margin-top:4.5mm;opacity:.96">${T(c.racconto)}</div>
  <div style="font-size:9.8pt;line-height:1.5;margin-top:3.5mm;opacity:.85;max-width:172mm">${T(c.intro)}</div>
</div>
<div class="ap-el" style="position:absolute;left:15mm;right:15mm;bottom:19mm;color:#fff">
  <div style="font-size:7.4pt;letter-spacing:1.8px;text-transform:uppercase;opacity:.72;font-weight:700;border-top:.4mm solid rgba(255,255,255,.35);padding-top:2.4mm">In questo capitolo</div>
  <div style="display:flex;flex-wrap:wrap;gap:2mm 8mm;margin-top:2mm">${elenco}</div>
</div>
<style>.as { display: flex; align-items: center; gap: 2mm } .as b { font-size: 12pt } .as .dots i { width: 2.2mm; height: 2.2mm } .as .dots { gap: .8mm } .as span { font-size: 7pt; opacity: .7 }</style>`, { classe: "vivo", piedeChiaro: true });
}

/** Pagina di una famiglia: foto grande con il nome, racconto, punti, dettagli, versioni e dati. */
async function sistema(s: Sistema): Promise<string> {
  const acc = ACCENTO[s.capitolo], cap = CAP(s.capitolo);
  const hero = await img(s.foto, 1700);
  const det = s.dettagli.length
    ? `<div class="sez">Da vicino</div><div class="det" style="grid-template-columns:repeat(${s.dettagli.length},1fr)">${(await Promise.all(s.dettagli.map(async ([f, d]) => `<div><i style="height:calc(var(--k)*${s.dettagli.length < 3 ? 46 : 40}mm);${await tassello(f, 900)}"></i><span>${T(d)}</span></div>`))).join("")}</div>`
    : s.box ? `<div class="box" style="margin-top:3.6mm"><h4>${T(s.box.titolo)}</h4><p>${T(s.box.testo)}</p></div>` : "";
  return pagina(`
<div style="height:${s.dettagli.length ? 98 : 112}mm;border-radius:2.6mm;background:url(${hero}) ${s.posFoto ?? "center"}/cover;position:relative">
  <div style="position:absolute;left:5mm;bottom:5mm;background:rgba(255,255,255,.94);border-radius:2mm;padding:3mm 4.5mm;max-width:120mm">
    <div class="occhiello">${T(cap.nome)}</div>
    <div style="display:flex;gap:4mm;align-items:center;margin-top:.8mm"><div style="font-size:30pt;font-weight:800;letter-spacing:-.8px;color:${INCHIOSTRO};line-height:1">${T(s.nome)}</div>${pallini(s.fascia, acc)}</div>
    <div class="serif" style="font-size:12.5pt;font-style:italic;color:#4a4f55;margin-top:1mm">${T(s.claim)}</div>
  </div>
</div>
<p style="margin-top:4mm;font-size:calc(var(--k)*9.9pt);color:#3a3f45">${T(s.descrizione)}</p>
<div class="sez">Perché sceglierla</div><ul class="punti">${s.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
${det}
<div style="display:flex;gap:5mm;align-items:flex-start">
  <div style="flex:1"><div class="sez">Versioni</div><div class="versioni" style="grid-template-columns:1fr 1fr">${s.versioni.map((v) => `<div class="ver"><b>${T(v.nome)}</b><span>${T(v.nota)}</span></div>`).join("")}</div></div>
  <div style="flex:1.15"><div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${T(k)}</th><td>${T(v)}</td></tr>`).join("")}</table></div>
</div>`,
  { testa: testa(`${T(cap.nome)} · <b>${T(s.nome)}</b>`), stile: `--acc:${acc}` });
}

/** Pagina a più profili (classiche, acciaio, Secure): una scheda per profilo con il disegno 3D della stecca. */
async function profili(g: Gruppo, cap: string, occhiello: string, extra: [string, string][], chiusura: string): Promise<string> {
  const acc = ACCENTO[cap];
  const col = g.profili.length === 2 ? 2 : g.profili.length === 4 ? 2 : 3;
  const alto = g.profili.length === 2 ? 64 : g.profili.length === 4 ? 36 : 34;
  const schede = (await Promise.all(g.profili.map(async (p) => `<div class="pf"><i style="height:calc(var(--k)*${alto}mm);${await disegno(p.file, 800, "#f4f2ed", 2)}"></i>
<div class="pfh"><b>${T(p.nome)}</b></div><p>${T(p.nota)}</p>
<table class="dati"><tr><th>Stecca</th><td>${T(p.stecca)}</td></tr><tr><th>Larghezza max</th><td>${T(p.larghezza)}</td></tr>${p.densita ? `<tr><th>Densità</th><td>${T(p.densita)}</td></tr>` : ""}</table></div>`))).join("");
  const ex = (await Promise.all(extra.map(async ([f, d]) => `<div><i style="height:calc(var(--k)*${g.profili.length === 2 ? 70 : 34}mm);${await tassello(f, 800)}"></i><span>${T(d)}</span></div>`))).join("");
  const css = `<style>.pfs { display: grid; gap: calc(var(--k)*4mm) 4mm; margin-top: 4mm } .pf i { display: block; border-radius: 2mm }
.pfh { display: flex; justify-content: space-between; align-items: center; margin-top: 1.6mm } .pfh b { font-size: calc(var(--k)*14pt); color: ${INCHIOSTRO}; letter-spacing: -.3px }
.pf p { font-size: calc(var(--k)*8.4pt); color: #4a4f55; line-height: 1.34; margin: .6mm 0 1.4mm; min-height: calc(var(--k)*7mm) } .pf table.dati th { width: 42% }</style>`;
  return pagina(`${css}<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div class="occhiello">${T(occhiello)}</div><h1 style="margin-top:1.5mm">${T(g.titolo)}</h1></div>${pallini(g.fascia, acc)}</div>
<p style="margin-top:2.4mm;color:#3a3f45">${T(g.testo)}</p>
<div class="pfs" style="grid-template-columns:repeat(${col},1fr)">${schede}</div>
${extra.length ? `<div class="sez">Da vicino</div><div class="det" style="grid-template-columns:repeat(${extra.length},1fr)">${ex}</div>` : ""}
<p class="nota">${T(chiusura)}</p>`, { testa: testa(`${T(CAP(cap).nome)} · <b>${T(occhiello)}</b>`), stile: `--acc:${acc}` });
}

/** Galleria di foto ambientate con una frase e un testo. */
async function galleria(o: { cap: string; testa: string; occhiello: string; frase: string; testo: string; foto: [string, string?][] }): Promise<string> {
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
</div>`, { testa: testa(o.testa), stile: `--acc:${ACCENTO[o.cap]}` });
}

// ---------- colori ----------
async function pastiglie(l: [string, string][], dim = 11.5): Promise<string> {
  return (await Promise.all(l.map(async ([n, f]) => `<div class="sw"><i style="background:url(${await img(f, 120, 86)}) center/cover;width:${dim}mm;height:${dim}mm"></i><span>${T(n)}</span></div>`))).join("");
}
const nomeCat = (c: string) => C.colori.nomiCategorie[c] ?? c;
const CSS_COLORI = `<style>.cat { margin-top: calc(var(--k)*2.6mm) } .cath { display: flex; justify-content: space-between; align-items: baseline; border-bottom: .3mm solid #ece7dc; padding-bottom: .8mm; margin-bottom: 1.8mm }
.cath b { font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO} } .cath span { font-size: 7.4pt; color: #8a8f95 }
.sws { display: flex; flex-wrap: wrap; gap: 1.6mm .6mm } .sw { width: 14mm; text-align: center }
.sw i { display: block; border-radius: 50%; margin: 0 auto; box-shadow: inset 0 -1.4mm 2.6mm rgba(0,0,0,.16), inset 0 1mm 2mm rgba(255,255,255,.35), 0 .6mm 1.6mm rgba(0,0,0,.16); border: .3mm solid rgba(0,0,0,.08) }
.sw span { display: block; font-size: 5.9pt; font-weight: 600; color: ${INCHIOSTRO}; margin-top: .9mm; line-height: 1.12 }</style>`;

async function coloriAlluminio(): Promise<string> {
  const ordine = ["Start", "Tinte unite", "Superior", "Particolari", "Super particolari", "Raffaello", "Effetto legno", "Super legno"];
  const cats = (await Promise.all(ordine.filter((c) => COL.design[c]?.length).map(async (c, i) => `<div class="cat"><div class="cath"><b>${T(nomeCat(c))}</b>${pallini(Math.min(5, 1 + Math.floor(i * 4 / 7)))}</div><div class="sws">${await pastiglie(COL.design[c], 9)}</div></div>`))).join("");
  return pagina(`${CSS_COLORI}<div class="occhiello">Colori · alluminio</div><h1 style="margin-top:1.5mm">Il colore giusto per ogni facciata</h1>
<p style="margin-top:2mm;color:#4a4f55">${T(C.colori.intro)}</p>${cats}
<p class="nota">Cartella delle linee di design (Ariel, Bicolore, Aléa, Zazà, Panoramica). Le classiche hanno una cartella propria di ${COL.classicheTotale} colori con le stesse famiglie. I pallini indicano il passaggio di categoria. Colori stampati indicativi: fa fede la mazzetta del consulente.</p>`,
  { testa: testa("<b>Colori dell'alluminio</b>") });
}

async function coloriAltri(): Promise<string> {
  const pvc = (await Promise.all(["Tinta unita", "Particolari", "Legno"].map(async (c) => `<div class="cat"><div class="cath"><b>${T(nomeCat(c))}</b><span>PVC</span></div><div class="sws">${await pastiglie(COL.pvc[c], 9.4)}</div></div>`))).join("");
  const matt = await pastiglie(COL.matt, 9.4);
  const raff = await pastiglie(COL.acciaio["Raffaello"] ?? [], 9.4);
  const sfondo = await foto("p-zaza.jpg", 1000, "center 40%");
  return pagina(`${CSS_COLORI}
<div style="display:flex;gap:6mm;align-items:stretch"><div style="flex:1"><div class="occhiello">Colori · PVC, Matt e acciaio</div><h1 style="margin-top:1.5mm">Anche il PVC veste di colore</h1>
<p style="margin-top:2.4mm;color:#4a4f55">Vega e Soleil si scelgono fra tinte unite, colori particolari ed effetti legno. Per l'alluminio c'è anche la finitura Matt, opaca e vellutata, e per l'acciaio una cartella dedicata con le finiture Raffaello.</p></div>
<div style="flex:none;width:58mm;height:52mm;border-radius:2.6mm;${sfondo}"></div></div>
${pvc}
<div class="cat"><div class="cath"><b>Finitura Matt</b><span>Ariel, Zazà, Panoramica, L15</span></div><div class="sws">${matt}</div></div>
<div class="cat"><div class="cath"><b>Acciaio · Raffaello</b><span>C12, C09 — più tinte unite, Superior ed effetto legno</span></div><div class="sws">${raff}</div></div>
<p class="nota">Guide e terminali si abbinano nei colori RAL o ossidati. Colori stampati indicativi: fa fede la mazzetta del consulente.</p>`,
  { testa: testa("<b>Colori di PVC, Matt e acciaio</b>") });
}

// ---------- comandi e motori ----------
async function comandi(): Promise<string> {
  const voci = (await Promise.all(C.comandi.map(async (c, i) => `<div class="cm"><i style="${await disegno(c.file, 700, "#f2efe8", 2)}"></i><div class="cmh"><span>${Object.values(ICONE)[i]()}</span><b>${T(c.nome)}</b></div><p>${T(c.testo)}</p></div>`))).join("");
  const mot = C.motori.map((m) => `<div class="mo"><b>${T(m.nome)}</b><p>${T(m.testo)}</p></div>`).join("");
  const f = await foto("ariel-camera.jpg", 1200, "center");
  const css = `<style>.cms { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; margin-top: 4mm } .cm i { display: block; height: 62mm; border-radius: 2mm }
.cmh { display: flex; align-items: center; gap: 2mm; margin-top: 2mm } .cmh span { width: 8mm; height: 8mm; flex: none } .cmh svg { width: 100%; height: 100% } .cmh b { font-size: 12pt; color: ${INCHIOSTRO} }
.cm p { font-size: 8.8pt; color: #4a4f55; line-height: 1.4; margin-top: .8mm }
.mos { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm 5mm; margin-top: 2mm } .mo { border-left: 1mm solid ${ARANCIO}; padding-left: 2.6mm } .mo b { font-size: 9.8pt; color: ${INCHIOSTRO} } .mo p { font-size: 8.4pt; color: #4a4f55; line-height: 1.35 }</style>`;
  return pagina(`${css}<div class="occhiello">Comandi</div><h1 style="margin-top:1.5mm">Con la mano o con un tocco</h1>
<div class="cms">${voci}</div>
<div style="display:flex;gap:6mm;margin-top:7mm;align-items:stretch">
  <div style="flex:1.35"><div class="occhiello">I motori</div><h2 style="margin-top:1mm">Sei modi di motorizzare</h2><div class="mos">${mot}</div></div>
  <div style="flex:1;border-radius:2.6mm;${f};min-height:92mm"></div>
</div>
<p class="nota">I motori vanno da 10 a 120 Nm, per rulli da 40, 60 e 70 mm. Il motore giusto si sceglie sul peso e sulla misura del telo: vedi la pagina seguente.</p>`,
  { testa: testa("<b>Comandi e motori</b>") });
}

function guidaMotori(): string {
  const misure: [number, number, string][] = [[80, 140, "Finestra piccola"], [120, 150, "Finestra"], [150, 230, "Porta-finestra"], [200, 250, "Porta-finestra larga"], [250, 270, "Vetrata"], [300, 280, "Grande vetrata"]];
  const righe: [string, string, string][] = [["VEGA", "Vega", "pvc"], ["SOLEIL", "Soleil", "pvc"], ["L08", "L08", "coibentate"], ["L09", "L09", "coibentate"], ["L14", "L14", "coibentate"],
    ["C12", "C12", "coibentate"], ["ARIEL", "Ariel · Zazà · Bicolore", "design"], ["PANORAMICA", "Panoramica", "design"], ["E12", "Secure", "sicurezza"], ["OBLIQUA", "Obliqua", "sicurezza"], ["LUPIN", "Lupin", "sicurezza"]];
  const tono = (nm: number | null) => nm == null ? "#eee" : nm <= 20 ? "#e9f1e4" : nm <= 30 ? "#f6ecd2" : nm <= 50 ? "#f8dcb6" : "#f3c29a";
  const maxL: Record<string, number> = { VEGA: 240, SOLEIL: 240, L08: 250, L09: 350, L14: 420, C12: 420, ARIEL: 420, PANORAMICA: 200, E12: 420, OBLIQUA: 300, LUPIN: 275 };
  const tb = righe.map(([k, n, cap]) => `<tr><td><span class="mat" style="background:${ACCENTO[cap]}"></span><b>${T(n)}</b></td>${misure.map(([l, h]) => {
    if (l > maxL[k]) return `<td style="background:#f7f6f3;color:#b5b8bb;font-weight:400">—</td>`;
    const nm = coppiaConsigliata(k, l, h); return `<td style="background:${tono(nm)}">${nm == null ? "verifica" : `${nm} Nm`}</td>`;
  }).join("")}</tr>`).join("");
  const css = `<style>table.gm th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.4pt; padding: 1.8mm 1.6mm; font-weight: 600; text-align: center; line-height: 1.25 } table.gm th:first-child { text-align: left }
table.gm td { font-size: 8.6pt; padding: 2.1mm 1.6mm; border-bottom: .3mm solid #fff; border-right: .3mm solid #fff; text-align: center; font-weight: 700; color: #3a3f45 } table.gm td:first-child { text-align: left; background: #fbfaf7; font-weight: 400 }
table.gm td b { color: ${INCHIOSTRO} } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }
.leg { display: flex; gap: 4mm; margin-top: 3mm; font-size: 8pt; color: #4a4f55 } .leg i { display: inline-block; width: 4mm; height: 4mm; border-radius: 1mm; vertical-align: middle; margin-right: 1.4mm }
.qs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-top: 6mm } .qs div { background: ${CREMA}; border-radius: 2mm; padding: 2.6mm 3.2mm } .qs b { display: block; font-size: 10pt; color: ${ARANCIO_SCURO} } .qs p { font-size: 8.6pt; color: #3a3f45; margin-top: .6mm }</style>`;
  return pagina(`${css}<div class="occhiello">Quale motore</div><h1 style="margin-top:1.5mm">La forza giusta per ogni telo</h1>
<p style="margin-top:2.4mm;color:#4a4f55">La forza di un motore si misura in newton-metro (Nm). Più il telo è largo, alto e pesante, più ne serve. La tabella indica la forza minima consigliata per alcune misure tipiche (larghezza × altezza della tapparella).</p>
<table class="gm" style="margin-top:4mm"><tr><th style="width:40mm">Tapparella</th>${misure.map(([l, h, n]) => `<th>${T(n)}<br><span style="opacity:.75;font-weight:400">${l} × ${h} cm</span></th>`).join("")}</tr>${tb}</table>
<div class="leg"><span><i style="background:#e9f1e4"></i>20 Nm</span><span><i style="background:#f6ecd2"></i>30 Nm</span><span><i style="background:#f8dcb6"></i>50 Nm</span><span><i style="background:#f3c29a"></i>80 Nm e oltre</span><span><i style="background:#eee"></i>Da verificare</span><span>— oltre la larghezza massima</span></div>
<div class="qs"><div><b>Un motore più forte non è uno spreco</b><p>Lavora meno sotto sforzo, dura di più e regge anche il telo più pesante quando cambi idea sul colore o sulla densità.</p></div>
<div><b>Pensa a quando manca la corrente</b><p>Sulle porte-finestre che usi come uscita scegli la manovra di soccorso: la tapparella si alza anche a mano.</p></div>
<div><b>Tutto da un'app</b><p>Con la radio e la centralina domotica comandi tutte le tapparelle di casa da un pulsante, dal telefono o con la voce.</p></div></div>
<p class="nota">Valori indicativi, calcolati sul rullo di serie e sulla media densità. Il consulente P&amp;C verifica peso e diametro di avvolgimento sul posto e sceglie il motore.</p>`,
  { testa: testa("<b>Quale motore</b>") });
}

async function accessori(): Promise<string> {
  const voci = (await Promise.all(C.accessori.map(async (a) => `<div class="ac"><i style="${await disegno(a.file, 500, "#f2efe8", 1.2)}"></i><b>${T(a.nome)}</b><p>${T(a.testo)}</p></div>`))).join("");
  const [x1, x2] = await Promise.all([disegno("d-cass-e12.jpg", 900, "#f4f2ed", 1), foto("p-vega.jpg", 900, "center 60%")]);
  const css = `<style>.acs { display: grid; grid-template-columns: repeat(4, 1fr); gap: calc(var(--k)*4.5mm) 3.4mm; margin-top: 4mm } .ac i { display: block; height: calc(var(--k)*36mm); border-radius: 2mm } .ac b { display: block; font-size: calc(var(--k)*9.8pt); color: ${INCHIOSTRO}; margin-top: 1.6mm } .ac p { font-size: calc(var(--k)*8.2pt); color: #4a4f55; line-height: 1.34; margin-top: .3mm }</style>`;
  return pagina(`${css}<div class="occhiello">Accessori e componenti</div><h1 style="margin-top:1.5mm">Quello che non si vede, ma si sente</h1>
<p style="margin-top:2mm;color:#4a4f55">Una tapparella silenziosa, che scorre dritta e non sbatte con il vento, dipende dai pezzi nascosti: guide, rullo, ganci, tappi. Li scegliamo insieme al telo, uno per uno.</p>
<div class="acs">${voci}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;height:48mm;margin-top:6mm"><div style="border-radius:2.4mm;${x1}"></div><div style="border-radius:2.4mm;${x2}"></div></div>
<p class="nota">Non tutti gli accessori sono compatibili con tutte le tapparelle: il consulente sceglie guide, terminali e catenaccioli adatti al telo.</p>`,
  { testa: testa("<b>Accessori e componenti</b>") });
}

async function misureCura(): Promise<string> {
  const passi = C.misure.map((p, i) => `<div class="ps"><span>${i + 1}</span><p>${T(p)}</p></div>`).join("");
  const cura = C.cura.map((c) => `<div class="cu"><b>${T(c.nome)}</b><p>${T(c.testo)}</p></div>`).join("");
  const f = await foto("soleil-piscina.jpg", 1100, "center");
  const css = `<style>.ps { display: flex; gap: 3mm; align-items: flex-start; margin-top: 2.8mm } .ps span { flex: none; width: 7mm; height: 7mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; text-align: center; line-height: 7mm; font-size: 10pt } .ps p { font-size: calc(var(--k)*9.6pt); color: #3a3f45 }
.cus { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 6mm; margin-top: 3mm } .cu { border-top: .8mm solid ${ARANCIO}; padding-top: 2mm } .cu b { font-size: 10.4pt; color: ${INCHIOSTRO} } .cu p { font-size: 8.8pt; color: #4a4f55; margin-top: .6mm }</style>`;
  return pagina(`${css}<div class="occhiello">Misure e posa</div><h1 style="margin-top:1.5mm">Ci pensiamo noi, dall'inizio alla fine</h1>
<div style="display:flex;gap:6mm;margin-top:4mm;align-items:flex-start">
  <div style="flex:1">${passi}</div>
  <div class="svgbox" style="flex:none;width:62mm">${disegnoMisure()}<div style="font-size:7pt;color:#8a8f95;text-align:center;margin-top:1mm">Luce L × H e spazio di avvolgimento Ø</div></div>
</div>
<div style="display:flex;gap:6mm;margin-top:6mm;align-items:stretch">
  <div style="flex:1;border-radius:2.6mm;${f};min-height:58mm"></div>
  <div style="flex:1.2"><div class="occhiello">Rinnovo</div><h2 style="margin-top:1mm">${T(C.rinnovo.titolo)}</h2><p style="margin-top:2mm;color:#3a3f45">${T(C.rinnovo.testo)}</p></div>
</div>
<div class="occhiello" style="margin-top:6mm">Cura</div><h2 style="margin-top:1mm">Poche attenzioni, tanti anni</h2>
<div class="cus">${cura}</div>`, { testa: testa("<b>Misure, posa e cura</b>") });
}

function confronto(): string {
  const grp = (g: Gruppo, materiale: string, luce: string, plus: string, ideale: string) => ({ nome: g.profili.map((p) => p.nome.replace("Secure ", "")).join(" · "), fascia: g.fascia, materiale, luce, plus, ideale });
  const righe: { cap: string; r: { nome: string; fascia: number; materiale: string; luce: string; plus: string; ideale: string }[] }[] = [
    { cap: "pvc", r: ["vega", "soleil"].map(SIS).map((s) => ({ nome: s.nome, fascia: s.fascia, ...s.confronto })) },
    { cap: "coibentate", r: [grp(C.classiche, "Alluminio coibentato", "Asole classiche", "Un profilo per ogni cassonetto", "Tutta la casa"), grp(C.acciaio, "Acciaio coibentato", "Asole classiche", "La stecca più robusta", "Piani bassi, zone ventose")] },
    { cap: "design", r: ["ariel", "bicolore", "alea", "zaza", "panoramica"].map(SIS).map((s) => ({ nome: s.nome, fascia: s.fascia, ...s.confronto })) },
    { cap: "sicurezza", r: [{ ...grp(C.secure, "Alluminio estruso", "Asole classiche", "Blindata", "Ville e piani terra"), nome: "Secure E09–E13" }, ...["obliqua", "lupin"].map(SIS).map((s) => ({ nome: s.nome, fascia: s.fascia, ...s.confronto }))] },
  ];
  const tb = righe.map(({ cap, r }) => `<tr class="sezr"><td colspan="6" style="color:${ACCENTO[cap]}">${T(CAP(cap).nome)}</td></tr>${r.map((x) =>
    `<tr><td><span class="mat" style="background:${ACCENTO[cap]}"></span><b>${T(x.nome)}</b></td><td>${pallini(x.fascia, ACCENTO[cap])}</td><td>${T(x.materiale)}</td><td>${T(x.luce)}</td><td>${T(x.plus)}</td><td>${T(x.ideale)}</td></tr>`).join("")}`).join("");
  const sintesi: [string, string][] = [["Cassonetto piccolo", "Aléa, L08, L09"], ["Luce a tapparella chiusa", "Ariel, Aléa, Panoramica, Obliqua"], ["Zanzare", "Zazà, Lupin"], ["Regole del condominio", "Bicolore"], ["Sole forte in facciata", "Soleil, Panoramica, Obliqua"], ["Sicurezza", "Secure, Lupin, acciaio"]];
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.6pt; text-align: left; padding: 1.8mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: calc(var(--k)*8.2pt); padding: calc(var(--k)*1.6mm) 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.28 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO}; font-size: calc(var(--k)*8.8pt) } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.4pt; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 800; padding: 1.4mm 2mm } .conf .dots i { width: 1.9mm; height: 1.9mm } .conf .dots { gap: .6mm }
.sin { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2.4mm; margin-top: 3mm } .sin div { background: ${CREMA}; border-radius: 2mm; padding: 2.4mm 3mm } .sin b { display: block; font-size: 9.4pt; color: ${ARANCIO_SCURO} } .sin span { font-size: 8.6pt; color: #3a3f45 }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Tutte le tapparelle, una accanto all'altra</h1>
<table class="conf" style="margin-top:4mm"><tr><th style="width:40mm">Tapparella</th><th>Fascia</th><th>Materiale</th><th>Luce e aria</th><th>Il suo punto forte</th><th>Ideale per</th></tr>${tb}</table>
<div class="occhiello" style="margin-top:6mm">Se ti serve…</div>
<div class="sin">${sintesi.map(([a, b]) => `<div><b>${T(a)}</b><span>${T(b)}</span></div>`).join("")}</div>
<p class="nota">Misure massime, colori e accessori dipendono dal profilo e dalla versione: il consulente verifica la fattibilità sul posto.</p>`,
  { testa: testa("<b>A confronto</b>") });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle tapparelle, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di telo, colore e comando, fornitura e posa in opera, smaltimento del vecchio telo: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>`,
  { testa: testa("<b>Glossario</b>") });
}

async function retro(): Promise<string> {
  const f = await img("soleil-garage.jpg", 1600);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${f});background-position:center 45%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
  <p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo tapparelle, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
async function main() {
  // 1 copertina, 2 manifesto, 3 come scegliere, 4 com'è fatta, 5 apertura PVC, 6 Vega, 7 Soleil, 8 apertura coibentate, 9 classiche, 10 acciaio,
  // 11 apertura design, 12 Ariel, 13 Bicolore, 14 Aléa, 15 Zazà, 16 Panoramica, 17 galleria design, 18 apertura sicurezza, 19 Secure, 20 Obliqua,
  // 21 Lupin, 22 colori alluminio, 23 colori PVC/Matt/acciaio, 24 comandi e motori, 25 quale motore, 26 accessori, 27 misure posa cura, 28 confronto, 29 glossario, 30 retro
  const pag: Record<string, number> = { vega: 6, soleil: 7, classiche: 9, acciaio: 10, ariel: 12, bicolore: 13, alea: 14, zaza: 15, panoramica: 16, secure: 19, obliqua: 20, lupin: 21,
    colori: 22, accessori: 26, confronto: 28 };
  const html: string[] = [];
  html.push(await copertina());
  html.push(await manifesto(pag));
  html.push(scegliere(pag));
  html.push(await comEFatta());
  html.push(await apertura("pvc", 1, "soleil-villa.jpg", "center 60%", pag));
  html.push(await sistema(SIS("vega")));
  html.push(await sistema(SIS("soleil")));
  html.push(await apertura("coibentate", 2, "soleil-piscina.jpg", "center 45%", pag));
  html.push(await profili(C.classiche, "coibentate", "Le classiche", [["d-sez-densita.jpg", "Media e alta densità"], ["d-cass-l13.jpg", "Nel cassonetto"], ["d-sez-l14.jpg", "Sezione della L14"]],
    "Le classiche si scelgono fra 72 colori, con tappo spillato o avvitato; la L14 anche con tappo antivento o a scarpetta. Fanno fede la scheda tecnica e la verifica in rilievo."));
  html.push(await profili(C.acciaio, "coibentate", "Acciaio", [["d-cass-c09.jpg", "C09 nel cassonetto"], ["a-serrature.jpg", "Catenacciolo di sicurezza"], ["a-guide.jpg", "Guide in alluminio"]],
    "Colori dell'acciaio: tinte unite, Superior, Raffaello ed effetto legno. Si forniscono come tapparella finita, con guide e terminali abbinati."));
  html.push(await apertura("design", 3, "ariel-sala.jpg", "center", pag));
  for (const k of ["ariel", "bicolore", "alea", "zaza", "panoramica"]) html.push(await sistema(SIS(k)));
  html.push(await galleria({ cap: "design", testa: "Linee di design · <b>In casa</b>", occhiello: "Le linee di design in casa", frase: "La luce entra a righe, il caldo resta fuori",
    testo: "Abbassi la tapparella a metà pomeriggio e la stanza non diventa buia: le asole e le stecche distanziate lasciano passare una luce morbida, l'aria continua a girare, il sole si ferma sull'alluminio.",
    foto: [["panoramica-limone.jpg", "center"], ["ariel-camera.jpg", "center"], ["bicolore-cucina.jpg", "center"], ["alea-finestra.jpg", "center"]] }));
  html.push(await apertura("sicurezza", 4, "obliqua-interno.jpg", "center 40%", pag));
  html.push(await profili(C.secure, "sicurezza", "Secure", [["d-cass-e12.jpg", "Avvolgimento della E12"], ["d-sez-e12.jpg", "Profilo pieno"], ["a-serrature.jpg", "Catenaccioli"]],
    "Certificazioni antieffrazione su richiesta: il consulente consegna la documentazione insieme all'offerta. Colori: tinte unite, Raffaello ed effetto legno."));
  html.push(await sistema(SIS("obliqua")));
  html.push(await sistema(SIS("lupin")));
  html.push(await coloriAlluminio());
  html.push(await coloriAltri());
  html.push(await comandi());
  html.push(guidaMotori());
  html.push(await accessori());
  html.push(await misureCura());
  html.push(confronto());
  html.push(glossario());
  html.push(await retro());
  if (numero !== PAGINE_CATALOGO_TAPPARELLE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_CATALOGO_TAPPARELLE}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo tapparelle P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
  const file = path.join(radice, "public", FILE_CATALOGO_TAPPARELLE);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
if (process.argv[1]?.endsWith("genera_catalogo_tapparelle.ts")) main();
