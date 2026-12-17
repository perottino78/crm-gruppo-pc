// Genera il «Catalogo tapparelle P&C» per i commerciali: copertina + indice + le 8 schede tecniche P&C già fatte (una pagina per famiglia).
// Uso: npx tsx scripts/listini/genera_catalogo_tapparelle.ts   (serve Playwright e pdftoppm; prima vanno generate le schede con genera_schede_tapparelle.ts)
// Esce in public/cataloghi/catalogo-tapparelle/ (PDF + copertina JPG). Il fornitore non è nominato.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { SCHEDE_TAPPARELLE, CATALOGHI_TAPPARELLE } from "../../src/lib/listini/tapparelle-schede";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SLUG = "catalogo-tapparelle";
export const FILE_CATALOGO_TAPPARELLE = `/cataloghi/${SLUG}/Catalogo-tapparelle-PC.pdf`;

const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
body { width: 210mm; font-family: Helvetica, Arial, sans-serif; color: #222 }
.pag { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden }
.foot { position: absolute; left: 18mm; right: 18mm; bottom: 8mm; border-top: 1px solid #ddd; padding-top: 2.5mm; font-size: 8pt; color: #777 }`;
const PIEDE = `<div class="foot">P&amp;C srl unipersonale · Corso Moncenisio 28, 10090 Rosta (TO) · P.IVA 10741080013 · info@gruppopec.com · www.gruppopec.com</div>`;
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;

function copertina(): string {
  const foto = (s: string) => `data:image/jpeg;base64,${readFileSync(path.join(radice, "public", SCHEDE_TAPPARELLE.find((x) => x.slug === s)!.foto)).toString("base64")}`;
  return `<div class="pag" style="padding:16mm 18mm">${logo(30)}
<div style="margin-top:30mm;background:#f3a51d;color:#fff;padding:12mm 10mm"><div style="font-size:15pt;letter-spacing:2px">CATALOGO</div><div style="font-size:34pt;font-weight:700;margin-top:3mm">TAPPARELLE<br>AVVOLGIBILI</div></div>
<div style="display:flex;gap:4mm;margin-top:8mm">${["tapparelle-ariel", "tapparelle-lupin", "tapparelle-obliqua"].map((s) => `<div style="flex:1;height:62mm;border-radius:2mm;background:#eee url(${foto(s)}) center/cover no-repeat"></div>`).join("")}</div>
<div style="margin-top:10mm;font-size:12pt;line-height:1.6;color:#444">Alluminio coibentato, sicurezza, frangisole e PVC: le famiglie che montiamo, con i dati tecnici e le opzioni.<br>Edizione dicembre 2026.</div>
<div style="position:absolute;left:18mm;bottom:22mm;font-size:10pt;line-height:1.7"><b>P&amp;C Gruppo</b><br>Corso Moncenisio, 28 - Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com<br>www.gruppopec.com</div>${PIEDE}</div>`;
}
function indice(): string {
  const righe = SCHEDE_TAPPARELLE.map((s, i) => `<tr><td style="width:12mm;color:#c77f00;font-weight:700;font-size:15pt">${i + 3}</td><td style="padding:3.2mm 0;border-bottom:1px solid #e3e3e3"><div style="font-weight:700;font-size:12.5pt">${esc(s.nome)}</div><div style="font-size:10pt;color:#555;margin-top:1mm">${esc(s.sottotitolo)}</div></td></tr>`).join("");
  return `<div class="pag" style="padding:16mm 18mm">${logo(21)}<div style="background:#f3a51d;color:#fff;padding:5mm 7mm;margin-top:8mm;font-size:21pt;font-weight:700">LE NOSTRE FAMIGLIE</div>
<table style="width:100%;border-collapse:collapse;margin-top:8mm">${righe}</table>
<div style="font-size:9.5pt;color:#555;margin-top:8mm;line-height:1.5">Ogni scheda riporta i dati tecnici, i diametri di avvolgimento e i colori. Misure e prezzi si definiscono nell'offerta, dopo il rilievo.</div>${PIEDE}</div>`;
}

async function main() {
  const { chromium } = require("playwright");
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(cartella, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="it"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${copertina()}${indice()}</body></html>`, { waitUntil: "load" });
  const intro = await page.pdf({ format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  await browser.close();
  const out = await PDFDocument.create();
  const aggiungi = async (buf: Uint8Array) => { const src = await PDFDocument.load(buf); (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p)); };
  await aggiungi(intro);
  for (const s of SCHEDE_TAPPARELLE) await aggiungi(readFileSync(path.join(radice, "public", CATALOGHI_TAPPARELLE[s.chiave][0].url)));
  out.setTitle("Catalogo tapparelle avvolgibili P&C"); out.setAuthor("P&C Gruppo");
  const file = path.join(radice, "public", FILE_CATALOGO_TAPPARELLE);
  writeFileSync(file, await out.save());
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", file, path.join(cartella, "copertina")]);
  renameSync(path.join(cartella, "copertina-01.jpg"), path.join(cartella, "copertina.jpg"));
  console.log("pagine:", out.getPageCount());
}
main();
