// Genera il «Catalogo porte interne P&C» unico (Ugo 17/12/2026: «porte interne, qua ci va il meglio del meglio… hai già il listino caricato
// con tutti gli optional, crea il catalogo»). Le famiglie in ordine di prezzo: Porte ECO, poi le 15 famiglie del listino delle porte interne
// (effetto legno, laccate opache, pantografate, laccate lucide…) con i loro 54 modelli, per ultimo il raso muro. Per ogni famiglia una pagina con
// la foto, il racconto, com'è fatta, finiture, aperture e i modelli (una pagina in più quando i modelli sono più di quattro); poi finiture, vetri,
// aperture, misure e muro, com'è fatta e accessori, maniglie e su misura, confronto, glossario e retro.
// Nessun prezzo e nessun nome del fornitore: i codici dei modelli (SKL, PT4…) restano perché sono quelli dell'offerta.
// Uso: npx tsx scripts/listini/genera_catalogo_porte.ts [testi.json]   (di serie scripts/listini/catalogo-porte-testi.json; serve Playwright,
// pdftoppm e sharp). Foto in public/immagini/catalogo-porte/ (dal catalogo del fornitore, senza marchi) e public/immagini/porte-eco/.
// Esce in public/cataloghi/catalogo-porte/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-porte";
const FILE = `/cataloghi/${SLUG}/Catalogo-porte-interne-PC.pdf`;

type Modello = { codice: string; descrizione: string };
type Famiglia = {
  chiave: string; nome: string; tipo: string; fascia: number; claim: string; racconto: string; descrizione: string; punti: string[];
  finiture: string; aperture: string; hero: string; modelli: Modello[];
};
type Voce = { nome: string; testo: string };
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string }; manifesto: { titolo: string; testo: string };
  comeScegliere: { titolo: string; testo: string }[]; famiglie: Famiglia[];
  finitureLegno: { titolo: string; testo: string; nomi: string[]; nota: string }; laccati: { titolo: string; testo: string };
  vetri: { titolo: string; testo: string }; aperture: { chiave: string; nome: string; testo: string }[];
  misure: { titolo: string; testo: string }; muro: { titolo: string; testo: string; punti: string[] };
  costruzione: { titolo: string; punti: Voce[] }; accessori: Voce[]; maniglie: { titolo: string; testo: string };
  suMisura: { titolo: string; testo: string }; glossario: { termine: string; spiegazione: string }[]; chiusura: { titolo: string; testo: string };
};
const C: Contenuti = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-porte-testi.json", "utf8"));
const ORDINE = ["eco", "tamburate-legno", "legno-inserti", "legno-venature", "laccate-opache", "complanari", "laccate-incise", "legno-vetro", "legno-opaco",
  "legno-lucido", "laccate-pantografate", "legno-laccatura", "laccate-lucide", "lucide-inserti", "lucide-fascia", "lucide-vetro", "rasomuro"];
const FAMIGLIE = ORDINE.map((k) => {
  const f = C.famiglie.find((x) => x.chiave === k);
  if (!f) throw new Error(`manca la famiglia ${k} nei testi`);
  return f;
});

const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee";
const ACCENTO: Record<string, string> = {
  eco: "#4b7f86", "tamburate-legno": "#9a6a34", "legno-inserti": "#7d6650", "legno-venature": "#8a5a3c", "laccate-opache": "#4f6f8a", complanari: "#2f7474",
  "laccate-incise": "#3c5a7a", "legno-vetro": "#5f7a62", "legno-opaco": "#7a6a52", "legno-lucido": "#6f5640", "laccate-pantografate": "#6a6f8e", "legno-laccatura": "#86603a",
  "laccate-lucide": "#8e2f3a", "lucide-inserti": "#7a2f4e", "lucide-fascia": "#5e3a2e", "lucide-vetro": "#4a2f5a", rasomuro: "#2b3640",
};
/** Tipo di finitura della famiglia, per le pastiglie in pagina. */
const MATERIA: Record<string, "legno" | "opaco" | "lucido" | "misto" | "eco" | "raso"> = {
  eco: "eco", "tamburate-legno": "legno", "legno-inserti": "legno", "legno-venature": "legno", "laccate-opache": "opaco", complanari: "legno",
  "laccate-incise": "opaco", "legno-vetro": "legno", "legno-opaco": "misto", "legno-lucido": "misto", "laccate-pantografate": "opaco", "legno-laccatura": "misto",
  "laccate-lucide": "lucido", "lucide-inserti": "lucido", "lucide-fascia": "lucido", "lucide-vetro": "lucido", rasomuro: "raso",
};
const D = "immagini/catalogo-porte";
/** Foto grande della famiglia: dove serve una foto d'ambiente diversa da quella del modello. */
const HERO: Record<string, { src: string; pos?: string }> = {
  eco: { src: `${D}/eco-tre.jpg`, pos: "center 35%" },
  "tamburate-legno": { src: `${D}/mood-legno.jpg`, pos: "center 40%" },
  "laccate-incise": { src: `${D}/mood-misura.jpg`, pos: "center 45%" },
  "legno-lucido": { src: `${D}/mood-lucida.jpg`, pos: "center 45%" },
  rasomuro: { src: `${D}/rm-scala.jpg`, pos: "center 55%" },
};
const ECO_FOTO: Record<string, string> = { "olmo bianco": "olmo-bianco", "olmo nocciola": "olmo-nocciola", "palissandro bianco": "palissandro-bianco", "bianco liscio": "bianco-liscio" };
const FINITURE_FOTO = ["artide", "aster", "bianco-soft", "ibisco", "iris", "larice-bianco", "larice-ghiaccio", "larice-grigio", "loto", "quercia-bianco", "quercia-naturale", "rovere-chiaro", "savana", "tundra"];
const RAL_OPACHI = [["#f4f1ea", "Bianco"], ["#e9e2d0", "Avorio"], ["#c9c5bc", "Grigio perla"], ["#8d8f8c", "Grigio"], ["#4a4d50", "Antracite"], ["#2c3e57", "Blu notte"], ["#5d7f86", "Ottanio"], ["#8fa58e", "Salvia"], ["#b98a6a", "Terra"], ["#7b3b36", "Bordeaux"]];
const RAL_LUCIDI = [["#fbfbf8", "Bianco"], ["#1d1f22", "Nero"], ["#b3162a", "Rosso"], ["#d9a21f", "Senape"], ["#2f6b5e", "Verde"], ["#24406b", "Blu"], ["#8a8d91", "Grigio"]];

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
const heroDi = (f: Famiglia) => HERO[f.chiave] ?? { src: `${D}/m-${f.hero.toLowerCase()}.jpg`, pos: "center 30%" };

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
const testa = (s: string) => `Catalogo porte interne P&amp;C · ${s}`;

// ---------- disegni delle aperture (pianta vista dall'alto) ----------
function svgApertura(chiave: string, col = INCHIOSTRO): string {
  const muro = (x: number, w: number) => `<rect x="${x}" y="30" width="${w}" height="8" fill="#cfc8ba"/>`;
  const base = `${muro(2, 18)}${muro(80, 18)}`;
  const anta = (x1: number, y1: number, x2: number, y2: number) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/>`;
  const arco = (d: string) => `<path d="${d}" fill="none" stroke="${ARANCIO}" stroke-width="1.4" stroke-dasharray="3 2.4"/>`;
  const freccia = (x1: number, x2: number, y: number) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${ARANCIO}" stroke-width="1.6"/><path d="M${x2} ${y} l${x2 > x1 ? -4 : 4} -3 v6 z" fill="${ARANCIO}"/>`;
  let d = "";
  switch (chiave) {
    case "battente": d = base + anta(20, 34, 20, -26) + arco("M20 -26 A60 60 0 0 1 80 34"); break;
    case "dueAnte": d = base + anta(20, 34, 20, 4) + anta(80, 34, 80, 4) + arco("M20 4 A30 30 0 0 1 50 34") + arco("M80 4 A30 30 0 0 0 50 34"); break;
    case "scomparsa": d = `<rect x="2" y="30" width="18" height="8" fill="#cfc8ba"/><rect x="80" y="30" width="18" height="8" fill="#cfc8ba"/><rect x="-40" y="29" width="42" height="10" fill="#e6e0d3"/>` +
      `<line x1="-36" y1="34" x2="40" y2="34" stroke="${col}" stroke-width="3.2" stroke-dasharray="5 3"/>` + freccia(48, 8, 20); break;
    case "esterno": d = base + `<line x1="-30" y1="25" x2="70" y2="25" stroke="${col}" stroke-width="3.2"/><line x1="-34" y1="20" x2="78" y2="20" stroke="#9aa0a6" stroke-width="1"/>` + freccia(40, 4, 12); break;
    case "binarioNascosto": d = base + `<line x1="-30" y1="25" x2="70" y2="25" stroke="${col}" stroke-width="3.2"/><line x1="-34" y1="21" x2="78" y2="21" stroke="#9aa0a6" stroke-width="1" stroke-dasharray="2 2"/>` + freccia(40, 4, 12); break;
    case "libroSim": d = base + anta(20, 34, 35, 10) + anta(35, 10, 50, 34) + anta(80, 34, 65, 10) + anta(65, 10, 50, 34); break;
    case "libroAsim": d = base + anta(20, 34, 32, 8) + anta(32, 8, 44, 34) + anta(80, 34, 62, 4) + arco("M62 4 A30 30 0 0 0 50 34"); break;
    case "ribalta": d = base + anta(20, 34, 20, 4) + anta(20, 4, 46, 4) + arco("M50 34 A30 30 0 0 0 46 4"); break;
    case "rototraslante": d = base + anta(34, 6, 66, 28) + `<circle cx="50" cy="17" r="2.2" fill="${ARANCIO}"/>` + freccia(30, 66, 44) + arco("M24 30 Q50 -4 78 18"); break;
    case "ventola": d = base + anta(20, 34, 62, 0) + arco("M20 -6 A42 42 0 0 1 62 0") + arco("M20 74 A42 42 0 0 0 62 68") + `<line x1="20" y1="34" x2="62" y2="68" stroke="${col}" stroke-width="1.6" stroke-dasharray="3 2"/>`; break;
    case "bilico": d = base + anta(28, 10, 72, 50) + `<circle cx="34" cy="15.5" r="2.4" fill="${ARANCIO}"/>` + arco("M30 -6 A40 40 0 0 1 80 24"); break;
    case "pieghevole": d = base + anta(20, 34, 30, 6) + anta(30, 6, 40, 34) + arco("M44 34 A26 26 0 0 0 34 6"); break;
    default: d = base;
  }
  return `<svg viewBox="-42 -30 142 108" xmlns="http://www.w3.org/2000/svg">${d}</svg>`;
}
const APERTURA_RASO: Record<string, string> = { battente: "battente", pieghevole: "pieghevole", bilico: "bilico", "bilico bidirezionale": "ventola", "scorrevole esterno": "esterno", "scorrevole a scomparsa": "scomparsa" };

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
.sez { font-size: calc(var(--k) * 9.2pt); font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*3.6mm) 0 2mm; padding-left: 2.6mm; border-left: 1.1mm solid var(--acc) }
table { border-collapse: collapse; width: 100% }
.punti { list-style: none; display: grid; grid-template-columns: 1fr; gap: calc(var(--k)*1.6mm) 5mm }
.punti li { font-size: calc(var(--k) * 9.2pt); line-height: 1.34; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.6mm) 3.4mm }
.box h4 { font-size: calc(var(--k) * 9pt); color: var(--acc); margin-bottom: .8mm } .box p { font-size: calc(var(--k) * 8.5pt); line-height: 1.4 }
.cf { border: .3mm solid var(--acc); border-radius: 2mm; padding: calc(var(--k)*2mm) 3mm }
.cf b { display: block; font-size: calc(var(--k) * 9pt); color: ${INCHIOSTRO} } .cf span { font-size: calc(var(--k) * 8.1pt); color: #5c6166; line-height: 1.32 }
.nota { font-size: 8pt; color: #5f646a; margin-top: 2.5mm; line-height: 1.35 }
.sw { display: inline-block; width: 6.4mm; height: 6.4mm; border-radius: 50%; background: center/cover; box-shadow: inset 0 0 0 .3mm rgba(0,0,0,.12); margin: 0 .9mm .9mm 0; vertical-align: middle }
.sw.lucido { box-shadow: inset 0 -1.2mm 2mm rgba(0,0,0,.22), inset 0 1mm 1.6mm rgba(255,255,255,.7), 0 0 0 .3mm rgba(0,0,0,.1) }
.mods { display: grid; gap: calc(var(--k)*3.2mm) 3.4mm } .md { text-align: left }
.md .mi { border-radius: 1.8mm; background: #f1efea center/cover no-repeat; box-shadow: inset 0 0 0 .3mm rgba(0,0,0,.05) }
.md .mi.ic { background: ${CREMA}; display: flex; align-items: center; justify-content: center; padding: 3mm } .md .mi.ic svg { width: 100%; height: 100% }
.md b { display: block; font-size: calc(var(--k) * 10.4pt); color: ${INCHIOSTRO}; margin-top: 1.5mm; letter-spacing: .4px }
.md span { display: block; font-size: calc(var(--k) * 7.9pt); color: #5c6166; line-height: 1.3; margin-top: .4mm }`;

// ---------- pastiglie delle finiture ----------
async function pastiglie(f: Famiglia): Promise<string> {
  const m = MATERIA[f.chiave];
  const legno = async (n = 14) => (await Promise.all(FINITURE_FOTO.slice(0, n).map(async (s) => `<i class="sw" style="background-image:url(${await img(`${D}/f-${s}.jpg`, 90)})"></i>`))).join("");
  const ral = (lista: string[][], lucido = false) => lista.map(([c]) => `<i class="sw${lucido ? " lucido" : ""}" style="background:${c}"></i>`).join("");
  if (m === "legno") return legno();
  if (m === "opaco") return ral(RAL_OPACHI);
  if (m === "lucido") return ral(RAL_LUCIDI, true);
  if (m === "misto") return `${await legno(7)}<span style="font-size:8pt;color:#8a8f95;margin:0 1.6mm">+</span>${f.chiave === "legno-opaco" ? ral(RAL_OPACHI.slice(0, 5)) : ral(RAL_LUCIDI.slice(0, 5), f.chiave === "legno-lucido")}`;
  if (m === "eco") return (await Promise.all(["olmo-bianco", "olmo-nocciola", "palissandro-bianco", "bianco-liscio"].map(async (s) => `<i class="sw" style="background-image:url(${await img(`immagini/porte-eco/colore-${s}.webp`, 90)})"></i>`))).join("");
  return `${ral([["#f4f1ea"], ["#e8e6e1"], ["#4a4d50"]])}${ral([["#1d1f22"], ["#b3162a"]], true)}<i class="sw" style="background:linear-gradient(135deg,#dbe9ec,#a9c4cb)"></i>`;
}

async function fotoModello(f: Famiglia, m: Modello, lato = 520, alt = 50): Promise<string> {
  const h = `height:calc(var(--k)*${alt}mm);`;
  if (f.chiave === "rasomuro") return `<div class="mi ic" style="${h}">${svgApertura(APERTURA_RASO[m.codice.toLowerCase()] ?? "battente", ACCENTO.rasomuro)}</div>`;
  const src = f.chiave === "eco" ? `immagini/porte-eco/${ECO_FOTO[m.codice.toLowerCase()] ?? "bianco-liscio"}.webp` : `${D}/m-${m.codice.toLowerCase()}.jpg`;
  const pos = f.chiave === "eco" ? "center" : "center 42%";
  return `<div class="mi" style="${h}background-image:url(${await img(src, lato)});background-position:${pos}${f.chiave === "eco" ? ";background-size:contain;background-color:#f4f2ee" : ""}"></div>`;
}

// ---------- pagine introduttive ----------
async function copertina(): Promise<string> {
  const foto = await img(`${D}/mood-copertina.jpg`, 2000);
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${foto});background-position:38% center"></div>
<div class="velo" style="top:0;height:72mm;background:linear-gradient(180deg,rgba(14,20,28,.7) 0%,rgba(14,20,28,.28) 60%,rgba(14,20,28,0) 100%)"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.92) 0%,rgba(12,18,24,.55) 55%,rgba(12,18,24,0) 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff">
  <div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
  <div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Porte · Catalogo</div>
  <div style="font-size:50pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
  <div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm;opacity:.95">${T(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85);letter-spacing:.4px">
  <span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}

async function manifesto(pag: Record<string, number>): Promise<string> {
  const foto = await img(`${D}/mood-manifesto.jpg`, 1600);
  const voci = FAMIGLIE.map((f, i) => `<div class="iv"><span class="n" style="color:${ACCENTO[f.chiave]}">${n2(i + 1)}</span><b>${T(f.nome)}</b><span class="p">${pag[f.chiave]}</span></div>`).join("");
  const altre = [["Finiture", "finiture"], ["Vetri", "vetri"], ["Aperture", "aperture"], ["Misure e muro", "misure"], ["Com'è fatta", "costruzione"], ["Maniglie e su misura", "maniglie"], ["A confronto", "confronto"], ["Glossario", "glossario"]]
    .map(([n, k]) => `<span>${n} <b>${pag[k]}</b></span>`).join("");
  const css = `<style>.ivs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 8mm; margin-top: 1.5mm } .iv { display: flex; align-items: baseline; gap: 2mm; padding: 1.25mm 0; border-bottom: .3mm solid #efeae0 }
.iv .n { font-weight: 800; font-size: 8.6pt; width: 6mm; flex: none } .iv b { flex: 1; font-size: 9.6pt; color: ${INCHIOSTRO}; font-weight: 600 } .iv .p { font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 9.6pt }
.alt { display: flex; flex-wrap: wrap; gap: 1.6mm 6mm; margin-top: 3mm } .alt span { font-size: 9pt; color: #4a4f55 } .alt b { color: ${ARANCIO_SCURO} }</style>`;
  return pagina(`${css}
<div class="foto" style="height:112mm;background-image:url(${foto});background-position:center 60%"></div>
<div class="velo" style="top:70mm;height:43mm;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,#fff 100%)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div class="man" style="position:absolute;left:15mm;right:15mm;top:92mm">
  <div class="occhiello">Il nostro manifesto</div>
  <div class="serif" style="font-size:28pt;font-style:italic;line-height:1.05;color:${INCHIOSTRO};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
  <div class="serif" style="font-size:12.2pt;line-height:1.46;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:3.5mm">${T(C.manifesto.testo)}</div>
  <div class="occhiello" style="margin-top:5mm">Le famiglie · dalla più semplice alla più ricercata</div>
  <div class="ivs">${voci}</div>
  <div class="alt">${altre}</div>
</div>`, { classe: "vivo" });
}

async function scegliere(pag: Record<string, number>): Promise<string> {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${T(q.titolo)}</b><p>${T(q.testo)}</p></div></div>`).join("");
  const mappa = (await Promise.all(FAMIGLIE.map(async (f) => {
    const h = heroDi(f);
    const u = await img(h.src, 360);
    return `<div class="mp" style="border-color:${ACCENTO[f.chiave]}"><div class="mf" style="background:url(${u}) ${h.pos ?? "center"}/cover"></div><div class="mb"><b>${T(f.nome)}</b><div class="mr">${pallini(f.fascia, ACCENTO[f.chiave])}<span>pag. ${pag[f.chiave]}</span></div></div></div>`;
  }))).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.2mm) 3.2mm } .qa > span { flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.2mm }
.qa b { font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .5mm } .qa p { font-size: calc(var(--k)*8.4pt); line-height: 1.38; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm } .mps { display: grid; grid-template-columns: repeat(6, 1fr); gap: 2.4mm; margin-top: 3mm }
.mp { border: .35mm solid; border-radius: 2mm; overflow: hidden } .mf { height: calc(var(--k)*25mm) } .mb { padding: 1.3mm 1.8mm 1.6mm }
.mb b { display: block; font-size: calc(var(--k)*7.6pt); color: ${INCHIOSTRO}; line-height: 1.18; min-height: calc(var(--k)*6.4mm) } .mr { display: flex; justify-content: space-between; align-items: center; margin-top: 1mm }
.mr .dots i { width: 1.7mm; height: 1.7mm } .mr .dots { gap: .5mm } .mr span { font-size: 6.6pt; color: #8a8f95 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare la tua porta</h1>
<div class="qas" style="margin-top:4mm">${qa}</div>
<div class="occhiello" style="margin-top:5mm">La gamma a colpo d'occhio</div><h2 style="margin-top:1mm">Diciassette famiglie, dalla più semplice alla più ricercata</h2>
<div class="mps">${mappa}</div>
<p class="nota">I pallini indicano la fascia, dalla soluzione più accessibile ${pallini(1)} alla più ricercata ${pallini(5)}. Il prezzo dipende da modello, finitura, apertura e misure: lo prepara il tuo consulente P&amp;C dopo il sopralluogo.</p>`,
  { testa: testa("<b>Come scegliere</b>") });
}

// ---------- pagine della famiglia ----------
const conPaginaModelli = (f: Famiglia) => f.modelli.length > 4;
const pagineDi = (f: Famiglia) => 1 + (conPaginaModelli(f) ? 1 : 0);

async function famiglia(f: Famiglia, n: number): Promise<string> {
  const acc = ACCENTO[f.chiave], h = heroDi(f);
  const u = await img(h.src, 1700);
  const pochi = !conPaginaModelli(f);
  const quattro = f.modelli.slice(0, 4), altezza = f.modelli.length <= 2 ? 74 : 50;
  const titoloMod = f.chiave === "eco" ? "Le finiture" : f.chiave === "rasomuro" ? "Le aperture" : f.modelli.length > 1 ? "I modelli" : "Il modello";
  const mods = `<div class="sez">${titoloMod}</div>
<div class="mods" style="grid-template-columns:repeat(4,1fr)">${(await Promise.all(quattro.map(async (m) => `<div class="md">${await fotoModello(f, m, 480, altezza)}<b>${T(m.codice)}</b><span>${T(m.descrizione)}</span></div>`))).join("")}</div>
${pochi ? "" : `<p class="nota" style="font-size:8pt;color:${acc}"><b>${f.modelli.length - 4 === 1 ? "…e un altro" : `…e altri ${f.modelli.length - 4}`}</b>: tutti e ${f.modelli.length} ${f.chiave === "rasomuro" ? "i modi di aprire" : "i modelli"} nella pagina seguente.</p>`}`;
  const css = `<style>.fh { margin: -11mm -15mm 0; height: calc(var(--k)*112mm); display: flex; position: relative }
.fh .pn { flex: 1; background: var(--acc); color: #fff; position: relative; padding: 11mm 8mm 8mm 15mm; display: flex; flex-direction: column; justify-content: flex-end }
.fh .pn:after { content: ""; position: absolute; inset: 0; background: linear-gradient(160deg, rgba(255,255,255,.08), rgba(0,0,0,.22)); pointer-events: none }
.fh .ph { width: 96mm; background: center/cover no-repeat } .fh .nn { position: absolute; right: 7mm; top: 9mm; color: rgba(255,255,255,.22); font-size: 64pt; font-weight: 800; line-height: .9; letter-spacing: -2px }
.fh .lg { position: absolute; left: 15mm; top: 11mm; background: rgba(255,255,255,.94); border-radius: 2mm; padding: 2mm 3mm; z-index: 2 } .fh .t { position: relative; z-index: 2 }
.cols { display: flex; gap: 6mm; margin-top: 1mm } .cols > div:first-child { flex: 1.35 } .cols > div:last-child { flex: 1 }
.inf { background: ${CREMA}; border-radius: 2.2mm; padding: calc(var(--k)*2.6mm) 3.4mm; margin-top: calc(var(--k)*3.6mm) } .inf h5 { font-size: 7.6pt; letter-spacing: 1.4px; text-transform: uppercase; color: var(--acc); margin: calc(var(--k)*1.6mm) 0 .8mm }
.inf h5:first-child { margin-top: 0 } .inf p { font-size: calc(var(--k)*8.4pt); line-height: 1.38; color: #3a3f45 }</style>`;
  return pagina(`${css}
<div class="fh"><div class="pn"><div class="lg">${logo(10)}</div><div class="nn">${n2(n)}</div>
  <div class="t"><div style="font-size:8.4pt;letter-spacing:2.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO};line-height:1.35">${T(f.tipo)}</div>
  <div style="font-size:calc(var(--k)*31pt);font-weight:800;line-height:1.02;letter-spacing:-.8px;margin-top:2.4mm">${T(f.nome)}</div>
  <div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;margin-top:3mm;opacity:.95">${T(f.claim)}</div>
  <div style="margin-top:4mm;display:flex;align-items:center;gap:2.4mm;font-size:7.6pt;letter-spacing:1.4px;text-transform:uppercase;opacity:.85">Fascia ${pallini(f.fascia, ARANCIO, "rgba(255,255,255,.3)")}</div></div></div>
  <div class="ph" style="background-image:url(${u});background-position:${h.pos ?? "center"}"></div></div>
<div class="serif" style="font-size:calc(var(--k)*11.8pt);font-style:italic;line-height:1.48;color:#3a3f45;margin-top:calc(var(--k)*5mm)">${T(f.racconto)}</div>
<div class="cols"><div><div class="sez">Com'è fatta</div><p style="font-size:calc(var(--k)*9.2pt);color:#3a3f45;line-height:1.45">${T(f.descrizione)}</p>
  <div class="sez">Perché sceglierla</div><ul class="punti">${f.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div>
  <div><div class="inf"><h5>Finiture</h5><div>${await pastiglie(f)}</div><p>${T(f.finiture)}</p><h5>Aperture</h5><p>${T(f.aperture)}</p></div></div></div>
${mods}`, { classe: "fam", stile: `--acc:${acc}` });
}

async function paginaModelli(f: Famiglia): Promise<string> {
  const acc = ACCENTO[f.chiave];
  const tanti = f.modelli.length > 6;
  const raso = f.chiave === "rasomuro";
  const cols = tanti ? 5 : 3, alt = tanti ? 47 : raso ? 48 : 80;
  const voci = await Promise.all(f.modelli.map(async (m) => `<div class="md">${await fotoModello(f, m, tanti ? 420 : 640, alt)}<b>${T(m.codice)}</b><span>${T(m.descrizione)}</span></div>`));
  return pagina(`<div class="occhiello">${T(f.nome)} · i modelli</div><h1 style="margin-top:1.5mm">${raso ? "Sei modi di aprire il raso muro" : `${f.modelli.length} modelli, una sola famiglia`}</h1>
<p style="margin-top:2.4mm;color:#4a4f55;font-size:calc(var(--k)*9.6pt)">${T(f.finiture)} · ${T(f.aperture)}</p>
<div class="mods" style="grid-template-columns:repeat(${cols},1fr);margin-top:5mm">${voci.join("")}</div>
${raso ? `<div style="display:flex;gap:3.4mm;margin-top:6mm;height:calc(var(--k)*92mm)">${(await Promise.all([["rm-bordeaux", "Battente pitturato come la parete"], ["rm-scuro", "Laccato nel colore dell'arredo"], ["rm-bilico", "Bilico in vetro, a tutta altezza"]].map(async ([x, n]) => `<div style="flex:1;border-radius:2.4mm;background:url(${await img(`${D}/${x}.jpg`, 700)}) center/cover;position:relative;overflow:hidden"><span style="position:absolute;left:0;right:0;bottom:0;padding:6mm 3mm 2.4mm;background:linear-gradient(0deg,rgba(12,18,24,.82),rgba(12,18,24,0));color:#fff;font-weight:700;font-size:9pt">${n}</span></div>`))).join("")}</div>` : ""}
<p class="nota">Il codice di ogni modello è quello che trovi nell'offerta. Foto indicative: finitura, maniglia e vetro si scelgono con il consulente.</p>`,
  { testa: testa(`${T(f.nome)} · <b>I modelli</b>`), stile: `--acc:${acc}` });
}

// ---------- pagine comuni ----------
async function finiture(): Promise<string> {
  const legno = (await Promise.all(FINITURE_FOTO.map(async (s, i) => `<div class="fl"><i style="background-image:url(${await img(`${D}/f-${s}.jpg`, 220)})"></i><span>${T(C.finitureLegno.nomi[i] ?? s)}</span></div>`))).join("");
  const tre = (await Promise.all([["s1v", "Effetto legno"], ["pt3", "Laccato opaco"], ["ria", "Laccato lucido"]].map(async ([c, n]) =>
    `<div style="flex:1;height:calc(var(--k)*62mm);border-radius:2.4mm;background:url(${await img(`${D}/m-${c}.jpg`, 600)}) center 40%/cover;position:relative;overflow:hidden"><span style="position:absolute;left:0;right:0;bottom:0;padding:5mm 3mm 2.4mm;background:linear-gradient(0deg,rgba(12,18,24,.8),rgba(12,18,24,0));color:#fff;font-weight:700;font-size:9.6pt">${n}</span></div>`))).join("");
  const chips = (lista: string[][], lucido: boolean) => lista.map(([c, nome]) => `<div class="pc"><i class="${lucido ? "lu" : ""}" style="background:${c}"></i><span>${T(nome)}</span></div>`).join("");
  const css = `<style>.fls { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3.4mm 3mm; margin-top: 3mm } .fl i { display: block; height: calc(var(--k)*24mm); border-radius: 1.6mm; background: center/cover; box-shadow: 0 .8mm 2mm rgba(0,0,0,.14) }
.fl span { display: block; font-size: calc(var(--k)*8pt); font-weight: 600; color: ${INCHIOSTRO}; margin-top: 1.4mm; text-align: center }
.pcs { display: flex; flex-wrap: wrap; gap: 3.4mm 4mm; margin-top: 2.6mm } .pc { width: 15mm; text-align: center } .pc i { display: block; width: 12mm; height: 12mm; border-radius: 50%; margin: 0 auto; border: .3mm solid rgba(0,0,0,.1); box-shadow: 0 .8mm 2mm rgba(0,0,0,.14) }
.pc i.lu { box-shadow: inset 0 -2mm 3mm rgba(0,0,0,.25), inset 0 1.6mm 2.4mm rgba(255,255,255,.75), 0 .8mm 2mm rgba(0,0,0,.18) } .pc span { display: block; font-size: 7.2pt; color: #4a4f55; margin-top: 1.2mm }</style>`;
  return pagina(`${css}<div class="occhiello">Finiture</div><h1 style="margin-top:1.5mm">${T(C.finitureLegno.titolo)}</h1>
<p style="margin-top:2.6mm;color:#4a4f55">${T(C.finitureLegno.testo)}</p>
<div class="fls">${legno}</div><p class="nota">${T(C.finitureLegno.nota)} Le foto delle finiture sono indicative: fa fede il campionario in showroom.</p>
<div class="sez" style="--acc:${ARANCIO_SCURO};margin-top:6mm">${T(C.laccati.titolo)}</div><p style="color:#4a4f55">${T(C.laccati.testo)}</p>
<div style="display:flex;gap:8mm;margin-top:3mm"><div style="flex:1.3"><div class="occhiello" style="font-size:7.6pt">Laccato opaco · qualsiasi colore RAL</div><div class="pcs">${chips(RAL_OPACHI, false)}</div></div>
<div style="flex:1"><div class="occhiello" style="font-size:7.6pt">Laccato lucido · qualsiasi colore RAL</div><div class="pcs">${chips(RAL_LUCIDI, true)}</div></div></div>
<p class="nota">Alcuni esempi fra le centinaia di tinte della scala RAL. I colori stampati sono indicativi: fa fede la mazzetta.</p>
<div style="display:flex;gap:3.4mm;margin-top:5mm">${tre}</div>`,
  { testa: testa("<b>Finiture</b>") });
}

async function vetri(): Promise<string> {
  const grande = await img(`${D}/v-grande.jpg`, 1300);
  const pannelli = (await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(async (i) => `<i style="background-image:url(${await img(`${D}/v-${i}.jpg`, 300)})"></i>`))).join("");
  const modelli = FAMIGLIE.flatMap((f) => f.modelli.filter((m) => /vetro/i.test(m.descrizione)).map((m) => m.codice)).filter((c) => /^[A-Z0-9]{3}$/.test(c));
  const css = `<style>.vps { display: grid; grid-template-columns: repeat(8, 1fr); gap: 2.6mm; margin-top: 4mm } .vps i { display: block; height: calc(var(--k)*72mm); border-radius: 1.4mm; background: #e9eeef center/cover; box-shadow: 0 .8mm 2.4mm rgba(0,0,0,.14) }</style>`;
  return pagina(`${css}<div class="occhiello">Vetri</div><h1 style="margin-top:1.5mm">${T(C.vetri.titolo)}</h1>
<p style="margin-top:2.6mm;color:#4a4f55">${T(C.vetri.testo)}</p>
<div class="vps">${pannelli}</div>
<div style="display:flex;gap:5mm;margin-top:6mm;height:calc(var(--k)*128mm)">
  <div style="flex:1.3;border-radius:2.6mm;background:url(${grande}) center/cover"></div>
  <div style="flex:1;display:flex;flex-direction:column;gap:3mm">
    <div class="cf" style="--acc:${ARANCIO_SCURO}"><b>Sabbiati decorati</b><span>Disegni floreali, geometrici e astratti incisi sul vetro: lasciano passare la luce e proteggono la riservatezza.</span></div>
    <div class="cf" style="--acc:${ARANCIO_SCURO}"><b>Stampa digitale</b><span>Un'immagine, un motivo o un colore a scelta, stampato sul vetro: la porta diventa un pezzo unico.</span></div>
    <div class="cf" style="--acc:${ARANCIO_SCURO}"><b>Dove si monta</b><span>Sui modelli con vetro${modelli.length ? ` (${esc(modelli.slice(0, 10).join(", "))}${modelli.length > 10 ? "…" : ""})` : ""}: il disegno si sceglie insieme al consulente.</span></div>
  </div>
</div>
<p class="nota">I decori stampati sono esempi: il campionario completo dei vetri è in showroom.</p>`, { testa: testa("<b>Vetri</b>") });
}

function aperture(): string {
  const voci = C.aperture.map((a) => `<div class="ap"><div class="ai">${svgApertura(a.chiave)}</div><div><b>${T(a.nome)}</b><p>${T(a.testo)}</p></div></div>`).join("");
  const css = `<style>.aps { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*3.4mm) 6mm; margin-top: 5mm } .ap { display: flex; gap: 4mm; align-items: center; background: ${CREMA}; border-radius: 2.2mm; padding: calc(var(--k)*3.2mm) 3mm }
.ai { flex: none; width: 40mm; height: calc(var(--k)*34mm); background: #fff; border-radius: 1.6mm; padding: 1.6mm } .ai svg { width: 100%; height: 100% }
.ap b { font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO} } .ap p { font-size: calc(var(--k)*8.5pt); line-height: 1.38; color: #4a4f55; margin-top: .6mm }</style>`;
  return pagina(`${css}<div class="occhiello">Aperture</div><h1 style="margin-top:1.5mm">Dieci modi di aprire una porta</h1>
<p style="margin-top:2.6mm;color:#4a4f55">La stessa porta si può avere battente, scorrevole, a libro o a ventola: si sceglie in base allo spazio davanti e dietro la porta, e a come si usa la stanza. I disegni sono la vista dall'alto.</p>
<div class="aps">${voci}</div>
<p class="nota">Non tutte le aperture sono disponibili per ogni modello: le trovi indicate nella pagina di ogni famiglia. Quasi tutte esistono anche a 2 ante.</p>`, { testa: testa("<b>Aperture</b>") });
}

async function misure(): Promise<string> {
  const FOTO_MISURE = await img(`${D}/rm-scuro.jpg`, 1300);
  const bat = [[60, 68, 70, 80], [70, 78, 80, 90], [80, 88, 90, 100], [90, 98, 100, 110]];
  const sco = [[60, 65, 76], [70, 75, 86], [80, 85, 96], [90, 95, 106]];
  const css = `<style>table.mis th { background: ${INCHIOSTRO}; color: #fff; font-size: 8pt; padding: 2mm 2mm; font-weight: 600; text-align: center }
table.mis td { font-size: calc(var(--k)*9pt); padding: calc(var(--k)*1.7mm) 2mm; border-bottom: .3mm solid #ebe7df; text-align: center } table.mis tr:nth-child(even) td { background: #fcfbf8 } table.mis td:first-child { font-weight: 700; color: ${INCHIOSTRO} }
.tb { flex: 1 } .tb h4 { font-size: calc(var(--k)*10.4pt); color: ${INCHIOSTRO}; margin-bottom: 1.6mm } .tb small { display: block; font-size: 7.4pt; color: #8a8f95; margin-top: 1.4mm; line-height: 1.35 }</style>`;
  return pagina(`${css}<div class="occhiello">Misure e muro</div><h1 style="margin-top:1.5mm">${T(C.misure.titolo)}</h1>
<p style="margin-top:2.6mm;color:#4a4f55">${T(C.misure.testo)}</p>
<div style="display:flex;gap:6mm;margin-top:4mm">
  <div class="tb"><h4>Porta battente</h4><table class="mis"><tr><th>Luce netta</th><th>Esterno telaio</th><th>Foro muro</th><th>Ingombro max</th></tr>${bat.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</table>
  <small>Misure in cm. Altezza: luce netta 210, esterno telaio 214, foro muro 215, ingombro max 220. Telai standard da 8, 11 e 13 cm.</small></div>
  <div class="tb"><h4>Scorrevole a scomparsa</h4><table class="mis"><tr><th>Luce netta</th><th>Foro muro</th><th>Ingombro max</th></tr>${sco.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</table>
  <small>Misure in cm. Altezza: luce netta 209,5, foro muro 215, ingombro max 220. Telaio standard da 11 cm.</small></div>
</div>
<div class="sez" style="--acc:${ARANCIO_SCURO};margin-top:6mm">${T(C.muro.titolo)}</div>
<p style="color:#4a4f55">${T(C.muro.testo)}</p>
<ul class="punti" style="--acc:${ARANCIO_SCURO};grid-template-columns:1fr 1fr;margin-top:3mm">${C.muro.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>
<div class="box" style="margin-top:6mm;--acc:${ARANCIO_SCURO}"><h4>Le misure le prendiamo noi</h4><p>Le tabelle servono a farsi un'idea. Al sopralluogo il tecnico P&amp;C misura il foro, lo spessore del muro e il pavimento finito: la porta si ordina solo dopo.</p></div>
<div style="margin-top:5mm;height:calc(var(--k)*66mm);border-radius:2.6mm;background:url(${FOTO_MISURE}) center 55%/cover"></div>`,
  { testa: testa("<b>Misure e muro</b>") });
}

async function costruzione(): Promise<string> {
  const tech = ["t-telaio", "t-mostrine", "t-cerniera", "t-serratura"];
  const voci = await Promise.all(C.costruzione.punti.slice(0, 4).map(async (v, i) => `<div class="tc"><i style="background-image:url(${await img(`${D}/${tech[i]}.jpg`, 360)})"></i><b>${T(v.nome)}</b><span>${T(v.testo)}</span></div>`));
  const accFoto: [string, string][] = [["a-cerniera-cromo", "Cerniera a scomparsa cromo satinato"], ["a-cerniera-nera", "Cerniera a scomparsa nera"], ["a-cerniera-bianca", "Cerniera a scomparsa bianca"],
    ["a-kit-tondo", "Kit scorrevole tondo"], ["a-kit-quadrato", "Kit scorrevole quadrato"], ["a-kit-bianco", "Kit scorrevole bianco"], ["a-kit-nero", "Kit scorrevole nero"], ["a-kit-bronzo", "Kit scorrevole bronzo"],
    ["a-kit-antracite", "Kit scorrevole antracite"]];
  const ac = await Promise.all(accFoto.map(async ([f, n]) => `<div class="ac"><i style="background-image:url(${await img(`${D}/${f}.jpg`, 260)})"></i><span>${n}</span></div>`));
  const testi = C.accessori.map((a) => `<div class="cf"><b>${T(a.nome)}</b><span>${T(a.testo)}</span></div>`).join("");
  const css = `<style>.tcs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm; margin-top: 4mm } .tc i { display: block; height: calc(var(--k)*52mm); border-radius: 2mm; background: #fff center/contain no-repeat; border: .3mm solid #ece7dc }
.tc b { display: block; font-size: calc(var(--k)*9.6pt); color: ${INCHIOSTRO}; margin-top: 1.6mm } .tc span { display: block; font-size: calc(var(--k)*8pt); color: #5c6166; line-height: 1.33; margin-top: .5mm }
.acs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3mm; margin-top: 3mm } .ac i { display: block; height: calc(var(--k)*26mm); border-radius: 1.4mm; background: #fff center/cover; border: .3mm solid #ece7dc } .ac span { display: block; font-size: 7.4pt; color: #5c6166; line-height: 1.2; margin-top: 1mm; text-align: center }
.ats { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm; margin-top: 4mm }</style>`;
  return pagina(`${css}<div class="occhiello">Com'è fatta</div><h1 style="margin-top:1.5mm">${T(C.costruzione.titolo)}</h1>
<div class="tcs">${voci.join("")}</div>
<div class="sez" style="--acc:${ARANCIO_SCURO};margin-top:7mm">Accessori, di serie e a richiesta</div>
<div class="acs">${ac.join("")}</div>
<div class="ats" style="--acc:${ARANCIO_SCURO}">${testi}</div>`, { testa: testa("<b>Com'è fatta</b>") });
}

async function maniglie(): Promise<string> {
  const g = await Promise.all(["g-1", "g-2", "g-4", "g-5", "g-6", "g-11", "g-12", "g-15"].map(async (s) => `<i style="background-image:url(${await img(`${D}/${s}.jpg`, 360)})"></i>`));
  const foto = await img(`${D}/mood-scegliere.jpg`, 1500);
  const css = `<style>.mgs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; margin-top: 4mm } .mgs i { display: block; height: calc(var(--k)*22mm); border-radius: 1.8mm; background: #fff center/contain no-repeat; border: .3mm solid #ece7dc; background-origin: content-box; padding: 2mm }</style>`;
  return pagina(`${css}<div class="occhiello">Maniglie</div><h1 style="margin-top:1.5mm">${T(C.maniglie.titolo)}</h1>
<p style="margin-top:2.6mm;color:#4a4f55">${T(C.maniglie.testo)}</p>
<div class="mgs">${g.join("")}</div>
<div class="sez" style="--acc:${ARANCIO_SCURO};margin-top:8mm">Su misura</div>
<div style="display:flex;gap:5mm;margin-top:2mm;height:calc(var(--k)*112mm)">
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center"><div class="serif" style="font-size:calc(var(--k)*21pt);font-style:italic;line-height:1.12;color:${INCHIOSTRO}">${T(C.suMisura.titolo)}</div>
  <p style="margin-top:3mm;color:#3a3f45">${T(C.suMisura.testo)}</p></div>
  <div style="flex:1.25;border-radius:2.6mm;background:url(${foto}) center/cover"></div>
</div>`, { testa: testa("<b>Maniglie e su misura</b>") });
}

function confronto(): string {
  const righe = FAMIGLIE.map((f) => `<tr><td><span class="mat" style="background:${ACCENTO[f.chiave]}"></span><b>${T(f.nome)}</b></td><td>${T(f.modelli.map((m) => m.codice).join(" · "))}</td><td>${T(f.finiture)}</td><td style="white-space:nowrap">${pallini(f.fascia, ACCENTO[f.chiave])}</td></tr>`).join("");
  const css = `<style>table.cnf th { background: ${INCHIOSTRO}; color: #fff; font-size: 8pt; text-align: left; padding: 2.2mm 2.2mm; font-weight: 600 }
table.cnf td { font-size: calc(var(--k)*8.2pt); padding: calc(var(--k)*2mm) 2.2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.28; color: #3a3f45 } table.cnf tr:nth-child(even) td { background: #fcfbf8 }
table.cnf td b { color: ${INCHIOSTRO}; font-size: calc(var(--k)*8.8pt) } table.cnf .dots i { width: 1.9mm; height: 1.9mm } table.cnf .dots { gap: .6mm }
.mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.6mm; vertical-align: middle }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Tutta la gamma in una pagina</h1>
<table class="cnf" style="margin-top:4mm"><tr><th style="width:48mm">Famiglia</th><th style="width:50mm">Modelli</th><th>Finiture</th><th style="width:16mm">Fascia</th></tr>${righe}</table>
<p class="nota">Dalla prima all'ultima riga, dalla soluzione più accessibile alla più ricercata. Il prezzo esatto dipende da finitura, apertura e misure.</p>`,
  { testa: testa("<b>A confronto</b>") });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${T(g.termine)}</b><p>${T(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k)*4mm) 8mm; margin-top: 5mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.2mm } .gl b { font-size: calc(var(--k)*10.8pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9pt); margin-top: 1mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle porte, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:8mm;background:${CREMA};border-radius:2.5mm;padding:4.5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:1.6mm;font-size:calc(var(--k)*9.6pt)">Sopralluogo e misure, scelta di modello, finitura, apertura e maniglia, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: la conferma d'ordine fa fede.</p></div>`,
  { testa: testa("<b>Glossario</b>") });
}

async function retro(): Promise<string> {
  const foto = await img(`${D}/mood-chiusura.jpg`, 1800);
  return pagina(`
<div class="foto" style="height:150mm;background-image:url(${foto});background-position:center 55%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0) 0%,${INCHIOSTRO} 100%)"></div>
<div class="velo" style="top:150mm;bottom:0;background:${INCHIOSTRO}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center">
  <div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
  <p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p>
  <div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
  <p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
  <div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
  <p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo porte interne, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p>
</div>`, { classe: "vivo", senzaPiede: true });
}

// ---------- assemblaggio ----------
async function main() {
  const pag: Record<string, number> = {};
  let p = 4;
  for (const f of FAMIGLIE) { pag[f.chiave] = p; p += pagineDi(f); }
  for (const k of ["finiture", "vetri", "aperture", "misure", "costruzione", "maniglie", "confronto", "glossario"]) pag[k] = p++;
  const totale = p; // + retro

  const html: string[] = [await copertina(), await manifesto(pag), await scegliere(pag)];
  let i = 0;
  for (const f of FAMIGLIE) {
    html.push(await famiglia(f, ++i));
    if (conPaginaModelli(f)) html.push(await paginaModelli(f));
  }
  html.push(await finiture(), await vetri(), aperture(), await misure(), await costruzione(), await maniglie(), confronto(), glossario(), await retro());
  if (numero !== totale) throw new Error(`numerazione: ${numero} pagine, attese ${totale}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo porte interne P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  const ritocchi: string[] = await page.evaluate(`(() => {
    const note = [];
    document.querySelectorAll(".pag").forEach((pg, i) => {
      if (pg.classList.contains("vivo")) {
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
