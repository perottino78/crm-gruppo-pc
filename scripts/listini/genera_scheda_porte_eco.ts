// Scheda tecnica P&C delle porte interne ECO (2 pagine A4): PDF in public/cataloghi/porte-eco/ e pagine JPG in .../pagine/p-<n>.jpg.
// Uso: npx tsx scripts/listini/genera_scheda_porte_eco.ts   (serve Playwright e pdftoppm). Le foto sono in public/immagini/porte-eco/.
// Per cambiare un testo si modifica questo file (o src/lib/listini/porte-eco.ts) e si rilancia. Il fornitore non è nominato.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { FINITURE_ECO, CATALOGHI_PORTE_ECO } from "../../src/lib/listini/porte-eco";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const img = (f: string) => `data:image/webp;base64,${readFileSync(path.join(radice, "public/immagini/porte-eco", f)).toString("base64")}`;
const PIEDE = "P&amp;C srl unipersonale · Corso Moncenisio 28, 10090 Rosta (TO) · P.IVA 10741080013 · info@gruppopec.com · www.gruppopec.com";
const ARANCIO = "#e97b36";

const CARATTERISTICHE = [
  "Porta interna a un'anta, battente o scorrevole interno muro. Misure standard.",
  "Tamburato reversibile composto da intelaiatura in legno di abete finger-joint stagionato, nido d'ape e ringrossi per l'applicazione della serratura.",
  "Superfici in MDF rivestito.",
  "3 cerniere anuba reversibili.",
  "Serratura mediana con chiave, incontro e chiusura meccanica; foro maniglia e chiave passante.",
  "Stipite in MDF rivestito e incastro telescopico con le mostre coprifilo (cornici) in MDF rivestito.",
];

function html(): string {
  const luci = (l: readonly number[]) => l.join(" · ");
  const colonne = FINITURE_ECO.map((f) => `<div class="col"><div class="porta" style="background-image:url(${img(`${f.foto}.webp`)})"></div><div class="sw" style="background-image:url(${img(`colore-${f.foto}.webp`)})"></div><b>${f.label}</b><span>luce netta ${luci(f.luci)} cm</span></div>`).join("");
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { font-family: Helvetica, Arial, sans-serif; color: #222 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always }
.pag:last-child { page-break-after: auto }
.cop { background: #f4f4f2 url(${img("copertina.webp")}) center/cover no-repeat }
.cop .velo { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(255,255,255,.92) 0%, rgba(255,255,255,.55) 45%, rgba(255,255,255,0) 70%) }
.logo { position: absolute; left: 14mm; top: 12mm; background: #fff; padding: 2mm; height: 28mm } .logo img { height: 24mm; display: block }
.cop .tit { position: absolute; right: 14mm; top: 14mm; text-align: right } .cop .tit small { font-size: 15pt; letter-spacing: 2mm; font-weight: 300 } .cop .tit h1 { font-size: 78pt; font-weight: 200; letter-spacing: 9mm; margin-right: -9mm; line-height: 1 }
.cop .testo { position: absolute; left: 16mm; top: 108mm; font-size: 19pt; font-weight: 300; line-height: 1.55; letter-spacing: .6mm }
.cop .sotto { position: absolute; left: 16mm; top: 158mm; width: 56mm; font-size: 11pt; line-height: 1.5; letter-spacing: .3mm }
.cop .fascia { position: absolute; left: 0; top: 215mm; background: #ffd95a; padding: 5mm 10mm; font-size: 15pt; letter-spacing: .5mm }
.cop .grande { position: absolute; left: 16mm; top: 238mm; font-size: 33pt; font-weight: 800; line-height: 1.05 }
.cop .grande + .slogan { position: absolute; left: 16mm; top: 279mm; font-size: 10pt; font-style: italic }
.foot { position: absolute; left: 14mm; right: 14mm; bottom: 7mm; border-top: 1px solid #ddd; padding-top: 2.5mm; font-size: 8pt; color: #777; display: flex; justify-content: space-between }
.cop .foot { border-top-color: #bbb; color: #555 }
.p2 { padding: 12mm 14mm 0 14mm }
.top { display: flex; justify-content: space-between; align-items: flex-start }
.top img { height: 21mm } .top .sede { font-size: 9.5pt; line-height: 1.55; width: 70mm }
.fascia2 { display: flex; align-items: center; gap: 6mm; margin-top: 5mm }
.fascia2 .v { background: ${ARANCIO}; color: #fff; padding: 5mm 7mm; font-size: 17pt; font-weight: 600; letter-spacing: .4mm }
.fascia2 .t { font-size: 27pt; font-weight: 800; line-height: 1 }
.cols { display: flex; gap: 4mm; margin-top: 6mm }
.col { flex: 1; text-align: center; font-size: 10pt } .col b { display: block; margin-top: 2mm } .col span { display: block; font-size: 8.4pt; color: #666; margin-top: .6mm }
.col .porta { height: 90mm; background-size: cover; background-position: center; border-radius: 1.5mm }
.col .sw { height: 27mm; margin-top: 3mm; background-size: cover; background-position: center; border: 1px solid #ddd; border-radius: 1.5mm }
h3 { margin-top: 7mm; font-size: 11.5pt; text-decoration: underline; font-weight: 500 }
ul { margin: 3mm 0 0 6mm; font-size: 10.5pt; line-height: 1.55 } li { margin-bottom: .8mm }
.box { margin-top: 6mm; border: 1px solid #ddd; border-radius: 1.5mm; padding: 3.5mm 4.5mm; font-size: 9.8pt; line-height: 1.5; background: #fafafa }
.box b { color: #c25f1d }
</style></head><body>
<div class="pag cop"><div class="velo"></div>
<div class="logo"><img src="data:image/jpeg;base64,${LOGO_PC.base64}" alt="P&amp;C Gruppo"></div>
<div class="tit"><small>COLLEZIONE</small><h1>ECO</h1></div>
<div class="testo">FUNZIONALITÀ<br>ELEGANZA<br>SCELTA</div>
<div class="sotto">UNA COLLEZIONE MINIMAL CHE TI PERMETTE DI DARE VITA A TUTTI GLI SPAZI</div>
<div class="fascia">COLLEZIONE ECO</div>
<div class="grande">COME<br>TU LE<br>VUOI</div><div class="slogan">porte sartoriali made in Italy</div>
<div class="foot"><span>${PIEDE}</span><span>1/2</span></div></div>
<div class="pag p2">
<div class="top"><img src="data:image/jpeg;base64,${LOGO_PC.base64}" alt="P&amp;C Gruppo"><div class="sede"><b>Sede:</b> Corso Moncenisio, 28 - Rosta (TO)<br><b>Tel.:</b> +39 011 198 874 97<br><b>Mail:</b> info@gruppopec.com<br><b>www.gruppopec.com</b></div></div>
<div class="fascia2"><div class="v">PORTE ECO</div><div class="t">COME TU LE VUOI</div></div>
<div class="cols">${colonne}</div>
<h3>Caratteristiche tecniche</h3>
<ul>${CARATTERISTICHE.map((c) => `<li>${c}</li>`).join("")}</ul>
<div class="box"><b>Misure standard:</b> luce netta 70 e 80 cm di serie; 90 cm a richiesta e, nel solo bianco liscio, anche 60 cm. Si può scegliere tra apertura a battente e scorrevole interno muro in tutte e quattro le finiture. Maniglia a scelta, in aggiunta.</div>
<div class="foot"><span>${PIEDE}</span><span>2/2</span></div></div>
</body></html>`;
}

async function main() {
  const { chromium } = require("playwright");
  const cartella = path.join(radice, "public/cataloghi/porte-eco");
  mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  const pdf = path.join(radice, "public", CATALOGHI_PORTE_ECO[0].url);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html(), { waitUntil: "load" });
  await page.pdf({ path: pdf, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "110", pdf, path.join(cartella, "pagine/p")]);
  console.log("fatta", pdf);
}
main();
