// Genera il «Catalogo porte blindate P&C» unico (Ugo 21/12/2026: «non devo rifare i listini ma devo fare i cataloghi»; foto e dati dal catalogo
// del fornitore, che qui non è mai nominato, come i marchi di serrature, maniglie e i progettisti). Versioni del listino: Classe 3, Classe 4, due ante;
// poi su richiesta (cerniere a scomparsa, taglio termico, taglio fuoco), pannelli esterni (pantografati, Reno, Etern-all) e interni, vetri, sicurezza,
// telai, com'è fatta, prestazioni, confronto e glossario. Nessun prezzo.
// Uso: npx tsx scripts/listini/genera_catalogo_blindati.ts [testi.json]  (serve Playwright, pdftoppm, sharp). Foto in public/immagini/catalogo-blindati/.
// Esce in public/cataloghi/catalogo-blindati/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-blindati";
const FILE = `/cataloghi/${SLUG}/Catalogo-blindati-PC.pdf`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const C: any = JSON.parse(readFileSync(process.argv[2] ?? "scripts/listini/catalogo-blindati-testi.json", "utf8"));
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INK = "#1f2a33", CREMA = "#faf6ee", ACC = "#3d4f5f";
const D = "immagini/catalogo-blindati";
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
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo porte blindate P&amp;C · <b>${o.testa}</b></span></div>` : "";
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

async function copertina() {
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("cover.jpg", 2000)});background-position:center"></div>
<div class="velo" style="top:0;height:70mm;background:linear-gradient(180deg,rgba(14,20,28,.7),rgba(14,20,28,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.93),rgba(12,18,24,.55) 55%,rgba(12,18,24,0))"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Ingressi · Catalogo</div>
<div style="font-size:52pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">${T(C.copertina.titolo)}</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">${T(C.copertina.sottotitolo)}</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}
async function manifesto() {
  const voci = C.indice.map(([n, p]: [string, number]) => `<div class="iv"><b>${T(n)}</b><span>${p}</span></div>`).join("");
  return pagina(`<style>.ivs{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;margin-top:2mm}.iv{display:flex;justify-content:space-between;padding:1.6mm 0;border-bottom:.3mm solid #efeae0}.iv b{font-size:10pt;color:${INK};font-weight:600}.iv span{font-weight:700;color:${ARANCIO_SCURO};font-size:10pt}</style>
<div class="foto" style="height:112mm;background-image:url(${await img("ingresso-arancio.jpg", 1600)});background-position:center 45%"></div>
<div class="velo" style="top:70mm;height:43mm;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div style="position:absolute;left:15mm;right:15mm;top:96mm"><div class="occhiello">Il nostro manifesto</div>
<div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INK};margin-top:1.5mm">${T(C.manifesto.titolo)}</div>
<div class="serif" style="font-size:12.4pt;line-height:1.48;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:4mm">${T(C.manifesto.testo)}</div>
<div class="occhiello" style="margin-top:7mm">In questo catalogo</div><div class="ivs">${voci}</div></div>`, { classe: "vivo" });
}
function scegliere() {
  const qa = C.comeScegliere.map((q: { titolo: string; testo: string }, i: number) =>
    `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:7mm;height:7mm;border-radius:50%;background:${ARANCIO};color:#fff;font-weight:800;text-align:center;line-height:7mm;font-size:10pt">${i + 1}</span><div><b>${T(q.titolo)}</b><span>${T(q.testo)}</span></div></div>`).join("");
  return pagina(`<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare la tua porta</h1><div style="display:grid;gap:3.4mm;margin-top:6mm">${qa}</div>
<p class="nota">Il prezzo dipende da classe, pannelli, vetri, rifiniture e misure: lo prepara il tuo consulente P&amp;C dopo il sopralluogo.</p>`, { testa: "Come scegliere" });
}
async function famiglia(f: { nome: string; tipo: string; claim: string; racconto: string; descrizione: string; punti: string[]; dati: string[][]; foto: string; pos: string }, n: number) {
  return pagina(`<style>.fh{margin:-11mm -15mm 0;height:calc(var(--k)*108mm);display:flex}.fh .pn{flex:1;background:${ACC};color:#fff;padding:11mm 8mm 8mm 15mm;display:flex;flex-direction:column;justify-content:flex-end;position:relative}.fh .ph{width:98mm;background:center/cover no-repeat}.fh .nn{position:absolute;right:7mm;top:9mm;color:rgba(255,255,255,.2);font-size:64pt;font-weight:800;line-height:.9}.fh .lg{position:absolute;left:15mm;top:11mm;background:#fff;border-radius:2mm;padding:2mm 3mm}</style>
<div class="fh"><div class="pn"><div class="lg">${logo(10)}</div><div class="nn">${n2(n)}</div>
<div style="font-size:8.4pt;letter-spacing:2.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(f.tipo)}</div>
<div style="font-size:calc(var(--k)*34pt);font-weight:800;line-height:1.02;margin-top:2.4mm">${T(f.nome)}</div>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;margin-top:3mm">${T(f.claim)}</div></div>
<div class="ph" style="background-image:url(${await img(f.foto, 1500)});background-position:${f.pos}"></div></div>
<div class="serif" style="font-size:calc(var(--k)*12pt);font-style:italic;line-height:1.5;color:#3a3f45;margin-top:calc(var(--k)*6mm)">${T(f.racconto)}</div>
<div style="display:flex;gap:7mm;margin-top:1mm"><div style="flex:1.25"><div class="sez">Com'è fatta</div><p style="font-size:calc(var(--k)*9.4pt);color:#3a3f45">${T(f.descrizione)}</p><div class="sez">Perché sceglierla</div><ul class="punti">${f.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div>
<div style="flex:1"><div class="sez">I dati</div><table class="dt">${f.dati.map(([a, b]) => `<tr><td>${T(a)}</td><td>${T(b)}</td></tr>`).join("")}</table></div></div>
<p class="nota">Misure e prestazioni dichiarate per la porta standard; pannelli, vetri e finiture si scelgono con il consulente.</p>`, { classe: "fam" });
}
async function surichiesta() {
  const s = C.surichiesta;
  const v = await Promise.all(s.voci.map(async (x: { foto: string; nome: string; testo: string }) => `<div style="display:flex;gap:5mm;margin-top:5mm"><div style="width:72mm;height:60mm;flex:none;border-radius:2mm;background:url(${await img(x.foto, 700)}) center/cover"></div><div><h2>${T(x.nome)}</h2><p style="margin-top:2mm">${T(x.testo)}</p></div></div>`));
  return pagina(`<div class="occhiello">Soluzioni particolari</div><h1 style="margin-top:1.5mm">${T(s.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(s.intro)}</p>${v.join("")}<p class="nota">${T(s.nota)}</p>`, { testa: "Su richiesta" });
}
async function esterni() {
  const e = C.esterni;
  const fam = e.famiglie.map((x: { nome: string; testo: string }) => `<div class="box"><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div>`).join("");
  return pagina(`<div class="foto" style="height:108mm;background-image:url(${await img("pannello-macro.jpg", 1600)});background-position:center 55%;margin:0 -15mm;left:0;right:0;top:0;position:relative"></div>
<div class="occhiello" style="margin-top:5mm">Pannelli esterni</div><h1 style="margin-top:1.5mm">${T(e.titolo)}</h1><p style="margin-top:3mm;color:#4a4f55">${T(e.intro)}</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3.4mm;margin-top:5mm">${fam}</div>`, { classe: "vivo" }).replace('class="corpo"', 'class="corpo" style="padding:0 15mm"');
}
async function griglia(titolo: string, occhiello: string, intro: string, voci: string[][], cols: number, h: number, nota: string, testa: string) {
  const c = await Promise.all(voci.map(async ([f, n, t]) => `<div class="c">${await cella(`pn-${f}.jpg`, h, "center 30%")}<b>${T(n)}</b><span>${T(t)}</span></div>`));
  return pagina(`<div class="occhiello">${T(occhiello)}</div><h1 style="margin-top:1.5mm">${T(titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(intro)}</p>
<div class="gr" style="grid-template-columns:repeat(${cols},1fr);margin-top:5mm">${c.join("")}</div><p class="nota">${T(nota)}</p>`, { testa });
}
async function reno() {
  const r = C.reno;
  const grp = r.gruppi.map(([n, t]: string[]) => `<div class="box"><b>${T(n)}</b><span>${T(t)}</span></div>`).join("");
  const tav = await Promise.all(["reno-classici-a", "reno-classici-b", "reno-moderni-a", "reno-moderni-b"].map(async (f) => `<div class="im" style="height:92mm;border-radius:1.8mm;background:#ececec url(${await img(f + ".jpg", 800)}) center/contain no-repeat"></div>`));
  return pagina(`<div class="occhiello">Pannelli esterni</div><h1 style="margin-top:1.5mm">${T(r.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(r.intro)}</p>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin-top:4mm">${grp}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:4mm"><div style="height:62mm;border-radius:2mm;background:url(${await img("pn-reno1.jpg", 800)}) center 30%/cover"></div><div style="height:62mm;border-radius:2mm;background:url(${await img("pn-reno2.jpg", 800)}) center 30%/cover"></div></div>
<div class="sez">Modelli classici e moderni</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:2.4mm">${tav.join("")}</div><p class="nota">${T(r.nota)}</p>`, { testa: "Reno 12 mm" });
}
async function eternall() {
  const e = C.eternall;
  const c = await Promise.all(e.serie.map(async ([f, n, t]: string[]) => `<div class="c">${await cella(`pn-${f}.jpg`, 100, "center 25%")}<b>${T(n)}</b><span>${T(t)}</span></div>`));
  return pagina(`<div class="occhiello">Pannelli esterni</div><h1 style="margin-top:1.5mm">${T(e.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(e.intro)}</p>
<div class="gr" style="grid-template-columns:repeat(4,1fr);margin-top:5mm">${c.join("")}</div><p class="nota">${T(e.nota)}</p>
<div class="sez">Perché l'alluminio</div><ul class="punti" style="grid-template-columns:1fr 1fr;column-gap:6mm"><li>Non assorbe l'umidità e non si deforma</li><li>Resiste a sole, pioggia e salsedine</li><li>Poca manutenzione nel tempo</li><li>Colore stabile, senza scolorire</li></ul>`, { testa: "Etern-all" });
}
async function tavoleEternall() {
  const nomi = ["Plana", "Inserti", "Trend", "Bugnati"], ch = ["plana", "inserti", "trend", "bugnati"];
  const blocchi = await Promise.all(ch.map(async (k, i) => `<div><div class="sez" style="margin-top:0">${nomi[i]}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2.4mm">${(await Promise.all(["a", "b"].map(async (s) => `<div style="height:92mm;border-radius:1.8mm;background:#ececec url(${await img(`et-${k}-${s}.jpg`, 800)}) center/contain no-repeat"></div>`))).join("")}</div></div>`));
  return pagina(`<div class="occhiello">Etern-all</div><h1 style="margin-top:1.5mm">Le tipologie disponibili</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:4mm">${blocchi.join("")}</div><p class="nota">Il colore si sceglie fra le tinte del campionario; i disegni sono indicativi.</p>`, { testa: "Etern-all" });
}
async function interni() {
  const i = C.interni;
  const tavole = await Promise.all(["basic-a", "basic-b"].map(async (f) => `<div style="height:120mm;border-radius:1.8mm;background:#ececec url(${await img(f + ".jpg", 900)}) center/contain no-repeat"></div>`));
  const c = await Promise.all(i.voci.map(async ([f, n, t]: string[]) => `<div class="c">${await cella(`pn-${f}.jpg`, 60, "center 30%")}<b>${T(n)}</b><span>${T(t)}</span></div>`));
  return pagina(`<div class="occhiello">Pannelli interni</div><h1 style="margin-top:1.5mm">${T(i.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(i.intro)}</p>
<div class="gr" style="grid-template-columns:1fr 1fr;margin-top:4mm">${c.join("")}</div><div class="sez">La gamma Basic</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm">${tavole.join("")}</div><p class="nota">${T(i.nota)}</p>`, { testa: "Pannelli interni" });
}
async function dueColonne(d: { titolo: string; intro: string; voci: { nome: string; testo: string }[]; foto: string }, occ: string, testa: string) {
  const v = d.voci.map((x) => `<div class="box"><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div>`).join("");
  return pagina(`<div class="occhiello">${T(occ)}</div><h1 style="margin-top:1.5mm">${T(d.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(d.intro)}</p>
<div style="height:88mm;border-radius:2.2mm;margin-top:5mm;background:url(${await img(d.foto, 1600)}) center 40%/cover"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3.2mm;margin-top:5mm">${v}</div>`, { testa });
}
async function telai() {
  const t = C.telai;
  const ct = t.controtelai.map(([n, x]: string[]) => `<div class="box"><b>${T(n)}</b><span>${T(x)}</span></div>`).join("");
  const col = t.colori.map(([n, c]: string[]) => `<div style="text-align:center"><div style="width:15mm;height:15mm;border-radius:50%;background:${c};box-shadow:inset 0 0 0 .3mm rgba(0,0,0,.18);margin:0 auto"></div><div style="font-size:8.4pt;margin-top:1.6mm">${T(n)}</div></div>`).join("");
  return pagina(`<div class="occhiello">Telai e controtelai</div><h1 style="margin-top:1.5mm">${T(t.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(t.intro)}</p>
<div style="height:82mm;border-radius:2.2mm;margin-top:5mm;background:url(${await img(t.foto, 1600)}) center 40%/cover"></div>
<div class="sez">I controtelai</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3mm">${ct}</div>
<div class="sez">Le finiture del telaio</div><div style="display:flex;gap:7mm">${col}</div><p class="nota">${T(t.nota)}</p>`, { testa: "Telai e controtelai" });
}
async function costruzione() {
  const c = C.costruzione;
  const v = c.punti.map((x: { nome: string; testo: string }, i: number) => `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:8mm;font-size:17pt;font-weight:800;color:${ARANCIO}">${n2(i + 1)}</span><div><b>${T(x.nome)}</b><span>${T(x.testo)}</span></div></div>`).join("");
  return pagina(`<div class="occhiello">Dentro la porta</div><h1 style="margin-top:1.5mm">${T(c.titolo)}</h1>
<div style="height:80mm;border-radius:2.2mm;margin-top:5mm;background:url(${await img(c.foto, 1600)}) center 40%/cover"></div><div style="display:grid;gap:3mm;margin-top:5mm">${v}</div>`, { testa: "Com'è fatta" });
}
function prestazioni() {
  const p = C.prestazioni;
  const [h, ...r] = p.righe as string[][];
  return pagina(`<div class="occhiello">Dati e certificazioni</div><h1 style="margin-top:1.5mm">${T(p.titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(p.intro)}</p>
<table class="tb" style="margin-top:6mm"><tr>${h.map((x) => `<th>${T(x)}</th>`).join("")}</tr>${r.map((x) => `<tr>${x.map((y) => `<td>${T(y)}</td>`).join("")}</tr>`).join("")}</table><p class="nota">${T(p.nota)}</p>`, { testa: "Prestazioni" });
}
function confronto() {
  const c = C.confronto;
  return pagina(`<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">${T(c.titolo)}</h1>
<table class="tb" style="margin-top:6mm"><tr><th></th>${c.colonne.map((x: string) => `<th>${T(x)}</th>`).join("")}</tr>${c.righe.map((x: string[]) => `<tr>${x.map((y) => `<td>${T(y)}</td>`).join("")}</tr>`).join("")}</table>`, { testa: "A confronto" });
}
function glossario() {
  const v = C.glossario.map((g: { termine: string; spiegazione: string }) => `<div class="box"><b>${T(g.termine)}</b><span>${T(g.spiegazione)}</span></div>`).join("");
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole della sicurezza</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${v}</div>`, { testa: "Glossario" });
}
async function retro() {
  return pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("scura-notte.jpg", 1800)});background-position:center 55%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">${T(C.chiusura.titolo)}</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">${T(C.chiusura.testo)}</p><div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
<div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo porte blindate, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });
}

async function main() {
  const html: string[] = [await copertina(), await manifesto(), scegliere()];
  C.famiglie.forEach(() => 0);
  let i = 0;
  for (const f of C.famiglie) html.push(await famiglia(f, ++i));
  html.push(await surichiesta(), await esterni());
  html.push(await griglia(C.pantografati.titolo, "Pannelli esterni", C.pantografati.intro, C.pantografati.voci, 4, 50, C.pantografati.nota, "Pantografati 15 mm"));
  html.push(await reno(), await eternall(), await tavoleEternall(), await interni());
  html.push(await dueColonne(C.vetri, "Luce e vetri", "Vetri e luce"), await dueColonne(C.sicurezza, "Sicurezza e dettagli", "Maniglie e sicurezza"));
  html.push(await telai(), await costruzione(), prestazioni(), confronto(), glossario(), await retro());
  if (numero !== 21) throw new Error(`numerazione: ${numero} pagine, attese 21`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo porte blindate P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
