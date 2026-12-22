// Genera il «Catalogo persiane P&C» unico (Ugo 22/12/2026: persiane in alluminio dal sito del fornitore, mai nominato): Persiana 50, Persiana 45, Nuova Genova, Diana, Crono.
// Niente prezzi. Uso: npx tsx scripts/listini/genera_catalogo_persiane.ts. Foto e sezioni in public/immagini/catalogo-persiane/; esce in public/cataloghi/catalogo-persiane/.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-persiane";
const FILE = `/cataloghi/${SLUG}/Catalogo-persiane-PC.pdf`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const C: any = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-persiane-testi.json", "utf8"));
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INK = "#1f2a33", CREMA = "#faf6ee", ACC = "#3f5a4a";
const D = "immagini/catalogo-persiane";
const T = (t?: string) => esc(t ?? "");
const n2 = (i: number) => String(i).padStart(2, "0");

const cache = new Map<string, string>();
async function img(nome: string, lato = 1400): Promise<string> {
  const k = `${nome}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", D, nome)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" })
    .jpeg({ quality: 72, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string; piedeChiaro?: boolean } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo persiane P&amp;C · <b>${o.testa}</b></span></div>` : "";
  const piede = o.senzaPiede ? "" : `<div class="foot${o.piedeChiaro ? " chiaro" : ""}"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${o.classe ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto } .pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative } .testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #ece7dc; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #8a8f95 } .testa span b { color: ${ARANCIO_SCURO} }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #e2ddd2; padding-top: 2.2mm; font-size: 7.2pt; color: #8a8f95; display: flex; justify-content: space-between; z-index: 5 }
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt } .foot.chiaro { color: rgba(255,255,255,.78); border-top-color: rgba(255,255,255,.3) } .foot.chiaro b { color: #fff }
.serif { font-family: "Crimson Text", Georgia, serif }
h1 { font-size: calc(var(--k) * 25pt); line-height: 1.08; color: ${INK}; letter-spacing: -.3px } h2 { font-size: calc(var(--k) * 16pt); color: ${INK} }
.occhiello { font-size: 8.5pt; letter-spacing: 2.4px; text-transform: uppercase; color: ${ARANCIO_SCURO}; font-weight: 700 }
p { font-size: calc(var(--k) * 10pt); line-height: 1.5 } .foto { position: absolute; left: 0; right: 0; top: 0; background-size: cover; background-repeat: no-repeat } .velo { position: absolute; left: 0; right: 0 }
.sez { font-size: calc(var(--k) * 9pt); font-weight: 700; color: ${ACC}; text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*3.6mm) 0 2mm; padding-left: 2.6mm; border-left: 1.1mm solid ${ARANCIO} }
.punti { list-style: none; display: grid; gap: calc(var(--k)*1.7mm) } .punti li { font-size: calc(var(--k) * 9.4pt); line-height: 1.35; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: ${ACC} }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CREMA}; border-radius: 2mm; padding: calc(var(--k)*2.6mm) 3.6mm } .box b { display: block; font-size: calc(var(--k)*9.6pt); color: ${INK}; margin-bottom: .6mm } .box span { font-size: calc(var(--k)*8.6pt); line-height: 1.4; color: #4a4f55; display: block }
.nota { font-size: 8pt; color: #5f646a; margin-top: 3mm; line-height: 1.35 }
.gr { display: grid; gap: 3.2mm } .gr .c .im { border-radius: 1.8mm; background: #f1efea center/cover no-repeat } .gr .c b { display: block; font-size: calc(var(--k)*9.4pt); color: ${INK}; margin-top: 1.3mm } .gr .c span { font-size: calc(var(--k)*8pt); color: #5c6166; line-height: 1.3; display: block; margin-top: .4mm }
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #ece7dc } .dt td:first-child { color: #6a7076; width: 52% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*9pt); padding: calc(var(--k)*2.1mm) 2.4mm; border-bottom: .3mm solid #ece7dc } .tb tr:nth-child(even) td { background: ${CREMA} } .tb td:first-child { font-weight: 600; color: ${INK} }`;
const cella = async (f: string, h: number, pos = "center", contain = false) =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(f, 700)});background-position:${pos};${contain ? "background-size:contain;background-color:#ececec" : ""}"></div>`;



const foto = async (f: string, h: number, pos = "center", w = "100%") =>
  `<div style="width:${w};height:${h}mm;border-radius:2.2mm;background:url(${await img(f, 1100)}) ${pos}/cover"></div>`;

async function copertina() {
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("genova.jpg", 2000)});background-position:center"></div>
<div class="velo" style="top:0;height:70mm;background:linear-gradient(180deg,rgba(14,20,28,.6),rgba(14,20,28,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.93),rgba(12,18,24,.55) 55%,rgba(12,18,24,0))"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.9);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Facciate · Catalogo</div>
<div style="font-size:46pt;font-weight:800;line-height:1;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">${T(C.copertina.sottotitolo)}</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}
async function manifesto() {
  const voci = C.indice.map(([n, p]: [string, number]) => `<div class="iv"><b>${T(n)}</b><span>${p}</span></div>`).join("");
  return pagina(`<style>.ivs{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;margin-top:2mm}.iv{display:flex;justify-content:space-between;padding:1.3mm 0;border-bottom:.3mm solid #efeae0}.iv b{font-size:9.6pt;color:${INK};font-weight:600}.iv span{font-weight:700;color:${ARANCIO_SCURO};font-size:9.6pt}</style>
<div class="foto" style="height:105mm;background-image:url(${await img("p50-telaio.jpg", 1600)});background-position:center 40%"></div>
<div class="velo" style="top:64mm;height:42mm;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div style="position:absolute;left:15mm;right:15mm;top:90mm"><div class="occhiello">Il nostro manifesto</div>
<div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INK};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
<div class="serif" style="font-size:12.2pt;line-height:1.48;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:4mm">${T(C.manifesto.testo)}</div>
<div class="occhiello" style="margin-top:6mm">In questo catalogo</div><div class="ivs">${voci}</div></div>`, { classe: "vivo" });
}
function scegliere() {
  const qa = C.comeScegliere.map((q: { titolo: string; testo: string }, i: number) =>
    `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:7mm;height:7mm;border-radius:50%;background:${ARANCIO};color:#fff;font-weight:800;text-align:center;line-height:7mm;font-size:10pt">${i + 1}</span><div><b>${T(q.titolo)}</b><span>${T(q.testo)}</span></div></div>`).join("");
  return pagina(`<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per scegliere la tua persiana</h1><div style="display:grid;gap:3.4mm;margin-top:6mm">${qa}</div>
<p class="nota">Il prezzo dipende da modello, misure, lamella, colore e installazione: lo prepara il tuo consulente P&amp;C dopo il sopralluogo.</p>`, { testa: "Come scegliere" });
}
async function gamma() {
  const g = C.gamma;
  const c = await Promise.all(g.voci.map(async (x: { nome: string; testo: string; foto: string; pagina: number }) =>
    `<div style="display:flex;gap:5mm;margin-top:3.2mm"><div style="width:52mm;height:36mm;flex:none;border-radius:2.2mm;background:url(${await img(x.foto, 700)}) center/cover"></div>
<div><div class="occhiello">pag. ${x.pagina}</div><h2 style="margin-top:1mm">${T(x.nome)}</h2><p style="margin-top:1.5mm">${T(x.testo)}</p></div></div>`));
  return pagina(`<div class="occhiello">La gamma</div><h1 style="margin-top:1.5mm">${T(g.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(g.intro)}</p>${c.join("")}`, { testa: "La gamma" });
}
async function serie(d: { titolo: string; claim: string; testo: string; versioni: { nome: string; testo: string; foto: string }[]; foto: string[] }, testa: string) {
  const v = await Promise.all(d.versioni.map(async (x) => `<div class="c"><div class="im" style="height:46mm;background:#f4f1ea url(${await img(x.foto, 700)}) center 25%/cover"></div><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div>`));
  const f = await Promise.all(d.foto.map((x) => foto(x, 62, "center", `${100 / d.foto.length - 1}%`)));
  return pagina(`<div class="occhiello">Persiane</div><h1 style="margin-top:1.5mm">${T(d.titolo)}</h1><div class="serif" style="font-size:13pt;font-style:italic;color:#4a4f55;margin-top:1.5mm">${T(d.claim)}</div>
<p style="margin-top:3mm">${T(d.testo)}</p>
<div class="sez">Le tre installazioni</div><div class="gr" style="grid-template-columns:repeat(3,1fr)">${v.join("")}</div>
<div style="display:flex;gap:3mm;margin-top:6mm">${f.join("")}</div>`, { testa });
}
async function modello(d: { titolo: string; claim: string; testo: string; punti: string[]; foto: string[] }, testa: string) {
  const g = await foto(d.foto[0], 98);
  const piccole = await Promise.all(d.foto.slice(1).map((x) => foto(x, 58, "center", `${100 / (d.foto.length - 1) - 1}%`)));
  return pagina(`<div class="occhiello">Persiane</div><h1 style="margin-top:1.5mm">${T(d.titolo)}</h1><div class="serif" style="font-size:13pt;font-style:italic;color:#4a4f55;margin-top:1.5mm">${T(d.claim)}</div>
<div style="margin-top:4mm">${g}</div><div style="display:flex;gap:3mm;margin-top:3mm">${piccole.join("")}</div>
<p style="margin-top:4mm">${T(d.testo)}</p><div class="sez">In breve</div><ul class="punti" style="grid-template-columns:1fr 1fr;column-gap:6mm">${d.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul>`, { testa });
}
async function lamelle() {
  const l = C.lamelle;
  const v = l.voci.map((x: { nome: string; testo: string }, i: number) => `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:8mm;font-size:17pt;font-weight:800;color:${ARANCIO}">${String(i + 1).padStart(2, "0")}</span><div><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div></div>`).join("");
  const f = [await foto("mood-dione.jpg", 52, "center", "32%"), await foto("mood-doride.jpg", 52, "center", "32%"), await foto("mood-dafne.jpg", 52, "center 30%", "32%")];
  return pagina(`<div class="occhiello">Lamelle</div><h1 style="margin-top:1.5mm">${T(l.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(l.intro)}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${v}</div><div style="display:flex;gap:3mm;margin-top:6mm">${f.join("")}</div>`, { testa: "Le lamelle" });
}
async function applicazioni() {
  const a = C.applicazioni;
  const c = await Promise.all(a.voci.map(async ([n, f]: string[]) => `<div class="c"><div class="im" style="height:50mm;border:.3mm solid #ece7dc;background:#fff url(${await img(f, 700)}) center/contain no-repeat"></div><b>${T(n)}</b></div>`));
  const m = await Promise.all([["t-diana.jpg", "Diana scorrevole"], ["t-genova.jpg", "Nuova Genova"], ["t-crono.jpg", "Crono"]].map(async ([f, n]) => `<div class="c"><div class="im" style="height:34mm;border:.3mm solid #ece7dc;background:#fff url(${await img(f, 700)}) center/contain no-repeat"></div><b>${T(n)}</b></div>`));
  return pagina(`<div class="occhiello">Installazione</div><h1 style="margin-top:1.5mm">${T(a.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(a.intro)}</p>
<div class="gr" style="grid-template-columns:repeat(4,1fr);margin-top:4mm;row-gap:4mm">${c.join("")}</div>
<div class="sez">Altri modelli</div><div class="gr" style="grid-template-columns:repeat(3,1fr)">${m.join("")}</div><p class="nota">${T(a.nota)}</p>`, { testa: "Come si montano" });
}
function svgAnte(n: number, fasce = 1, speciale = "") {
  const W = 120, H = 150; const col = "#3f5a4a";
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%"><rect x="6" y="${speciale === "arco" ? 28 : 6}" width="${W - 12}" height="${H - (speciale === "arco" ? 34 : 12)}" fill="#fff" stroke="#c9c2b3" stroke-width="2"/>`;
  const aw = (W - 20) / n;
  for (let i = 0; i < n; i++) {
    const x = 10 + i * aw; const y0 = speciale === "arco" ? 32 : 10; const h = H - 20 - (speciale === "arco" ? 22 : 0);
    const fh = h / fasce;
    for (let f = 0; f < fasce; f++) {
      s += `<rect x="${x + 1}" y="${y0 + f * fh + 1}" width="${aw - 2}" height="${fh - 2}" fill="${col}" fill-opacity=".1" stroke="${col}" stroke-width="2.2"/>`;
      for (let k = 1; k < 7; k++) s += `<line x1="${x + 4}" x2="${x + aw - 4}" y1="${y0 + f * fh + (fh / 7) * k}" y2="${y0 + f * fh + (fh / 7) * k}" stroke="${col}" stroke-width="1.2" opacity=".6"/>`;
    }
  }
  if (speciale === "arco") s += `<path d="M6 34 Q60 -8 114 34" fill="none" stroke="${col}" stroke-width="2.2"/>`;
  return s + "</svg>";
}
function misure() {
  const m = C.misure;
  const ante = m.ante.map((x: string, i: number) => `<div class="c"><div class="im" style="height:34mm;border:.3mm solid #ece7dc;padding:1mm;background:#fff">${svgAnte(i + 1)}</div><b>${T(x)}</b></div>`).join("");
  const fasce = m.fasce.map((x: string, i: number) => `<div class="c"><div class="im" style="height:34mm;border:.3mm solid #ece7dc;padding:1mm;background:#fff">${svgAnte(2, i + 1)}</div><b>${T(x)}</b></div>`).join("");
  const sp = m.speciali.map(([a, b]: string[]) => `<div class="box"><b>${T(a)}</b><span>${T(b)}</span></div>`).join("");
  return pagina(`<div class="occhiello">Su misura</div><h1 style="margin-top:1.5mm">${T(m.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(m.intro)}</p>
<div class="sez">Numero di ante</div><div class="gr" style="grid-template-columns:repeat(4,1fr)">${ante}</div>
<div class="sez">Fasce in altezza</div><div class="gr" style="grid-template-columns:repeat(3,1fr)">${fasce}</div>
<div class="sez">Varianti speciali</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm">${sp}</div>`, { testa: "Ante, misure e forme" });
}
async function colori() {
  const c = C.colori;
  const gr = await Promise.all(c.gruppi.map(async (g: { nome: string; voci: string[] }) => {
    const sw = await Promise.all(g.voci.map(async (v) => { const [f, n] = v.split(":"); return `<div style="width:25mm;text-align:center"><div style="width:25mm;height:17mm;border-radius:1.6mm;background:url(${await img(`c-${f}.jpg`, 200)}) center/cover;border:.3mm solid #e4ddcf"></div><div style="font-size:calc(var(--k)*7.6pt);margin-top:.8mm;color:#444">${T(n)}</div></div>`; }));
    return `<div class="sez">${T(g.nome)}</div><div style="display:flex;flex-wrap:wrap;gap:3mm">${sw.join("")}</div>`;
  }));
  return pagina(`<div class="occhiello">Finiture</div><h1 style="margin-top:1.5mm">${T(c.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(c.intro)}</p>${gr.join("")}<p class="nota">${T(c.texture)}</p>`, { testa: "Colori e finiture" });
}
async function verniciatura() {
  const v = C.verniciatura;
  const b = v.voci.map((x: { nome: string; testo: string }, i: number) => `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:8mm;font-size:17pt;font-weight:800;color:${ARANCIO}">${String(i + 1).padStart(2, "0")}</span><div><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div></div>`).join("");
  return pagina(`<div class="occhiello">Durata</div><h1 style="margin-top:1.5mm">${T(v.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(v.intro)}</p>
<div style="margin-top:4mm">${await foto("p50-cardini.jpg", 58, "center 40%")}</div><div style="display:grid;gap:3.2mm;margin-top:5mm">${b}</div>`, { testa: "Una verniciatura che dura" });
}
function confronto() {
  const c = C.confronto;
  return pagina(`<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">${T(c.titolo)}</h1>
<table class="tb" style="margin-top:6mm"><tr><th></th>${c.colonne.map((x: string) => `<th>${T(x)}</th>`).join("")}</tr>${c.righe.map((x: string[]) => `<tr>${x.map((y) => `<td>${T(y)}</td>`).join("")}</tr>`).join("")}</table>`, { testa: "A confronto" });
}
function glossario() {
  const v = C.glossario.map((g: { termine: string; spiegazione: string }) => `<div class="box"><b>${T(g.termine)}</b><span>${T(g.spiegazione)}</span></div>`).join("");
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole delle persiane</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${v}</div>`, { testa: "Glossario" });
}
async function retro() {
  return pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("mood-doride.jpg", 1800)});background-position:center 40%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p><div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
<div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo persiane, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });
}

async function main() {
  const M = C.modelli;
  const html: string[] = [await copertina(), await manifesto(), scegliere(), await gamma()];
  html.push(await serie(M.p50, "Persiana 50"), await serie(M.p45, "Persiana 45"));
  html.push(await modello(M.genova, "Nuova Genova"), await modello(M.diana, "Diana"), await modello(M.crono, "Crono"));
  html.push(await lamelle(), await applicazioni(), misure(), await colori(), await verniciatura(), confronto(), glossario(), await retro());
  if (numero !== 17) throw new Error(`numerazione: ${numero} pagine, attese 17`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo persiane P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  const note: string[] = await page.evaluate(`(() => { const n = [];
    document.querySelectorAll(".pag").forEach((pg, i) => { if (pg.classList.contains("vivo")) return; const c = pg.querySelector(".corpo"); const troppo = () => c.scrollHeight > c.clientHeight + 1; let k = 1.3; pg.style.setProperty("--k", "1.3");
      while (troppo() && k > 0.8) { k = Math.round((k - 0.02) * 100) / 100; pg.style.setProperty("--k", String(k)); }
      if (k < 1.3) n.push("pagina " + (i + 1) + ": testo al " + Math.round(k * 100) + "%" + (troppo() ? " (ANCORA TROPPO LUNGO)" : "")); });
    return n; })()`);
  note.forEach((r) => console.log(r));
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
