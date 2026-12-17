// Genera il «Catalogo serramenti P&C» unico (Ugo 17/12/2026: «un catalogo unico dal prezzo più basso, per ultimi gli alzanti, da far sfogliare al cliente»):
// copertina, introduzione e indice, come scegliere (scala delle serie), confronto e aperture, due facciate per ogni serie di finestre (dalla più accessibile
// alla più prestigiosa), sezione «Alzanti scorrevoli» con una facciata per serie, glossario e retro. Nessun prezzo in euro e nessun fornitore nominato.
// Uso: npx tsx scripts/listini/genera_catalogo_serramenti.ts [contenuti.json]   (di serie scripts/listini/catalogo-serramenti-testi.json: per cambiare un testo si modifica quel file e si rilancia; serve Playwright e pdftoppm)
// I testi stanno nel JSON (schema: copertina, introduzione, comeScegliere, glossario, serie[]); le foto in public/immagini/catalogo-serramenti/ (ritagli
// delle schede P&C, già senza marchi di terzi), i render in public/immagini/serramenti/ e public/immagini/categorie/, i disegni degli alzanti in public/immagini/alzanti/.
// Esce in public/cataloghi/catalogo-serramenti/ (PDF + copertina.jpg + pagine/p-<n>.jpg per l'anteprima).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-serramenti";
export const FILE_CATALOGO_SERRAMENTI = `/cataloghi/${SLUG}/Catalogo-serramenti-PC.pdf`;

// ---------- contenuti ----------
type Serie = {
  chiave: string; nome: string; materiale: string; fascia: number; claim: string; intro: string; punti: string[];
  dati: [string, string][]; vetroDiSerie: string; colori: string; aperture: string[];
  versioni?: { nome: string; nota: string }[]; idealePer: string;
  confronto: { profondita: string; camere: string; uf: string; vetro: string; garanzia: string };
};
type Contenuti = {
  copertina: { titolo: string; sottotitolo: string };
  introduzione: { titolo: string; testo: string };
  comeScegliere: { domanda: string; risposta: string }[];
  glossario: { termine: string; spiegazione: string }[];
  alzanti?: { titolo?: string; testo?: string };
  serie: Serie[];
};
const fileContenuti = process.argv[2] ?? "scripts/listini/catalogo-serramenti-testi.json";
const C: Contenuti = JSON.parse(readFileSync(fileContenuti, "utf8"));
const FINESTRE = C.serie.filter((s) => !s.chiave.startsWith("alzante"));
const ALZANTI = C.serie.filter((s) => s.chiave.startsWith("alzante"));

// ---------- colori (palette P&C, accento per materiale) ----------
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INCHIOSTRO = "#1f2a33", CREMA = "#faf6ee", GRIGIO = "#f2f2f2";
function accento(materiale: string): string {
  const m = materiale.toLowerCase();
  if (m.includes("legno")) return "#9a6235";
  if (m.includes("acciaio")) return "#3a4048";
  if (m.includes("pvc") && m.includes("allum")) return "#6f7f8e";
  if (m.includes("allum")) return "#56677a";
  return ARANCIO_SCURO;
}

// ---------- immagini (ridotte e in JPEG, così il PDF resta leggero) ----------
const cache = new Map<string, string>();
async function img(rel: string, lato = 1400, rifila = false): Promise<string> {
  const k = `${rel}@${lato}${rifila ? "r" : ""}`;
  if (cache.has(k)) return cache.get(k)!;
  const file = path.join(radice, "public", rel);
  let base = sharp(readFileSync(file), { density: 200 });
  if (rifila) base = sharp(await base.trim({ threshold: 8 }).toBuffer()).extend({ top: 12, bottom: 12, left: 12, right: 12, background: { r: 255, g: 255, b: 255, alpha: 0 } });
  const buf = await base
    .flatten({ background: "#ffffff" }).resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 78, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const esiste = (rel: string) => existsSync(path.join(radice, "public", rel));

/** Immagine grande della serie: `copri` = foto d'ambiente a riempimento, altrimenti render intero su fondo chiaro. */
const HERO: Record<string, { src: string; copri?: boolean }> = {
  optima: { src: "immagini/serramenti/f2a.webp" },
  zenith: { src: "immagini/catalogo-serramenti/zenith-ambiente.jpg", copri: true },
  fidra: { src: "immagini/catalogo-serramenti/fidra-ambiente.jpg", copri: true },
  fenix: { src: "immagini/serramenti/pf2a-soglia.webp" },
  plasma30: { src: "immagini/catalogo-serramenti/plasma30-esterno.jpg", copri: true },
  "plasma30-slim": { src: "immagini/catalogo-serramenti/slim-ambiente.jpg", copri: true },
  "plasma30-k": { src: "immagini/catalogo-serramenti/k-finestra.jpg" },
  acciaio: { src: "immagini/categorie/serramenti-infissi-in-acciaio-proart.webp" },
  "plasma30-wood": { src: "immagini/catalogo-serramenti/wood-ambiente.jpg", copri: true },
};
/** Dettaglio del profilo nella facciata dei dati (solo dove c'è un'immagine della serie). */
const DETTAGLIO: Record<string, { src: string; didascalia: string }> = {
  optima: { src: "immagini/catalogo-serramenti/optima-profilo.jpg", didascalia: "Il profilo con i rinforzi in acciaio" },
  fidra: { src: "immagini/catalogo-serramenti/fidra-dettaglio.jpg", didascalia: "Dettaglio di anta e maniglia" },
  plasma30: { src: "immagini/catalogo-serramenti/plasma30-profilo.jpg", didascalia: "Sezione del profilo" },
  "plasma30-slim": { src: "immagini/catalogo-serramenti/slim-sezione.jpg", didascalia: "Sezione del profilo" },
  "plasma30-k": { src: "immagini/catalogo-serramenti/k-sezione.jpg", didascalia: "Sezione del profilo" },
  "plasma30-wood": { src: "immagini/catalogo-serramenti/wood-sezione.jpg", didascalia: "Sezione: legno all'interno, alluminio all'esterno" },
  zenith: { src: "immagini/serramenti/f1a.webp", didascalia: "Finestra a 1 anta-ribalta" },
  fenix: { src: "immagini/serramenti/f3a.webp", didascalia: "Finestra a 3 ante" },
};

const APERTURE: Record<string, { file: string | null; nome: string }> = {
  F1A: { file: "f1a", nome: "Finestra 1 anta" }, F2A: { file: "f2a", nome: "Finestra 2 ante" }, F3A: { file: "f3a", nome: "Finestra 3 ante" },
  F4A: { file: null, nome: "Finestra 4 ante" }, FF: { file: "ff", nome: "Fisso" }, W: { file: "w", nome: "Wasistas" }, BILICO: { file: "bilico", nome: "Bilico" },
  PF1A: { file: "pf1a", nome: "Portafinestra 1 anta" }, PF2A: { file: "pf2a", nome: "Portafinestra 2 ante" }, PF3A: { file: "pf3a", nome: "Portafinestra 3 ante" },
  PFF: { file: null, nome: "Portafinestra fissa" }, SOGLIA: { file: "pf2a-soglia", nome: "Soglia ribassata" },
  TRASLANTE: { file: "traslante", nome: "Traslante" }, TRASLANTE_RIP: { file: "traslante-rip", nome: "Traslante con fisso ripartito" },
};
const APERTURE_ALZANTI: Record<string, { file: string; nome: string }> = {
  "2A-FISSA": { file: "2a-fissa", nome: "2 ante, 1 fissa" }, "2A-SCORREVOLI": { file: "2a-scorrevoli", nome: "2 ante scorrevoli" },
  "3A": { file: "3a", nome: "3 ante" }, "4A": { file: "4a", nome: "4 ante" }, "4A-SCORREVOLI": { file: "4a-scorrevoli", nome: "4 ante scorrevoli" },
  MINIMALE: { file: "min-2a-fissa-soglia", nome: "Telaio fisso minimale" }, SOGLIA: { file: "2a-fissa-soglia", nome: "Soglia ribassata" },
};
const MAT_ALZANTE: Record<string, string> = { "alzante-pvc": "pvc", "alzante-pvcalu": "pvcalu", "alzante-alu": "alu", "alzante-legno": "legno" };
const HERO_ALZANTE: Record<string, string> = { "alzante-pvc": "pvc-2a-scorrevoli", "alzante-pvcalu": "pvcalu-2a-scorrevoli", "alzante-alu": "alu-2a-scorrevoli", "alzante-legno": "legno-min-2a-fissa-soglia" };
function svgAlzante(mat: string, file: string): string | null {
  for (const m of [mat, "pvc"]) { const rel = `immagini/alzanti/${m}-${file}.svg`; if (esiste(rel)) return rel; }
  return null;
}

// ---------- pezzi comuni ----------
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const pallini = (n: number, colore = ARANCIO) =>
  `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i style="background:${i <= n ? colore : "#e3ded3"}"></i>`).join("")}</span>`;
const chip = (t: string, colore: string) => `<span class="chip" style="background:${colore}">${esc(t)}</span>`;
let numero = 0;
function pagina(corpo: string, opz: { classe?: string; senzaPiede?: boolean; testa?: string; stile?: string } = {}): string {
  numero++;
  const testa = opz.testa ? `<div class="testa">${logo(11)}<span>${opz.testa}</span></div>` : "";
  const piede = opz.senzaPiede ? "" : `<div class="foot"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${opz.classe ?? ""}" style="${opz.stile ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}

const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35; }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto }
.corpo { height: 263mm; overflow: hidden; position: relative } .copertina .corpo { overflow: visible }
.testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: 0.3mm solid #ece7dc; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #8a8f95; letter-spacing: .3px }
.testa span b { color: ${ARANCIO_SCURO} }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: 0.3mm solid #e2ddd2; padding-top: 2.2mm; font-size: 7.2pt; color: #8a8f95; display: flex; justify-content: space-between; align-items: center }
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt }
h1 { font-size: calc(var(--k) * 28pt); line-height: 1.08; color: ${INCHIOSTRO}; letter-spacing: -.3px }
h2 { font-size: calc(var(--k) * 19pt); color: ${INCHIOSTRO}; letter-spacing: -.2px }
.occhiello { font-size: 8.5pt; letter-spacing: 2.2px; text-transform: uppercase; color: ${ARANCIO_SCURO}; font-weight: 700 }
p { font-size: calc(var(--k) * 10.4pt); line-height: 1.5 }
.dots { display: inline-flex; gap: 1.2mm; vertical-align: middle } .dots i { width: 2.8mm; height: 2.8mm; border-radius: 50%; display: inline-block }
.chip { display: inline-block; color: #fff; font-size: 7.8pt; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; padding: 1mm 2.6mm; border-radius: 4mm; vertical-align: middle }
/* serie: facciata immagine */
.hero { width: 100%; border-radius: 3mm; overflow: hidden; background-color: #eef0f2; background-position: center; background-repeat: no-repeat }
.hero.render { background-color: transparent; background-image: linear-gradient(160deg, #f7f4ee 0%, #e8edf2 100%) }
.hero .img { width: 100%; height: 100%; background-position: center; background-repeat: no-repeat }
.num { font-size: 40pt; font-weight: 800; line-height: 1; letter-spacing: -1px }
.titolo-serie { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 6mm; gap: 6mm }
.claim { font-size: calc(var(--k) * 14pt); font-weight: 600; margin-top: 2mm; line-height: 1.3 }
.punti { list-style: none; margin-top: 4mm; display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm 6mm }
.punti li { font-size: calc(var(--k) * 9.8pt); line-height: 1.4; padding-left: 7mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.2mm; width: 4.6mm; height: 4.6mm; border-radius: 50%; background: var(--acc) }
.punti li:after { content: ""; position: absolute; left: 1.55mm; top: .75mm; width: 1.2mm; height: 2.2mm; border: solid #fff; border-width: 0 .45mm .45mm 0; transform: rotate(45deg) }
/* serie: facciata dati */
.sez { font-size: calc(var(--k) * 10.5pt); font-weight: 700; color: var(--acc); text-transform: uppercase; letter-spacing: 1.2px; margin: 5mm 0 2mm; padding-left: 2.8mm; border-left: 1.1mm solid var(--acc) }
table { border-collapse: collapse; width: 100% }
table.dati th { width: 44%; text-align: left; font-weight: 600; color: #555b61; background: ${GRIGIO}; font-size: calc(var(--k) * 9.2pt); padding: calc(var(--k) * 1.9mm) 2.6mm; border-bottom: 0.3mm solid #fff; vertical-align: top }
table.dati td { font-size: calc(var(--k) * 9.4pt); padding: calc(var(--k) * 1.9mm) 2.6mm; border-bottom: 0.3mm solid #ebe7df; line-height: 1.35 }
.due { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm }
.box { background: ${CREMA}; border-radius: 2mm; padding: 3mm 3.6mm }
.box h4 { font-size: calc(var(--k) * 9.6pt); color: var(--acc); margin-bottom: 1.2mm }
.box p { font-size: calc(var(--k) * 9.1pt); line-height: 1.42 }
.aperture { display: grid; grid-template-columns: repeat(6, 1fr); gap: 2.2mm }
.ap { text-align: center; border: 0.3mm solid #ece7dc; border-radius: 1.6mm; padding: 1.4mm 0.8mm 1.2mm }
.ap .ic { height: calc(var(--k) * 15mm); background-position: center; background-size: contain; background-repeat: no-repeat }
.ap .ic.testo { display: flex; align-items: center; justify-content: center; font-size: 11pt; font-weight: 800; color: #b9b2a3 }
.ap b { display: block; font-size: calc(var(--k) * 7.4pt); color: ${INCHIOSTRO}; margin-top: .6mm } .ap span { display: block; font-size: calc(var(--k) * 6.3pt); color: #7b8086; line-height: 1.2 }
.versioni { display: grid; grid-template-columns: repeat(auto-fit, minmax(50mm, 1fr)); gap: 3mm }
.ver { border: 0.3mm solid var(--acc); border-radius: 2mm; padding: 2.6mm 3.2mm }
.ver b { display: block; font-size: calc(var(--k) * 9.6pt); color: ${INCHIOSTRO} } .ver span { font-size: calc(var(--k) * 8.8pt); color: #5c6166; line-height: 1.38 }
.ideale { position: absolute; left: 0; right: 0; bottom: 0; background: var(--acc); color: #fff; border-radius: 2.5mm; padding: 4mm 5mm; display: flex; gap: 4mm; align-items: center }
.ideale small { font-size: 7.8pt; letter-spacing: 1.8px; text-transform: uppercase; opacity: .85; white-space: nowrap; font-weight: 700 }
.ideale p { font-size: calc(var(--k) * 11pt); font-weight: 600; line-height: 1.35 }
.affianco { display: flex; gap: 5mm; align-items: flex-start } .affianco table { flex: 1 }
.dett { flex: none; width: 60mm; text-align: center }
.dett .img { height: calc(var(--k) * 46mm); border-radius: 2mm; background: #f5f6f7 center/contain no-repeat; border: 0.3mm solid #ece7dc }
.dett span { font-size: 7.2pt; color: #7b8086; display: block; margin-top: 1mm }
.nota { font-size: 7.4pt; color: #8a8f95; margin-top: 2.5mm; line-height: 1.35 }`;

// ---------- pagine ----------
async function copertina(): Promise<string> {
  const foto = await img("immagini/catalogo-serramenti/fidra-ambiente.jpg");
  const piccole = ["immagini/serramenti/f2a.webp", "immagini/serramenti/pf2a-soglia.webp", "immagini/catalogo-serramenti/k-finestra.jpg", "immagini/categorie/serramenti-infissi-in-acciaio-proart.webp", "immagini/categorie/serramenti-legno.webp"];
  const etich = ["PVC", "Portefinestre", "PVC-alluminio", "Acciaio", "Legno-alluminio"];
  const celle = (await Promise.all(piccole.map((p) => img(p, 600)))).map((u, i) =>
    `<div style="flex:1;text-align:center"><div style="height:30mm;background:url(${u}) center/contain no-repeat"></div><div style="font-size:7.6pt;color:#7b8086;margin-top:1.5mm;letter-spacing:.8px;text-transform:uppercase">${etich[i]}</div></div>`).join("");
  return pagina(`
<div style="position:absolute;left:-15mm;right:-15mm;top:-11mm;height:168mm;background:url(${foto}) center/cover no-repeat"></div>
<div style="position:absolute;left:-15mm;right:-15mm;top:-11mm;height:168mm;background:linear-gradient(180deg,rgba(255,255,255,.92) 0%,rgba(255,255,255,0) 26%)"></div>
<div style="position:absolute;left:0;top:2mm">${logo(24)}</div>
<div style="position:absolute;right:0;top:6mm;font-size:8.5pt;color:#5c6166;letter-spacing:1.5px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:${INCHIOSTRO}">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:0;right:22mm;top:128mm;background:${ARANCIO};color:#fff;padding:9mm 10mm 9mm 10mm;border-radius:0 3mm 3mm 0;margin-left:-15mm;padding-left:25mm;box-shadow:0 2mm 6mm rgba(0,0,0,.12)">
  <div style="font-size:9.5pt;letter-spacing:3px;text-transform:uppercase;font-weight:700;opacity:.92">Catalogo</div>
  <div style="font-size:36pt;font-weight:800;line-height:1.02;margin-top:2mm;letter-spacing:-.5px">${esc(C.copertina.titolo)}</div>
  <div style="font-size:12pt;margin-top:3mm;line-height:1.4;max-width:140mm">${esc(C.copertina.sottotitolo)}</div>
</div>
<div style="position:absolute;left:0;right:0;top:196mm;display:flex;gap:4mm">${celle}</div>
<div style="position:absolute;left:0;right:0;top:238mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:9pt;line-height:1.6;color:#4a4f55">
  <div><b style="color:${INCHIOSTRO}">P&amp;C Gruppo</b><br>Corso Moncenisio, 28 - Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com</div>
  <div style="text-align:right;font-size:13pt;font-weight:700;color:${ARANCIO_SCURO}">www.gruppopec.com</div>
</div>`, { senzaPiede: true, classe: "copertina" });
}

function indice(pag: Record<string, number>, altre: { scegliere: number; confronto: number; alzanti: number; glossario: number }): string {
  const riga = (n: string, nome: string, mat: string, p: number, fascia: number | null) =>
    `<div class="ir"><span class="n">${n}</span><span class="t"><b>${esc(nome)}</b><small>${esc(mat)}</small></span>${fascia ? pallini(fascia) : ""}<span class="p">${p}</span></div>`;
  const fin = FINESTRE.map((s, i) => riga(String(i + 1).padStart(2, "0"), s.nome, s.materiale, pag[s.chiave], s.fascia)).join("");
  const alz = ALZANTI.map((s, i) => riga(String(FINESTRE.length + i + 1).padStart(2, "0"), s.nome, s.materiale, pag[s.chiave], null)).join("");
  const guida = [["Come scegliere", altre.scegliere], ["Le serie a confronto e le aperture", altre.confronto], ["Alzanti scorrevoli", altre.alzanti], ["Glossario", altre.glossario]]
    .map(([t, p]) => `<div class="ir g"><span class="t"><b>${t}</b></span><span class="p">${p}</span></div>`).join("");
  const css = `<style>.ir { display: flex; align-items: center; gap: 3mm; padding: 1.25mm 0; border-bottom: .3mm solid #efeae0 } .ir .n { font-size: 11pt; font-weight: 800; color: ${ARANCIO}; width: 8mm }
.ir .t { flex: 1 } .ir .t b { font-size: 10pt; color: ${INCHIOSTRO}; display: block } .ir .t small { font-size: 7pt; color: #8a8f95; letter-spacing: .5px; text-transform: uppercase }
.ir .p { width: 9mm; text-align: right; font-weight: 700; color: ${ARANCIO_SCURO}; font-size: 10.5pt } .ir.g { padding: 1.5mm 0 } .ir.g .t b { font-size: 9.8pt; font-weight: 600 }
.gr { font-size: 7.6pt; letter-spacing: 1.6px; text-transform: uppercase; color: #8a8f95; font-weight: 700; margin: 3mm 0 .6mm }</style>`;
  return pagina(`${css}
<div class="occhiello">Benvenuto</div><h1 style="margin-top:2mm">${esc(C.introduzione.titolo)}</h1>
<p style="margin-top:3mm;font-size:10.6pt;line-height:1.5;color:#3d4248">${esc(C.introduzione.testo)}</p>
<div style="display:grid;grid-template-columns:1.35fr 1fr;gap:9mm;margin-top:3mm">
<div><div class="gr">Finestre e portefinestre · dalla più accessibile alla più prestigiosa</div>${fin}<div class="gr">Alzanti scorrevoli</div>${alz}</div>
<div><div class="gr">Per orientarsi</div>${guida}
<div style="margin-top:6mm;border-radius:2.5mm;background:${CREMA};padding:4mm 4.5mm"><div class="occhiello" style="font-size:7.6pt">Come leggere i pallini</div>
<p style="font-size:8.8pt;margin-top:1.5mm;line-height:1.45">Accanto a ogni serie trovi da 1 a 5 pallini: indicano la fascia, dalla soluzione più accessibile ${pallini(1)} a quella più prestigiosa ${pallini(5)}. Il prezzo vero dipende da misure, aperture e finiture: lo prepara il tuo consulente P&amp;C.</p></div>
<div style="margin-top:5mm;height:52mm;border-radius:2.5mm;background:url(${cache.get("immagini/catalogo-serramenti/zenith-ambiente.jpg@900")}) center/cover no-repeat"></div>
</div></div>`, { testa: "Catalogo serramenti P&amp;C · <b>Indice</b>" });
}

function scegliere(pag: Record<string, number>): string {
  const qa = C.comeScegliere.map((q, i) => `<div class="qa"><span>${i + 1}</span><div><b>${esc(q.domanda)}</b><p>${esc(q.risposta)}</p></div></div>`).join("");
  const scala = FINESTRE.map((s, i) => {
    const acc = accento(s.materiale);
    return `<div class="sc"><span class="n" style="color:${acc}">${String(i + 1).padStart(2, "0")}</span><span class="nm"><b>${esc(s.nome)}</b>${chip(s.materiale, acc)}</span><span class="cl">${esc(s.claim)}</span>${pallini(s.fascia)}<span class="p">pag. ${pag[s.chiave]}</span></div>`;
  }).join("");
  const css = `<style>.qa { display: flex; gap: 3mm; background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.8mm) 3.4mm; break-inside: avoid } .qa > span { flex: none; width: 6.5mm; height: 6.5mm; border-radius: 50%; background: ${ARANCIO}; color: #fff; font-weight: 800; font-size: 9pt; text-align: center; line-height: 6.5mm }
.qa b { font-size: calc(var(--k)*10pt); color: ${INCHIOSTRO}; display: block; margin-bottom: .8mm } .qa p { font-size: calc(var(--k)*8.9pt); line-height: 1.42; color: #4a4f55 }
.qas { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm } .qas .qa:last-child:nth-child(odd) { grid-column: span 2 }
.sc { display: flex; align-items: center; gap: 3mm; padding: calc(var(--k)*1.8mm) 0; border-bottom: .3mm solid #efeae0 } .sc .n { font-weight: 800; font-size: 11pt; width: 7mm }
.sc .nm { width: 66mm; display: flex; align-items: center; gap: 2mm; flex-wrap: wrap } .sc .nm b { font-size: 10.4pt; color: ${INCHIOSTRO} } .sc .chip { font-size: 6.4pt; padding: .7mm 2mm }
.sc .cl { flex: 1; font-size: 8.6pt; color: #5c6166; line-height: 1.3 } .sc .p { width: 13mm; text-align: right; font-size: 8pt; color: #8a8f95 }
.freccia { display: flex; justify-content: space-between; font-size: 7.6pt; letter-spacing: 1.5px; text-transform: uppercase; color: #8a8f95; font-weight: 700; margin-top: 2mm; padding: 1.5mm 0; border-top: .6mm solid; border-image: linear-gradient(90deg, #f8dca5, ${ARANCIO_SCURO}) 1 }</style>`;
  return pagina(`${css}<div class="occhiello">Come scegliere</div><h1 style="margin-top:2mm">Cinque domande per trovare la tua finestra</h1>
<div class="qas" style="margin-top:5mm">${qa}</div>
<div class="occhiello" style="margin-top:7mm">La scala delle serie</div><h2 style="margin-top:1.5mm">Dalla più accessibile alla più prestigiosa</h2>
<div style="margin-top:3mm">${scala}</div>
<div class="freccia"><span>più accessibile</span><span>più prestigiosa</span></div>`, { testa: "Catalogo serramenti P&amp;C · <b>Come scegliere</b>" });
}

async function confronto(): Promise<string> {
  const righe = (lista: Serie[], conFascia: boolean) => lista.map((s) => {
    const c = s.confronto;
    return `<tr><td><b>${esc(s.nome)}</b></td><td><span class="mat" style="background:${accento(s.materiale)}"></span>${esc(s.materiale)}</td><td>${esc(c.profondita)}</td><td>${esc(c.camere)}</td><td>${esc(c.uf)}</td><td>${esc(c.vetro)}</td><td>${esc(c.garanzia)}</td><td>${conFascia ? pallini(s.fascia) : ""}</td></tr>`;
  }).join("");
  const usate = [...new Set(FINESTRE.flatMap((s) => s.aperture))].filter((a) => APERTURE[a]);
  const ordine = Object.keys(APERTURE);
  usate.sort((a, b) => ordine.indexOf(a) - ordine.indexOf(b));
  const icone = (await Promise.all(usate.map(async (a) => {
    const d = APERTURE[a];
    const ic = d.file ? `<div class="ic" style="background-image:url(${await img(`immagini/serramenti/${d.file}.webp`, 360, true)})"></div>` : `<div class="ic testo">${esc(a)}</div>`;
    return `<div class="ap">${ic}<b>${esc(a.replace(/_/g, " "))}</b><span>${esc(d.nome)}</span></div>`;
  }))).join("");
  const css = `<style>table.conf th { background: ${INCHIOSTRO}; color: #fff; font-size: 7.8pt; text-align: left; padding: 2.2mm 2mm; font-weight: 600; letter-spacing: .3px }
table.conf td { font-size: 8.1pt; padding: 1.45mm 2mm; border-bottom: .3mm solid #ebe7df; vertical-align: middle; line-height: 1.3 } table.conf tr:nth-child(even) td { background: #fcfbf8 }
table.conf td b { color: ${INCHIOSTRO} } .mat { display: inline-block; width: 2.4mm; height: 2.4mm; border-radius: 50%; margin-right: 1.4mm; vertical-align: middle }
table.conf .sezr td { background: ${CREMA} !important; font-size: 7.6pt; letter-spacing: 1.6px; text-transform: uppercase; color: ${ARANCIO_SCURO}; font-weight: 700; padding: 1.6mm 2mm }
table.conf .dots i { width: 2.2mm; height: 2.2mm } table.conf .dots { gap: .8mm } .aperture { grid-template-columns: repeat(7, 1fr) } .aperture .ap .ic { height: 11mm }</style>`;
  return pagina(`${css}<div class="occhiello">A confronto</div><h1 style="margin-top:2mm">Le serie una accanto all'altra</h1>
<table class="conf" style="margin-top:4mm"><tr><th>Serie</th><th>Materiale</th><th>Profondità</th><th>Camere</th><th>Uf (W/m²K)</th><th>Vetro</th><th>Garanzia</th><th>Fascia</th></tr>
<tr class="sezr"><td colspan="8">Finestre e portefinestre</td></tr>${righe(FINESTRE, true)}<tr class="sezr"><td colspan="8">Alzanti scorrevoli</td></tr>${righe(ALZANTI, false)}</table>
<p class="nota">«—» = dato non indicato per quella serie. Uf è la trasmittanza del solo telaio: più è bassa, più il serramento isola (vedi il glossario). I valori di ogni serie sono nelle sue pagine.</p>
<div class="occhiello" style="margin-top:4mm">Le aperture</div><h2 style="margin-top:1.5mm">Le sigle che trovi nelle schede</h2>
<div class="aperture" style="margin-top:3mm">${icone}</div>`, { testa: "Catalogo serramenti P&amp;C · <b>A confronto</b>", stile: "--acc:" + ARANCIO_SCURO });
}

async function facciataImmagine(s: Serie, n: number): Promise<string> {
  const acc = accento(s.materiale);
  const h = HERO[s.chiave] ?? { src: "immagini/serramenti/f2a.webp" };
  const u = await img(h.src, h.copri ? 1400 : 1100);
  const hero = h.copri
    ? `<div class="hero" style="height:130mm;background-image:url(${u});background-size:cover"></div>`
    : `<div class="hero render" style="height:130mm"><div class="img" style="background-image:url(${u});background-size:auto 86%"></div></div>`;
  return pagina(`${hero}
<div class="titolo-serie"><div><div style="display:flex;gap:2.5mm;align-items:center">${chip(s.materiale, acc)}${pallini(s.fascia)}</div><h1 style="margin-top:3mm">${esc(s.nome)}</h1></div><div class="num" style="color:${acc}22;-webkit-text-stroke:.3mm ${acc}">${String(n).padStart(2, "0")}</div></div>
<div class="claim" style="color:${acc}">${esc(s.claim)}</div>
<p style="margin-top:3mm;font-size:calc(var(--k)*11pt);color:#3d4248">${esc(s.intro)}</p>
<ul class="punti">${s.punti.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`, { testa: `Catalogo serramenti P&amp;C · <b>${esc(s.nome)}</b>`, stile: `--acc:${acc}` });
}

async function aperture(s: Serie, alzante: boolean): Promise<string> {
  const mat = MAT_ALZANTE[s.chiave] ?? "pvc";
  return (await Promise.all(s.aperture.map(async (a) => {
    let file: string | null = null, nome = a;
    if (alzante && APERTURE_ALZANTI[a]) { file = svgAlzante(mat, APERTURE_ALZANTI[a].file); nome = APERTURE_ALZANTI[a].nome; }
    else if (APERTURE[a]) { file = APERTURE[a].file ? `immagini/serramenti/${APERTURE[a].file}.webp` : null; nome = APERTURE[a].nome; }
    const ic = file ? `<div class="ic" style="background-image:url(${await img(file, 360, !file.endsWith(".svg"))})"></div>` : `<div class="ic testo">${esc(a.replace(/-/g, " "))}</div>`;
    return `<div class="ap">${ic}<b style="white-space:nowrap;letter-spacing:-.2px">${esc(a.replace(/_/g, " ").replace(/-/g, "\u2011"))}</b><span>${esc(nome)}</span></div>`;
  }))).join("");
}

async function facciataDati(s: Serie): Promise<string> {
  const acc = accento(s.materiale);
  const d = DETTAGLIO[s.chiave];
  const dett = d ? `<div class="dett"><div class="img" style="background-image:url(${await img(d.src, 800)})"></div>${d.didascalia ? `<span>${esc(d.didascalia)}</span>` : ""}</div>` : "";
  const versioni = s.versioni?.length ? `<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${esc(v.nome)}</b><span>${esc(v.nota)}</span></div>`).join("")}</div>` : "";
  return pagina(`<div class="sez" style="margin-top:0">Dati tecnici</div>
<div class="affianco"><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>${dett}</div>
<div class="due" style="margin-top:4.5mm"><div class="box"><h4>Vetro di serie</h4><p>${esc(s.vetroDiSerie)}</p></div><div class="box"><h4>Colori e finiture</h4><p>${esc(s.colori)}</p></div></div>
<div class="sez">Aperture disponibili</div><div class="aperture">${await aperture(s, false)}</div>
${versioni}
<p class="nota">Valori di prestazione del sistema di profili. Misure, prestazioni e dati della fornitura sono quelli della conferma d'ordine.</p>
<div class="ideale"><small>Ideale per</small><p>${esc(s.idealePer)}</p></div>`, { testa: `Catalogo serramenti P&amp;C · <b>${esc(s.nome)}</b> · dati tecnici`, stile: `--acc:${acc};--k:1.2` });
}

async function separatoreAlzanti(): Promise<string> {
  const ill = await img(`immagini/alzanti/${HERO_ALZANTE["alzante-pvcalu"]}.svg`, 1200);
  const t = C.alzanti?.testo ?? (C.comeScegliere.find((q) => /alzante/i.test(q.risposta))?.risposta ?? "");
  const mini = (await Promise.all(ALZANTI.map(async (s) => `<div style="flex:1;background:rgba(255,255,255,.16);border-radius:2.5mm;padding:3mm;text-align:center">
<div style="height:22mm;background:#fff url(${await img(`immagini/alzanti/${HERO_ALZANTE[s.chiave]}.svg`, 600)}) center/contain no-repeat;border-radius:1.5mm"></div>
<div style="font-size:9pt;font-weight:700;margin-top:2mm">${esc(s.materiale)}</div></div>`))).join("");
  return pagina(`<div style="position:relative;color:#fff;padding-top:8mm">${logo(18).replace("<img", '<img style="background:#fff;padding:2mm;border-radius:2mm"')}
<div style="font-size:10pt;letter-spacing:3px;text-transform:uppercase;font-weight:700;margin-top:18mm;opacity:.9">Ultima sezione · per le grandi aperture</div>
<div style="font-size:40pt;font-weight:800;line-height:1.02;margin-top:2mm;letter-spacing:-.6px">${esc(C.alzanti?.titolo ?? "Alzanti scorrevoli")}</div>
<p style="font-size:12.5pt;line-height:1.5;margin-top:5mm;max-width:150mm">${esc(t)}</p>
<div style="margin-top:8mm;height:74mm;background:#fff url(${ill}) center/contain no-repeat;border-radius:3mm;box-shadow:0 3mm 8mm rgba(0,0,0,.15)"></div>
<div style="display:flex;gap:4mm;margin-top:7mm">${mini}</div></div>`, { senzaPiede: true, stile: `background:linear-gradient(150deg, ${ARANCIO} 0%, #e08a0b 100%)` });
}

async function paginaAlzante(s: Serie): Promise<string> {
  const acc = accento(s.materiale);
  const u = await img(`immagini/alzanti/${HERO_ALZANTE[s.chiave]}.svg`, 900);
  const versioni = s.versioni?.length ? `<div class="sez">Versioni</div><div class="versioni">${s.versioni.map((v) => `<div class="ver"><b>${esc(v.nome)}</b><span>${esc(v.nota)}</span></div>`).join("")}</div>` : "";
  return pagina(`<div style="display:grid;grid-template-columns:78mm 1fr;gap:6mm;align-items:start">
<div class="hero render" style="height:58mm"><div class="img" style="background-image:url(${u});background-size:contain;margin:0"></div></div>
<div>${chip(s.materiale, acc)}<h2 style="margin-top:2.5mm;font-size:calc(var(--k)*20pt);line-height:1.1">${esc(s.nome)}</h2><div class="claim" style="color:${acc};font-size:calc(var(--k)*12pt)">${esc(s.claim)}</div>
<p style="margin-top:2mm;font-size:calc(var(--k)*9.6pt);color:#3d4248">${esc(s.intro)}</p></div></div>
<ul class="punti" style="margin-top:4mm">${s.punti.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
<div class="sez">Dati tecnici</div><table class="dati">${s.dati.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>
<div class="due" style="margin-top:4mm"><div class="box"><h4>Vetro di serie</h4><p>${esc(s.vetroDiSerie)}</p></div><div class="box"><h4>Colori e finiture</h4><p>${esc(s.colori)}</p></div></div>
<div class="sez">Configurazioni</div><div class="aperture" style="grid-template-columns:repeat(7,1fr)">${await aperture(s, true)}</div>
${versioni}
<div class="ideale"><small>Ideale per</small><p>${esc(s.idealePer)}</p></div>`, { testa: `Catalogo serramenti P&amp;C · Alzanti scorrevoli · <b>${esc(s.nome)}</b>`, stile: `--acc:${acc};--k:1.15` });
}

function glossario(): string {
  const voci = C.glossario.map((g) => `<div class="gl"><b>${esc(g.termine)}</b><p>${esc(g.spiegazione)}</p></div>`).join("");
  const css = `<style>.gls { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm 7mm; margin-top: 6mm } .gl { border-top: .8mm solid ${ARANCIO}; padding-top: 2.5mm } .gl b { font-size: calc(var(--k)*11pt); color: ${INCHIOSTRO} } .gl p { font-size: calc(var(--k)*9.6pt); margin-top: 1.2mm; color: #4a4f55 }</style>`;
  return pagina(`${css}<div class="occhiello">Glossario</div><h1 style="margin-top:2mm">Le parole delle finestre, in parole semplici</h1><div class="gls">${voci}</div>
<div style="margin-top:9mm;background:${CREMA};border-radius:2.5mm;padding:5mm 6mm"><div class="occhiello">Il servizio P&amp;C</div>
<p style="margin-top:2mm">Rilievo delle misure, scelta di aperture, vetri e colori, fornitura e posa in opera: ti segue un solo referente, dall'inizio alla fine. Le immagini e i colori stampati sono indicativi: il campionario e la conferma d'ordine fanno fede.</p></div>`,
  { testa: "Catalogo serramenti P&amp;C · <b>Glossario</b>" });
}

function retro(): string {
  return pagina(`<div style="position:relative;color:#fff;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">
<div style="background:#fff;border-radius:3mm;padding:6mm 9mm">${logo(34)}</div>
<div style="font-size:21pt;font-weight:800;margin-top:12mm;letter-spacing:-.2px">Vieni a trovarci in showroom</div>
<p style="font-size:11.5pt;margin-top:4mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com</p>
<div style="margin-top:7mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:8pt;margin-top:24mm;opacity:.6;max-width:150mm">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo serramenti, edizione dicembre 2026. Dati e immagini indicativi; fanno fede la conferma d'ordine e il campionario.</p></div>`, { senzaPiede: true, stile: `background:${INCHIOSTRO}` });
}

// ---------- assemblaggio ----------
async function main() {
  // numerazione: 1 copertina, 2 indice, 3 come scegliere, 4 confronto, poi due facciate per serie, separatore, alzanti, glossario, retro
  const pag: Record<string, number> = {};
  let p = 5;
  for (const s of FINESTRE) { pag[s.chiave] = p; p += 2; }
  const pAlzanti = p++;
  for (const s of ALZANTI) pag[s.chiave] = p++;
  const pGlossario = p;

  await img("immagini/catalogo-serramenti/zenith-ambiente.jpg", 900);
  const html: string[] = [];
  html.push(await copertina());
  html.push(indice(pag, { scegliere: 3, confronto: 4, alzanti: pAlzanti, glossario: pGlossario }));
  html.push(scegliere(pag));
  html.push(await confronto());
  for (const [i, s] of FINESTRE.entries()) { html.push(await facciataImmagine(s, i + 1)); html.push(await facciataDati(s)); }
  html.push(await separatoreAlzanti());
  for (const s of ALZANTI) html.push(await paginaAlzante(s));
  html.push(glossario());
  html.push(retro());
  if (numero !== pGlossario + 1) throw new Error(`numerazione: ${numero} pagine, attese ${pGlossario + 1}`);

  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo serramenti P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  // adatta i testi lunghi: rimpicciolisce il carattere della pagina (fino all'80%) finché il contenuto non sta nel suo riquadro
  // (passato come testo: tsx aggiungerebbe funzioni d'aiuto che nel browser non esistono)
  const ritocchi: string[] = await page.evaluate(`(() => {
    const note = [];
    document.querySelectorAll(".pag").forEach((pg, i) => {
      const corpo = pg.querySelector(".corpo");
      const ideale = corpo.querySelector(".ideale");
      const troppo = () => {
        if (corpo.scrollHeight > corpo.clientHeight + 1) return true;
        if (!ideale) return false;
        const fine = ideale.getBoundingClientRect().top - 2;
        return [...corpo.children].some((c) => c !== ideale && c.tagName !== "STYLE" && c.getBoundingClientRect().bottom > fine);
      };
      const k0 = parseFloat(pg.style.getPropertyValue("--k")) || 1;
      let k = k0;
      while (troppo() && k > 0.8) { k = Math.round((k - 0.03) * 100) / 100; pg.style.setProperty("--k", String(k)); }
      if (k < k0) note.push("pagina " + (i + 1) + ": testo da " + Math.round(k0 * 100) + "% a " + Math.round(k * 100) + "%" + (troppo() ? " (ANCORA TROPPO LUNGO)" : ""));
    });
    return note;
  })()`);
  ritocchi.forEach((r) => console.log(r));
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(cartella, { recursive: true });
  const file = path.join(radice, "public", FILE_CATALOGO_SERRAMENTI);
  await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();

  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-r", "80", file, path.join(cartella, "pagine", "p")]);
  for (const f of readdirSync(path.join(cartella, "pagine"))) { const m = /^p-0*(\d+)\.jpg$/.exec(f); if (m) renameSync(path.join(cartella, "pagine", f), path.join(cartella, "pagine", `p-${m[1]}.jpg`)); }
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", "-singlefile", file, path.join(cartella, "copertina")]);
  console.log("pagine:", numero, "| PDF:", (statSync(file).size / 1024 / 1024).toFixed(2), "MB");
}
main();
