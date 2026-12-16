// Genera le schede tecniche P&C delle tapparelle (1 pagina A4 per famiglia): PDF in public/cataloghi/<slug>/ e pagina JPG in .../pagine/p-1.jpg.
// Uso: npx tsx scripts/listini/genera_schede_tapparelle.ts [slug ...]   (senza argomenti le fa tutte; serve Playwright e pdftoppm)
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { SCHEDE_TAPPARELLE, CATALOGHI_TAPPARELLE, type SchedaTapparella } from "../../src/lib/listini/tapparelle-schede";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html(s: SchedaTapparella): string {
  const foto = `data:image/jpeg;base64,${readFileSync(path.join(radice, "public", s.foto)).toString("base64")}`;
  const righe = s.dati.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const dia = `<table class="dia"><tr><th>Altezza telo (mm)</th>${s.diametri.map(([h]) => `<td>${h}</td>`).join("")}</tr><tr><th>Ø avvolgimento (mm)</th>${s.diametri.map(([, d]) => `<td>${d}</td>`).join("")}</tr></table>`;
  const colori = s.colori.map((c) => `<div class="box"><h4>${esc(c.titolo)}</h4><p>${esc(c.testo)}</p></div>`).join("");
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { width: 210mm; height: 297mm; font-family: Helvetica, Arial, sans-serif; color: #222; font-size: 10.5pt; position: relative; padding: 11mm 18mm 0 18mm }
.top { display: flex; justify-content: space-between; align-items: flex-start; height: 22mm }
.top img { height: 21mm }
.top .sede { font-size: 9.5pt; line-height: 1.55; text-align: left; width: 70mm }
.banner { background: #f3a51d; color: #fff; padding: 5mm 7mm; margin-top: 4mm; font-size: 21pt; font-weight: 700 }
.sub { margin: 4mm 0 4mm; color: #444; font-size: 11pt }
.mid { display: flex; gap: 6mm; align-items: stretch }
.mid .foto { width: 62mm; flex: none; border-radius: 2mm; background: #eee url(${foto}) center/cover no-repeat; min-height: 56mm }
.mid ul { list-style: none; flex: 1 }
.mid li { padding: 0 0 2mm 4.5mm; position: relative; line-height: 1.45 }
.mid li:before { content: ""; position: absolute; left: 0; top: 2.2mm; width: 2mm; height: 2mm; background: #f3a51d; border-radius: 50% }
table.dati { width: 100%; border-collapse: collapse; margin-top: 3.5mm }
table.dati th { width: 62mm; text-align: left; background: #f2f2f2; padding: 2mm 3mm; border-bottom: 1px solid #ddd; font-size: 10pt }
table.dati td { padding: 2mm 3mm; border-bottom: 1px solid #ddd; font-size: 10pt }
h3.band { background: #f3a51d; color: #fff; padding: 2mm 4mm; font-size: 11.5pt; margin-top: 4mm }
table.dia { width: 100%; border-collapse: collapse; margin-top: 2.5mm; font-size: 8.6pt; text-align: center }
table.dia th { background: #f2f2f2; text-align: left; padding: 1.6mm 2mm; white-space: nowrap }
table.dia td { border: 1px solid #ddd; padding: 1.6mm 0 }
.nd { font-size: 8.4pt; color: #666; margin-top: 1.5mm }
.cols { display: flex; gap: 4mm; margin-top: 2.5mm }
.box { flex: 1; border: 1px solid #ddd; border-radius: 1.5mm; padding: 2.5mm 3.5mm }
.box h4 { color: #c77f00; font-size: 10.5pt; margin-bottom: 1mm }
.box p { font-size: 9.4pt; line-height: 1.4 }
.nota { font-size: 8.4pt; color: #666; margin-top: 2.5mm }
.foot { position: absolute; left: 18mm; right: 18mm; bottom: 8mm; border-top: 1px solid #ddd; padding-top: 2.5mm; font-size: 8pt; color: #777; display: flex; justify-content: space-between }
</style></head><body>
<div class="top"><img src="data:image/jpeg;base64,${LOGO_PC.base64}" alt="P&amp;C Gruppo">
<div class="sede"><b>Sede:</b> Corso Moncenisio, 28 - Rosta (TO)<br><b>Tel.:</b> +39 011 198 874 97<br><b>Mail:</b> info@gruppopec.com<br><b>www.gruppopec.com</b></div></div>
<div class="banner">${esc(s.nome.toUpperCase())}</div>
<div class="sub">${esc(s.sottotitolo)}</div>
<div class="mid"><div class="foto"></div><ul>${s.punti.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>
<table class="dati">${righe}</table>
<h3 class="band">DIAMETRO DI AVVOLGIMENTO (RULLO Ø 60)</h3>${dia}${s.diametriNota ? `<div class="nd">${esc(s.diametriNota)}</div>` : ""}
<h3 class="band">COLORI E OPZIONI</h3><div class="cols">${colori}</div>
${s.nota ? `<div class="nota">${esc(s.nota)}</div>` : ""}
<div class="foot"><span>P&amp;C srl unipersonale · Corso Moncenisio 28, 10090 Rosta (TO) · P.IVA 10741080013 · info@gruppopec.com · www.gruppopec.com</span><span>1/1</span></div>
</body></html>`;
}

async function main() {
  const { chromium } = require("playwright");
  const volute = process.argv.slice(2);
  const elenco = SCHEDE_TAPPARELLE.filter((s) => !volute.length || volute.includes(s.slug));
  const browser = await chromium.launch();
  for (const s of elenco) {
    const cartella = path.join(radice, "public/cataloghi", s.slug);
    mkdirSync(path.join(cartella, "pagine"), { recursive: true });
    const pdf = path.join(radice, "public", CATALOGHI_TAPPARELLE[s.chiave][0].url);
    const page = await browser.newPage();
    await page.setContent(html(s), { waitUntil: "load" });
    await page.pdf({ path: pdf, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
    await page.close();
    execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "110", pdf, path.join(cartella, "pagine/p")]);
    // pdftoppm scrive p-1.jpg (una pagina sola): verifica
    if (!existsSync(path.join(cartella, "pagine/p-1.jpg"))) throw new Error(`pagina mancante per ${s.slug}`);
    console.log("fatta", s.slug);
  }
  await browser.close();
}
main();
