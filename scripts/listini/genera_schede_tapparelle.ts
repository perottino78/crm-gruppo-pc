// Genera le schede tecniche P&C delle tapparelle (1 pagina A4 per famiglia): PDF in public/cataloghi/<slug>/ e pagina JPG in .../pagine/p-1.jpg.
// Uso: npx tsx scripts/listini/genera_schede_tapparelle.ts [slug ...]   (senza argomenti le fa tutte; serve Playwright e pdftoppm)
import { createRequire } from "node:module";
import { mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { SCHEDE_TAPPARELLE, CATALOGHI_TAPPARELLE } from "../../src/lib/listini/tapparelle-schede";
import { htmlFamiglia } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");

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
    await page.setContent(htmlFamiglia(s), { waitUntil: "load" });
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
