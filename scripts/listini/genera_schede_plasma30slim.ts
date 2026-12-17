// Genera le schede tecniche P&C (1 pagina A4) di Plasma 30 Slim in PVC, Plasma 30 Slim in PVC-alluminio e dell'alzante in legno-alluminio
// (Ugo 17/12/2026). Dati dal configurator del fornitore (prestazioni del sistema), mai il nome del fornitore. PDF in public/cataloghi/<cartella>/
// e pagina JPG in .../pagine/p-1.jpg. Uso: npx tsx scripts/listini/genera_schede_plasma30slim.ts   (serve Playwright e pdftoppm)
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { CATALOGHI_PLASMA30SLIM } from "../../src/lib/listini/plasma30slim";
import { CATALOGHI_ALZANTI } from "../../src/lib/listini/alzanti";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Scheda = { cartella: string; pdf: string; nome: string; sottotitolo: string; foto: string; punti: string[]; dati: [string, string][]; box: { titolo: string; testo: string }[]; nota: string };

const APERTURE = "Finestre 1 e 2 ante (anta-ribalta), fisso, wasistas, portefinestre 1 e 2 ante anche con soglia ribassata, portafinestra fissa.";
const VETRI = "Di serie: finestre 4/18/33.1 basso emissivo con gas argon, portefinestre 33.1/16/33.1 stratificato su entrambi i lati. A richiesta: controllo solare, satinati, acustici, antieffrazione e tripli vetri.";

const SCHEDE: Scheda[] = [
  {
    cartella: "plasma30-slim", pdf: CATALOGHI_PLASMA30SLIM.PVC[0].url, nome: "Plasma 30 Slim — PVC", foto: "immagini/serramenti/f2a.webp",
    sottotitolo: "Serramento in PVC con anta a sezione ridotta: più luce e più vetro, a parità di foro.",
    punti: [
      "Anta sottile: superficie vetrata più ampia rispetto a un'anta tradizionale",
      "Profilo multicamera in PVC con rinforzi in acciaio",
      "Ferramenta perimetrale con anta-ribalta e microaerazione di serie",
      "Vetrocamera basso emissivo con gas argon compreso nel prezzo",
      "Colori: bianco in massa, avorio, pellicole effetto legno, RAL e spazzolati",
    ],
    dati: [
      ["Materiale", "PVC multicamera con rinforzi in acciaio"],
      ["Trasmittanza telaio", "Uf 1,22 W/m²K"],
      ["Permeabilità all'aria", "Classe 4"],
      ["Tenuta all'acqua", "Classe E1200"],
      ["Resistenza al vento", "Classe C5"],
      ["Aperture", APERTURE],
    ],
    box: [{ titolo: "Vetri", testo: VETRI }, { titolo: "Colori e accessori", testo: "Bianco in massa compreso; avorio, pellicole, RAL ed effetto legno a percentuale. Maniglia passante, antifurto, coprifili e forme speciali su richiesta." }],
    nota: "Valori di prestazione del sistema di profili. Le misure e i dati della fornitura sono quelli della conferma d'ordine.",
  },
  {
    cartella: "plasma30-slim-alu", pdf: CATALOGHI_PLASMA30SLIM.ALU[0].url, nome: "Plasma 30 Slim — PVC-alluminio", foto: "immagini/serramenti/pf2a.webp",
    sottotitolo: "PVC all'interno, cover in alluminio verniciato all'esterno, con anta a sezione ridotta.",
    punti: [
      "Anta sottile: superficie vetrata più ampia rispetto a un'anta tradizionale",
      "Interno in PVC multicamera con rinforzi in acciaio, esterno in alluminio verniciato",
      "Ferramenta perimetrale con anta-ribalta e microaerazione di serie",
      "Vetrocamera basso emissivo con gas argon compreso nel prezzo",
      "Colori esterni in tinta, texture ed effetto legno; interno bianco in massa o pellicolato",
    ],
    dati: [
      ["Materiale", "PVC multicamera con cover esterna in alluminio"],
      ["Trasmittanza telaio", "Uf 1,22 W/m²K"],
      ["Permeabilità all'aria", "Classe 4"],
      ["Tenuta all'acqua", "Classe E1200"],
      ["Resistenza al vento", "Classe C5"],
      ["Aperture", APERTURE],
    ],
    box: [{ titolo: "Vetri", testo: VETRI }, { titolo: "Colori e accessori", testo: "Esterno: bianco, avorio, grigi, antracite e marrone in tinta o texture compresi; effetto legno e speciali a percentuale. Interno come la versione in PVC." }],
    nota: "Valori di prestazione del sistema di profili. Le misure e i dati della fornitura sono quelli della conferma d'ordine.",
  },
  {
    cartella: "alzante-legno", pdf: CATALOGHI_ALZANTI.LEGNO[0].url, nome: "Alzante scorrevole — legno-alluminio", foto: "immagini/alzanti/legno-min-2a-fissa-soglia.svg",
    sottotitolo: "Legno di frassino all'interno, alluminio a taglio termico all'esterno, telaio fisso minimale.",
    punti: [
      "L'anta si solleva con il maniglione, scorre su carrelli e si riabbassa sulle guarnizioni",
      "Telaio fisso minimale: 1 anta scorrevole e 1 fissa, soglia ribassata",
      "Interno in legno di frassino in molte tinte, esterno in alluminio verniciato",
      "Vetrocamera 33.1/16/33.1 stratificata basso emissiva con gas argon compresa",
      "Grandi dimensioni: da 1,80 a 6,00 m di larghezza, fino a 3,00 m di altezza",
    ],
    dati: [
      ["Materiale", "Alluminio a taglio termico con rivestimento interno in legno"],
      ["Configurazione", "Telaio fisso minimale, 1 anta scorrevole + 1 fissa, soglia ribassata"],
      ["Permeabilità all'aria", "Classe 4"],
      ["Tenuta all'acqua", "Classe 4A"],
      ["Resistenza al vento", "Classe C2"],
      ["Misure di listino", "Larghezza 1.800–6.000 mm, altezza 1.300–3.000 mm"],
    ],
    box: [{ titolo: "Vetri", testo: "Di serie 33.1/16/33.1 basso emissivo con gas argon. A richiesta: controllo solare, satinati, acustici, antieffrazione e tripli vetri, al m² di vetro." }, { titolo: "Colori", testo: "Interno: frassino e laccati nelle tinte standard compresi, tinte speciali e a campione +10%. Esterno: tinte e texture comprese, effetto legno e sublimati +15%." }],
    nota: "Valori di prestazione del sistema. Le misure e i dati della fornitura sono quelli della conferma d'ordine.",
  },
];

function html(s: Scheda): string {
  const est = path.extname(s.foto) === ".svg" ? "svg+xml" : path.extname(s.foto) === ".webp" ? "webp" : "jpeg";
  const foto = `data:image/${est};base64,${readFileSync(path.join(radice, "public", s.foto)).toString("base64")}`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { width: 210mm; height: 297mm; font-family: Helvetica, Arial, sans-serif; color: #222; font-size: 10.5pt; position: relative; padding: 11mm 18mm 0 18mm }
.top { display: flex; justify-content: space-between; align-items: flex-start; height: 22mm }
.top img { height: 21mm }
.top .sede { font-size: 9.5pt; line-height: 1.55; width: 70mm }
.banner { background: #f3a51d; color: #fff; padding: 5mm 7mm; margin-top: 4mm; font-size: 21pt; font-weight: 700 }
.sub { margin: 4mm 0; color: #444; font-size: 11pt }
.mid { display: flex; gap: 6mm; align-items: stretch }
.mid .foto { width: 70mm; flex: none; border-radius: 2mm; background: #f4f5f7 url(${foto}) center/contain no-repeat; min-height: 66mm }
.mid ul { list-style: none; flex: 1 }
.mid li { padding: 0 0 2.4mm 4.5mm; position: relative; line-height: 1.45 }
.mid li:before { content: ""; position: absolute; left: 0; top: 2.2mm; width: 2mm; height: 2mm; background: #f3a51d; border-radius: 50% }
h3.band { background: #f3a51d; color: #fff; padding: 2mm 4mm; font-size: 11.5pt; margin-top: 5mm }
table.dati { width: 100%; border-collapse: collapse; margin-top: 2.5mm }
table.dati th { width: 55mm; text-align: left; background: #f2f2f2; padding: 2.2mm 3mm; border-bottom: 1px solid #ddd; font-size: 10pt; vertical-align: top }
table.dati td { padding: 2.2mm 3mm; border-bottom: 1px solid #ddd; font-size: 10pt }
.cols { display: flex; gap: 4mm; margin-top: 2.5mm }
.box { flex: 1; border: 1px solid #ddd; border-radius: 1.5mm; padding: 3mm 3.5mm }
.box h4 { color: #c77f00; font-size: 10.5pt; margin-bottom: 1mm }
.box p { font-size: 9.4pt; line-height: 1.45 }
.nota { font-size: 8.4pt; color: #666; margin-top: 3mm }
.foot { position: absolute; left: 18mm; right: 18mm; bottom: 8mm; border-top: 1px solid #ddd; padding-top: 2.5mm; font-size: 8pt; color: #777; display: flex; justify-content: space-between }
</style></head><body>
<div class="top"><img src="data:image/jpeg;base64,${LOGO_PC.base64}" alt="P&amp;C Gruppo">
<div class="sede"><b>Sede:</b> Corso Moncenisio, 28 - Rosta (TO)<br><b>Tel.:</b> +39 011 198 874 97<br><b>Mail:</b> info@gruppopec.com<br><b>www.gruppopec.com</b></div></div>
<div class="banner">${esc(s.nome.toUpperCase())}</div>
<div class="sub">${esc(s.sottotitolo)}</div>
<div class="mid"><div class="foto"></div><ul>${s.punti.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>
<h3 class="band">DATI TECNICI</h3>
<table class="dati">${s.dati.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>
<h3 class="band">VETRI, COLORI E OPZIONI</h3><div class="cols">${s.box.map((c) => `<div class="box"><h4>${esc(c.titolo)}</h4><p>${esc(c.testo)}</p></div>`).join("")}</div>
<div class="nota">${esc(s.nota)}</div>
<div class="foot"><span>P&amp;C srl unipersonale · Corso Moncenisio 28, 10090 Rosta (TO) · P.IVA 10741080013 · info@gruppopec.com · www.gruppopec.com</span><span>1/1</span></div>
</body></html>`;
}

async function main() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  for (const s of SCHEDE) {
    const cartella = path.join(radice, "public/cataloghi", s.cartella);
    mkdirSync(path.join(cartella, "pagine"), { recursive: true });
    const pdf = path.join(radice, "public", s.pdf);
    const page = await browser.newPage();
    await page.setContent(html(s), { waitUntil: "load" });
    await page.pdf({ path: pdf, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
    await page.close();
    execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "110", pdf, path.join(cartella, "pagine/p")]);
    if (!existsSync(path.join(cartella, "pagine/p-1.jpg"))) throw new Error(`pagina mancante per ${s.cartella}`);
    console.log("fatta", s.cartella);
  }
  await browser.close();
}
main();
