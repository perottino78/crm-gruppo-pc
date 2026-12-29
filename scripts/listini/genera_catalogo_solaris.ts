// Genera il «Catalogo Solaris» (Ugo 29/12/2026: un catalogo per ognuno dei tre marchi; dati dal sito solarisfotovoltaico.com e dal listino del CRM).
// Fotovoltaico, accumulo, pergola, pompe di calore, climatizzatori, incentivi, CER, noleggio. Mai i produttori dei componenti; niente prezzi.
// Foto in public/immagini/catalogo-solaris/ (dal sito di Solaris e dal listino).
// Uso: npx tsx scripts/listini/genera_catalogo_solaris.ts  (serve Playwright, pdftoppm, sharp).
// Esce in public/cataloghi/catalogo-solaris/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-solaris";
const FILE = `/cataloghi/${SLUG}/Catalogo-Solaris.pdf`;
const PAGINE_ATTESE = 17;
const TEAL = "#F8C70C", TEAL_SCURO = "#203A82", INK = "#14224f", CHIARO = "#EEF5FC", ACC = "#1E70B4";
const D = "immagini/catalogo-solaris";
const T = (t?: string) => esc(t ?? "");

const cache = new Map<string, string>();
async function img(id: string, lato = 1400, sfondo = "#ffffff"): Promise<string> {
  const k = `${id}@${lato}@${sfondo}`;
  if (cache.has(k)) return cache.get(k)!;
  const f = ["png", "jpg"].map((e) => path.join(radice, "public", D, `${id}.${e}`)).find((x) => existsSync(x));
  if (!f) throw new Error(`manca la foto ${id}`);
  const buf = await sharp(readFileSync(f)).resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true }).flatten({ background: sfondo })
    .jpeg({ quality: 76, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const logoUri = async () => img("cropped-LOGO-SOLARIS", 800);
let LOGO = "";
const logo = (h: number) => `<img src="${LOGO}" style="height:${h}mm" alt="Solaris">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo Solaris · <b>${o.testa}</b></span></div>` : "";
  const piede = o.senzaPiede ? "" : `<div class="foot"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${o.classe ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto } .pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative } .testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #dbe3f3; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #7a8a90 } .testa span b { color: ${TEAL_SCURO} }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #dbe3f3; padding-top: 2.2mm; font-size: 7.2pt; color: #7a8a90; display: flex; justify-content: space-between; z-index: 5 }
.foot b { color: ${TEAL_SCURO}; font-size: 9pt }
.serif { font-family: "Crimson Text", Georgia, serif }
h1 { font-size: calc(var(--k) * 25pt); line-height: 1.08; color: ${INK}; letter-spacing: -.3px } h2 { font-size: calc(var(--k) * 16pt); color: ${INK} }
.occhiello { font-size: 8.5pt; letter-spacing: 2.4px; text-transform: uppercase; color: ${TEAL_SCURO}; font-weight: 700 }
p { font-size: calc(var(--k) * 10pt); line-height: 1.5 } .foto { position: absolute; left: 0; right: 0; top: 0; background-size: cover; background-repeat: no-repeat } .velo { position: absolute; left: 0; right: 0 }
.sez { font-size: calc(var(--k) * 9pt); font-weight: 700; color: ${ACC}; text-transform: uppercase; letter-spacing: 1.3px; margin: calc(var(--k)*3.6mm) 0 2mm; padding-left: 2.6mm; border-left: 1.1mm solid ${TEAL} }
.punti { list-style: none; display: grid; gap: calc(var(--k)*1.7mm) } .punti li { font-size: calc(var(--k) * 9.4pt); line-height: 1.35; padding-left: 6.2mm; position: relative }
.punti li:before { content: ""; position: absolute; left: 0; top: -.1mm; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: ${TEAL_SCURO} }
.punti li:after { content: ""; position: absolute; left: 1.45mm; top: .75mm; width: 1.1mm; height: 2mm; border: solid #fff; border-width: 0 .42mm .42mm 0; transform: rotate(45deg) }
.box { background: ${CHIARO}; border-radius: 2mm; padding: calc(var(--k)*2.6mm) 3.6mm } .box b { display: block; font-size: calc(var(--k)*9.6pt); color: ${INK}; margin-bottom: .6mm } .box span { font-size: calc(var(--k)*8.6pt); line-height: 1.4; color: #44555b; display: block }
.nota { font-size: 8pt; color: #5f6a6e; margin-top: 3mm; line-height: 1.35 }
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #dbe3f3 } .dt td:first-child { color: #66767c; width: 44% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*8.8pt); padding: calc(var(--k)*1.9mm) 2.4mm; border-bottom: .3mm solid #dbe3f3; vertical-align: top } .tb tr:nth-child(even) td { background: ${CHIARO} } .tb td:first-child { font-weight: 600; color: ${INK} }
.gal { display: grid; gap: 3mm } .gal .im { border-radius: 1.8mm; background: #f3f8f9 center 50%/cover no-repeat }
.grande p { font-size: 11.5pt } .grande .punti li { font-size: 11pt } .grande .sez { font-size: 10pt }
.cifre { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm } .cifre .box { text-align: center } .cifre .box b { font-size: calc(var(--k)*15pt); color: ${TEAL_SCURO}; margin-bottom: 1mm } .cifre .box span { font-size: calc(var(--k)*8pt) }`;

const foto = async (id: string, h: number, pos = "center 50%") =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(id, 900)});background-position:${pos}"></div>`;

// ---------- contenuti ----------
const T2 = (t: string) => esc(t);
const gal = async (ids: string[], h: number, pos = "center 50%", cols = ids.length) =>
  `<div class="gal" style="grid-template-columns:repeat(${cols},1fr)">${(await Promise.all(ids.map((i) => foto(i, h, pos)))).join("")}</div>`;
const box = (t: string, s: string, extra = "") => `<div class="box" style="${extra}"><b>${T2(t)}</b><span>${T2(s)}</span></div>`;
const lista = (v: string[]) => `<ul class="punti">${v.map((x) => `<li>${x}</li>`).join("")}</ul>`;

const copertina = async () => pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("Firefly-abitazione-privata-con-pannelli-solari-sul-tetto-56341", 2200)});background-position:30% 50%"></div>
<div class="velo" style="top:0;height:55mm;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(255,255,255,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(20,34,79,.96),rgba(20,34,79,.6) 58%,rgba(20,34,79,0))"></div>
<div style="position:absolute;left:15mm;top:12mm">${logo(19)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:${ACC};letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b>Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${TEAL};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.92">Fotovoltaico · Accumulo · Pompe di calore</div>
<div style="font-size:50pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">Abbraccia<br>il potere del sole</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">Produci la tua energia, riduci la bolletta e rispetta l'ambiente. Dalla consulenza all'installazione, chiavi in mano.</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.88)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 19887497</span><b style="color:${TEAL}">www.solarisfotovoltaico.com</b></div>`, { classe: "vivo", senzaPiede: true });

const manifesto = async () => pagina(`
<div class="foto" style="height:112mm;background-image:url(${await img("colse-up-solar-panels-on-sunset-min_11zon-2048x1365-1", 2000)});background-position:center 45%"></div>
<div style="position:absolute;left:0;right:0;top:122mm"><div class="occhiello">Chi siamo</div>
<h1 style="margin-top:1.5mm;font-size:calc(var(--k)*29pt)">La tua energia,<br>prodotta da te</h1>
<p class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;line-height:1.4;margin-top:5mm;color:#2f3f6a">Solaris Fotovoltaico è l'azienda piemontese di riferimento per la vendita e l'installazione di impianti solari fotovoltaici.</p>
<p style="margin-top:4mm;color:#44506b">Offriamo a famiglie e aziende una soluzione immediata ai continui aumenti in bolletta di luce e gas e ai problemi ambientali dei combustibili fossili, garantendo risparmio e tutela dell'ambiente. Il nostro obiettivo è permettere a famiglie e imprenditori di gestire da soli la produzione della propria energia, fino ad azzerare nel tempo le bollette.</p>
<div class="cifre" style="margin-top:7mm"><div class="box"><b>Fino al 70%</b><span>del fabbisogno prodotto da te</span></div><div class="box"><b>Chiavi in mano</b><span>dalla consulenza all'installazione</span></div><div class="box"><b>Detrazione 50%</b><span>sull'impianto, per le abitazioni</span></div></div></div>`, { testa: "Chi siamo" });

const percorso = async () => pagina(`<div class="occhiello">Il nostro metodo</div><h1 style="margin-top:1.5mm">Dalla consulenza alla posa, chiavi in mano</h1>
<p style="margin-top:3mm;color:#44506b">Ti accompagniamo in ogni fase del progetto energetico, così fai scelte consapevoli e non ti occupi di nulla.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
${[["Consulenza gratuita", "Un consulente ascolta le tue esigenze e analizza consumi e bollette."], ["Sopralluogo", "Verifichiamo tetto, esposizione al sole e spazi disponibili, senza impegno."], ["Progetto su misura", "Dimensioniamo l'impianto sui tuoi consumi, evitando soluzioni sovradimensionate."], ["Preventivo chiaro", "Costi, risparmi e tempi di rientro dell'investimento, nero su bianco."], ["Installazione", "Posa a regola d'arte con nostre squadre e componenti selezionati."], ["Pratiche e assistenza", "Documenti, collegamento alla rete, incentivi e manutenzioni programmate."]].map(([t, s], i) => `<div class="box" style="padding:4.2mm 5mm"><div class="serif" style="font-size:24pt;color:${ACC};line-height:1">${i + 1}</div><b style="font-size:calc(var(--k)*11pt);margin-top:1.5mm">${T2(t)}</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">${T2(s)}</span></div>`).join("")}</div>
<div style="margin-top:6mm">${await gal(["Firefly-impianto-fotovoltaico-abitazione-privata.-106452", "Firefly-immagine-che-descriva-come-lenergia-solare-puo-essere-utilizzata-sia-per-alimentare-la-casa"], 62, "center 55%")}</div>
<div class="nota">Il preventivo si può anche calcolare online dal sito: un'analisi dinamica degli effetti energetici, dell'efficienza economica e dei costi di installazione.</div>`, { testa: "Il metodo" });

const SCHEMA = `<svg viewBox="0 0 560 180" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">
<circle cx="50" cy="40" r="22" fill="${TEAL}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${50 + 28 * Math.cos((a * Math.PI) / 180)}" y1="${40 + 28 * Math.sin((a * Math.PI) / 180)}" x2="${50 + 36 * Math.cos((a * Math.PI) / 180)}" y2="${40 + 36 * Math.sin((a * Math.PI) / 180)}" stroke="${TEAL}" stroke-width="3"/>`).join("")}
${[["Pannelli", "producono energia", 110, "#cfe0f5"], ["Inverter", "la rende utilizzabile", 235, ACC], ["La tua casa", "consumi in tempo reale", 360, "#cfe0f5"]].map(([t, s, x, c], i) => `<g transform="translate(${x},14)"><rect width="110" height="60" rx="8" fill="${c}"/><text x="55" y="27" text-anchor="middle" font-size="12" font-weight="700" fill="${i === 1 ? "#fff" : INK}">${t}</text><text x="55" y="44" text-anchor="middle" font-size="8" fill="${i === 1 ? "#dfe9fb" : ACC}">${s}</text></g>`).join("")}
<path d="M222 44 l12 0 m-4 -4 l4 4 l-4 4 M347 44 l12 0 m-4 -4 l4 4 l-4 4" stroke="${ACC}" stroke-width="2" fill="none"/>
<path d="M290 76 l0 26 m-4 -4 l4 4 l4 -4 M418 76 l0 26 m-4 -4 l4 4 l4 -4" stroke="${ACC}" stroke-width="2" fill="none"/>
<g transform="translate(235,106)"><rect width="110" height="52" rx="8" fill="${TEAL}"/><text x="55" y="24" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Batteria</text><text x="55" y="40" text-anchor="middle" font-size="8" fill="${INK}">accumula per la sera</text></g>
<g transform="translate(360,106)"><rect width="110" height="52" rx="8" fill="#cfe0f5"/><text x="55" y="24" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Rete</text><text x="55" y="40" text-anchor="middle" font-size="8" fill="${ACC}">immetti il surplus</text></g></svg>`;
const funziona = async () => pagina(`<div class="occhiello">Come funziona</div><h1 style="margin-top:1.5mm">Il sole che lavora per te</h1>
<p style="margin-top:3mm;color:#44506b">Un impianto fotovoltaico trasforma la luce del sole in elettricità. L'inverter la rende utilizzabile in casa; quella che non consumi puoi accumularla in batteria o immetterla in rete.</p>
<div style="margin-top:5mm;background:${CHIARO};border-radius:2mm;padding:4mm">${SCHEMA}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:2mm"><div><div class="sez">Cosa ottieni</div>${lista(["Bollette più leggere: consumi prima l'energia che produci", "Più autonomia dalla rete, anche la sera con la batteria", "Un impianto che dura oltre 25 anni", "Più valore alla tua casa o alla tua azienda"])}</div>
<div><div class="sez">Per chi</div>${lista(["Famiglie che vogliono ridurre la spesa di luce e gas", "Aziende che consumano di giorno", "Chi vuole scaldare e raffrescare con energia propria (pompa di calore)", "Chi vuole anche coprire e produrre: la pergola fotovoltaica"])}</div></div>
${await gal(["Firefly-abitazione-privata-con-pannelli-solari-sul-tetto-56341", "Pannelli_Fotovoltaici_1200x1200px"], 66, "center 50%")}`, { testa: "Come funziona" });

const pacchetti = async () => pagina(`<div class="occhiello">Le soluzioni</div><h1 style="margin-top:1.5mm">Quattro pacchetti, una strada</h1>
<p style="margin-top:3mm;color:#44506b">Parti da quello che ti serve oggi: ogni pacchetto si può ampliare in seguito.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
${(await Promise.all([["Pacchetto_Base", "01 · Base", "Un inizio smart per l'energia pulita", ["Pannelli fotovoltaici", "Inverter"]], ["Pacchetto_Plus", "02 · Plus", "Più autonomia energetica", ["Pannelli fotovoltaici", "Inverter", "Batteria"]], ["Pacchetto_Premium", "03 · Premium", "Comfort tutto l'anno", ["Pannelli fotovoltaici", "Inverter", "Batteria", "Condizionatore"]], ["Pacchetto_Platinum", "04 · Platinum", "Comfort tutto l'anno, anche il riscaldamento", ["Pannelli, inverter, batteria", "Condizionatore", "Pompa di calore"]]].map(async ([f, n, s, l]) => `<div><div class="gal">${await foto(f as string, 44, "center 50%")}</div><b style="display:block;margin-top:2mm;font-size:calc(var(--k)*12pt);color:${INK}">${n}</b><div style="font-size:calc(var(--k)*8.6pt);color:${ACC};font-weight:700;margin-top:.4mm">${s}</div><div style="font-size:calc(var(--k)*9pt);margin-top:1.2mm;color:#44506b">${(l as string[]).join(" · ")}</div></div>`))).join("")}</div>
<table class="tb" style="margin-top:6mm"><tr><th>Componente</th><th>Base</th><th>Plus</th><th>Premium</th><th>Platinum</th></tr>
<tr><td>Pannelli fotovoltaici</td><td>●</td><td>●</td><td>●</td><td>●</td></tr><tr><td>Inverter</td><td>●</td><td>●</td><td>●</td><td>●</td></tr><tr><td>Batteria di accumulo</td><td>—</td><td>●</td><td>●</td><td>●</td></tr><tr><td>Climatizzatore</td><td>—</td><td>—</td><td>●</td><td>●</td></tr><tr><td>Pompa di calore</td><td>—</td><td>—</td><td>—</td><td>●</td></tr></table>
<div class="nota">La potenza dell'impianto e la capacità della batteria si dimensionano sui tuoi consumi, con il sopralluogo gratuito.</div>`, { testa: "Pacchetti" });

const pannelli = async () => pagina(`<div class="occhiello">Pannelli fotovoltaici</div><h1 style="margin-top:1.5mm">Pannelli Solaris 435-460 W</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${ACC};margin-top:1mm">Il meglio della tecnologia solare, per rendimento e durata</div>
<div style="display:grid;grid-template-columns:62mm 1fr;gap:7mm;margin-top:4mm"><div style="background:#f3f6fb;border-radius:2mm;padding:3mm">${await foto("pannello-total-black", 100, "center")}</div>
<div><p style="color:#2f3f6a;font-weight:600">Pensati per rispondere alle esigenze energetiche di privati e aziende.</p><p style="margin-top:2mm;color:#44506b">Grazie alla tecnologia Half Cell producono di più anche con ombra parziale o poca luce, e sono perfetti per massimizzare l'autoproduzione in ogni stagione. Struttura robusta e materiali di qualità assicurano lunga durata anche con il maltempo.</p>
<table class="dt" style="margin-top:3mm"><tr><td>Potenza</td><td>435 – 460 W</td></tr><tr><td>Tecnologia</td><td>Celle dimezzate (Half Cell)</td></tr><tr><td>Finitura</td><td>Total black disponibile</td></tr><tr><td>Resa</td><td>Alta anche con luce scarsa</td></tr><tr><td>Bolletta</td><td>Fino al 70% in meno</td></tr></table></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Perché sceglierli</div>${lista(["Alta potenza: meno pannelli per la stessa produzione", "Celle dimezzate: meno perdite interne e più resa con poca luce", "Robusti e duraturi, anche in condizioni difficili", "Produzione sostenibile: meno costi, meno emissioni"])}</div>
<div><div class="sez">Come li posiamo</div>${lista(["Sulla falda migliore del tuo tetto, secondo orientamento e inclinazione", "Distanza dai bordi e dagli ostacoli rispettata", "Anche con inclinazione e strutture su misura, per tetti piani o a falde"])}</div></div>
${await gal(["Firefly-immagine-che-descriva-come-lenergia-solare-puo-essere-utilizzata-sia-per-alimentare-la-casa", "colse-up-solar-panels-on-sunset-min_11zon-2048x1365-1"], 60, "center 50%")}`, { testa: "Pannelli" });

const INVERTER_SVG = `<svg viewBox="0 0 220 260" width="100%" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="20" width="160" height="210" rx="18" fill="#fff" stroke="#d3dcee" stroke-width="3"/><rect x="40" y="30" width="140" height="190" rx="12" fill="#f4f7fc"/><circle cx="110" cy="80" r="16" fill="none" stroke="${ACC}" stroke-width="3"/><path d="M104 80 l4 5 l9 -10" stroke="${TEAL_SCURO}" stroke-width="3" fill="none"/><path d="M70 160 q40 22 80 0" stroke="${ACC}" stroke-width="4" fill="none" stroke-linecap="round"/><text x="110" y="124" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}" letter-spacing="3">SOLARIS</text></svg>`;
const inverter = async () => pagina(`<div class="occhiello">Inverter</div><h1 style="margin-top:1.5mm">Il cervello dell'impianto</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${ACC};margin-top:1mm">Massima efficienza e controllo intelligente</div>
<div style="display:grid;grid-template-columns:64mm 1fr;gap:7mm;margin-top:4mm"><div style="background:#eef3fb;border-radius:2mm;padding:6mm">${INVERTER_SVG}</div>
<div><p style="color:#2f3f6a;font-weight:600">L'inverter ibrido Solaris converte l'energia dei pannelli e gestisce in modo intelligente quella prodotta, consumata, accumulata e venduta.</p><p style="margin-top:2mm;color:#44506b">Si adatta in modo dinamico alle condizioni di luce, parte anche con tensioni di ingresso molto basse e resiste agli agenti atmosferici: ideale per ogni impianto, residenziale o aziendale.</p>
<table class="dt" style="margin-top:3mm"><tr><td>Tipo</td><td>Ibrido, per batteria</td></tr><tr><td>Versioni</td><td>Monofase e trifase</td></tr><tr><td>Taglie</td><td>Da 5 a 20 kW</td></tr><tr><td>Efficienza massima</td><td>Fino al 97,6%</td></tr><tr><td>Avvio</td><td>Tensione ultra-bassa</td></tr></table></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Perché sceglierlo</div>${lista(["Efficienza elevata: ogni raggio di sole è sfruttato", "Funziona a lungo, anche con poca luce", "Predisposto per la batteria di accumulo", "Protetto dagli agenti atmosferici"])}</div>
<div><div class="sez">EMS intelligente</div>${lista(["Gestione dell'energia in tempo reale", "Monitoraggio costante di produzione e consumi", "Si può controllare e aggiornare da remoto", "Taglia i costi e aumenta il ritorno dell'investimento"])}</div></div>
`, { testa: "Inverter" });

const BAT_SVG = `<svg viewBox="0 0 220 260" width="100%" xmlns="http://www.w3.org/2000/svg">${[0, 1, 2, 3].map((i) => `<g transform="translate(60,${14 + i * 58})"><rect width="100" height="52" rx="6" fill="#fff" stroke="#c9d5ec" stroke-width="2.5"/><rect x="6" y="6" width="88" height="40" rx="4" fill="#f4f7fc"/><rect x="12" y="20" width="${i === 0 ? 76 : 76}" height="8" rx="4" fill="${i < 3 ? TEAL : "#dfe6f4"}"/></g>`).join("")}<text x="110" y="256" text-anchor="middle" font-size="10" fill="${ACC}">si aggiungono moduli nel tempo</text></svg>`;
const batterie = async () => pagina(`<div class="occhiello">Accumulo</div><h1 style="margin-top:1.5mm">Il sole anche di sera</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${ACC};margin-top:1mm">Batterie modulari per casa e azienda</div>
<div style="display:grid;grid-template-columns:64mm 1fr;gap:7mm;margin-top:4mm"><div style="background:#eef3fb;border-radius:2mm;padding:6mm">${BAT_SVG}</div>
<div><p style="color:#2f3f6a;font-weight:600">Immagazzina l'energia prodotta di giorno per usarla di notte o nei giorni meno soleggiati.</p><p style="margin-top:2mm;color:#44506b">Con una soluzione di accumulo la tua casa o la tua azienda diventa più indipendente dalla rete. Le batterie sono modulari: si parte dalla capacità che serve e si aggiungono moduli quando i consumi crescono.</p>
<table class="dt" style="margin-top:3mm"><tr><td>Moduli da</td><td>2,76 kWh e 5,12 kWh</td></tr><tr><td>Capacità</td><td>Espandibile con più moduli</td></tr><tr><td>Gestione</td><td>Controller BMS dedicato</td></tr><tr><td>Garanzia</td><td>10 anni</td></tr><tr><td>Cicli di carica</td><td>Fino a 10.000</td></tr></table></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Perché aggiungerla</div>${lista(["Usi più energia prodotta da te e meno dalla rete", "Hai corrente anche dopo il tramonto", "Più indipendenza dai rincari in bolletta", "Rende il tuo impianto pronto per auto elettrica e pompa di calore"])}</div>
<div><div class="sez">Come si sceglie</div>${lista(["Capacità in base ai consumi serali e notturni", "Inverter e batteria vengono abbinati dai nostri tecnici", "Si può installare insieme all'impianto o aggiungere dopo", "Una sola gestione da app per tutto il sistema"])}</div></div>
<div class="nota">I dati tecnici dettagliati di ogni modello sono nella scheda del prodotto dell'offerta.</div>
${await gal(["Firefly-impianto-fotovoltaico-abitazione-privata.-106452", "colse-up-solar-panels-on-sunset-min_11zon-2048x1365-1"], 62, "center 55%")}`, { testa: "Accumulo" });

const pergola = async () => pagina(`<div class="occhiello">Pergola fotovoltaica</div><h1 style="margin-top:1.5mm">Copre, ombreggia e produce</h1>
<p style="margin-top:3mm;color:#44506b">Una nuova generazione di coperture solari: estetica, sostenibilità ed efficienza in un'unica struttura. I pannelli integrati proteggono dal sole e trasformano la luce in energia pulita.</p>
<div class="gal" style="grid-template-columns:2fr 1fr 1fr;margin-top:4mm">${await foto("Pergola_Fotovoltaica_Solaris_2", 62, "center 50%")}${await foto("Pergola_Fotovoltaica_Solaris_3", 62, "center 50%")}${await foto("Pergola_Fotovoltaica_Solaris_11", 62, "center 50%")}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Configurazioni</div>${lista(["<b>Autoportante:</b> quattro pilastri, per giardini, terrazze e parcheggi", "<b>A parete:</b> si integra con l'edificio esistente", "Design classico ed elegante, per la migliore captazione dell'energia solare"])}<div class="sez">Finiture</div>${lista(["Colore standard o finiture RAL, ruvide e opache"])}</div>
<div><div class="sez">Tecnologia</div>${lista(["Pannelli in vetro solare di ultima generazione", "Struttura elegante e resistente in alluminio", "Gestione degli inverter per la migliore resa", "Protezione dagli agenti atmosferici, senza sigillare la struttura"])}</div></div>
<div class="sez">Test e certificazioni</div><div class="cifre"><div class="box"><b>Classe 6</b><span>resistenza al vento, fino a 101 km/h</span></div><div class="box"><b>210 l/m²·h</b><span>impermeabilità all'acqua</span></div><div class="box"><b>183,5 kg/m²</b><span>resistenza al carico di neve</span></div></div>
<p class="nota">Leghe di alluminio estruso con trattamento termico, secondo la norma UNE EN 12020-1; superfici conformi agli standard Qualanod, Qualideco e Qualicoat.</p>
${await gal(["restaurante_patio_1", "EXTERIOR-JARDIN.2", "Pergola_Fotovoltaica_Solaris_5"], 40, "center 50%")}`, { testa: "Pergola fotovoltaica" });

const pompe = async () => pagina(`<div class="occhiello">Pompe di calore</div><h1 style="margin-top:1.5mm">Efficienza e comfort in ogni stagione</h1>
<p style="margin-top:3mm;color:#44506b">Producono calore in inverno e fresco in estate sfruttando risorse naturali, con un consumo energetico molto più basso dei sistemi a gas o elettrici tradizionali. Abbinate al fotovoltaico, riscaldano con il sole.</p>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:4mm"><div style="background:#f3f6fb;border-radius:1.8mm;padding:3mm">${await foto("mhpp9rp24st", 54, "center")}</div><div style="background:#f3f6fb;border-radius:1.8mm;padding:3mm">${await foto("mhpa22rp24p3st", 54, "center")}</div>${await foto("POMPA-CALORE-CLIMA", 60, "center 50%")}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Le versioni</div>${lista(["<b>Monoventola</b> da 6 a 16 kW, monofase e trifase", "<b>Doppia ventola</b> da 22 e 30 kW trifase, per grandi ambienti", "<b>Ibride</b>, abbinate a una caldaia a condensazione", "<b>Bollitori e puffer</b> per l'acqua calda sanitaria e l'accumulo tecnico"])}</div>
<div><div class="sez">A cosa servono</div>${lista(["Riscaldamento invernale efficiente", "Raffrescamento estivo confortevole", "Acqua calda sanitaria tutto l'anno", "Rinnovabili: aria, acqua e terreno, meno CO₂"])}</div></div>
<div class="sez">Tecnologia</div>${lista(["Alto coefficiente di prestazione (COP): rendimento elevato e consumi ridotti", "Compressori a inverter e sistemi intelligenti che regolano da soli la potenza", "Materiali di qualità e trattamenti anticorrosione, per durare anche col freddo"])}
<div class="box" style="margin-top:5mm"><b>Finanziamento EcoComfort</b><span>Per le pompe di calore Solaris è disponibile una formula di finanziamento dedicata: chiedi al consulente.</span></div>
${await gal(["Firefly-abitazione-privata-con-pannelli-solari-sul-tetto-56341"], 56, "center 50%")}`, { testa: "Pompe di calore" });

const clima = async () => pagina(`<div class="occhiello">Climatizzatori</div><h1 style="margin-top:1.5mm">Solaris Airtech: il comfort alimentato dal sole</h1>
<p style="margin-top:3mm;color:#44506b">Climatizzatori di ultima generazione, selezionati per efficienza, innovazione e comfort, che si integrano con l'impianto fotovoltaico per raffrescare e riscaldare con energia propria.</p>
<div class="gal" style="grid-template-columns:3fr 2fr;margin-top:4mm">${await foto("clima-airtech", 64, "center 40%")}${await foto("clima-interno", 64, "center 50%")}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Smart</div>${lista(["Controllo da smartphone, ovunque tu sia: modalità, temperatura, ventilazione e timer", "Comandi vocali con i principali assistenti: accendi e regola senza telecomando", "Timer giornalieri e settimanali"])}<div class="sez">Flusso d'aria</div>${lista(["Flusso ideale in base alla modalità o all'attività in ambiente", "Direzione dell'aria scelta dal telecomando"])}</div>
<div><div class="sez">Aria più sana</div>${lista(["Purificazione dell'aria con ioni positivi e negativi: inibisce la proliferazione di virus e batteri", "Evaporatore e condensatore con rivestimento idrofilo che trattiene microrganismi e polvere", "Funzione Self-Clean: il climatizzatore si pulisce da solo, dal telecomando"])}</div></div>
<div class="box" style="margin-top:5mm"><b>Perché sceglierli</b><span>Innovazione, efficienza energetica e comfort: controllo smart, purificazione avanzata e manutenzione automatica per un'esperienza su misura. Con il fotovoltaico, climatizzi tutto l'anno senza compromessi.</span></div>`, { testa: "Climatizzatori" });

const incentivi = async () => pagina(`<div class="occhiello">Incentivi</div><h1 style="margin-top:1.5mm">Il risparmio comincia dal giorno uno</h1>
<p style="margin-top:3mm;color:#44506b">Ti seguiamo nelle pratiche per ottenere gli incentivi disponibili, così l'investimento rientra più in fretta.</p>
<div class="sez">Detrazione fiscale</div><p style="color:#44506b">Per l'impianto fotovoltaico sulle abitazioni è prevista una detrazione del 50% dell'importo, recuperata in più anni in dichiarazione dei redditi.</p>
<div class="sez">Conto Termico 3.0</div><p style="color:#44506b">Lo strumento gestito dal GSE per riqualificare gli edifici: a differenza delle detrazioni, è un contributo diretto con bonifico bancario, in un'unica soluzione per importi fino a 15.000 euro, in genere entro 60-90 giorni dall'approvazione della domanda. Per i privati riguarda la sostituzione di un impianto di riscaldamento esistente.</p>
<table class="tb" style="margin-top:3mm"><tr><th>Chi</th><th>Cosa si incentiva</th></tr>
<tr><td>Proprietari, inquilini, comodatari (residenziale)</td><td>Sostituzione degli impianti esistenti con pompe di calore, condizionatori o solare termico</td></tr>
<tr><td>Condomini (tramite l'amministratore)</td><td>Sostituzione di impianti centralizzati per la climatizzazione invernale</td></tr>
<tr><td>Imprese e partite IVA</td><td>Sostituzione di impianti su edifici strumentali: uffici, capannoni, alberghi</td></tr>
<tr><td>Pubblica amministrazione</td><td>Oltre agli impianti, anche infissi e cappotti termici</td></tr></table>
<p class="nota">L'edificio deve essere esistente e accatastato, con un impianto di riscaldamento funzionante o riattivabile. Condizioni e requisiti vanno verificati caso per caso con il consulente.</p>
${await gal(["Firefly-coppia-con-salvadanaio.-sullo-sfondo-una-casa-con-pannelli-fotovoltaici-sul-tetto-98884", "Firefly-impianto-fotovoltaico-abitazione-privata.-106452"], 56, "center 50%")}`, { testa: "Incentivi" });

const cer = async () => pagina(`<div class="occhiello">Comunità energetiche</div><h1 style="margin-top:1.5mm">Entra nella rivoluzione energetica</h1>
<p style="margin-top:3mm;color:#44506b">Le Comunità Energetiche Rinnovabili (CER) promuovono un futuro più verde e offrono un'opportunità concreta: risparmiare in bolletta e creare benefici economici per l'intera comunità. Solaris rende l'accesso semplice, vantaggioso e flessibile.</p>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:4mm">${await foto("Firefly-abitazione-privata-con-pannelli-solari-sul-tetto-56341", 84, "center 50%")}${await foto("Firefly-immagine-che-descriva-come-lenergia-solare-puo-essere-utilizzata-sia-per-alimentare-la-casa", 84, "center 55%")}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Chi può partecipare</div>${lista(["Produttori, consumatori o entrambi", "Famiglie, imprese ed enti del territorio", "Anche chi non ha un impianto proprio"])}</div>
<div><div class="sez">I vantaggi</div>${lista(["Incentivi economici sull'energia condivisa", "Meno costi in bolletta per i membri", "Energia pulita prodotta e consumata localmente"])}</div></div>
<div class="box" style="margin-top:5mm"><b>Consulenza senza impegno</b><span>Un nostro consulente ti spiega come funziona e verifica se la tua zona può partecipare a una comunità energetica.</span></div>`, { testa: "CER" });

const noleggio = async () => pagina(`<div class="foto" style="height:104mm;background-image:url(${await img("Immagine_Evidenza_Noleggio", 1800)});background-position:center 40%"></div>
<div style="position:absolute;left:0;right:0;top:114mm"><div class="occhiello">Noleggio operativo</div><h1 style="margin-top:1.5mm">Produci, risparmia e guadagni, senza investimento iniziale</h1>
<p style="margin-top:3mm;color:#44506b">Con il noleggio operativo di Solaris ottieni un impianto fotovoltaico ad alta efficienza senza il grande esborso iniziale, e inizi subito a risparmiare grazie all'energia solare.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Come funziona</div>${lista(["<b>Zero anticipo:</b> partecipi senza costi iniziali, con rate accessibili", "<b>Meno bolletta:</b> autoproduci fino al 70% del tuo fabbisogno", "<b>Riscatto dopo 10 anni:</b> l'impianto diventa tuo e produce per oltre 25 anni"])}</div>
<div><div class="sez">Guadagni sul surplus</div>${lista(["L'energia in eccesso è immessa in rete e valorizzata dal GSE", "Ogni kWh in più è una fonte di risparmio", "Un ritorno economico che cresce nel tempo"])}</div></div>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:3mm">${await foto("Firefly-coppia-con-salvadanaio.-sullo-sfondo-una-casa-con-pannelli-fotovoltaici-sul-tetto-98884", 50, "center 40%")}${await foto("Firefly-impianto-fotovoltaico-abitazione-privata.-106452", 50, "center 55%")}</div>
<div class="nota">Per privati e imprese. Le condizioni di noleggio si definiscono con il consulente.</div></div>`, { testa: "Noleggio" });

const consulenza = async () => pagina(`<div class="occhiello">La consulenza</div><h1 style="margin-top:1.5mm">Ottieni il massimo dal tuo investimento</h1>
<p style="margin-top:3mm;color:#44506b">Ogni casa e ogni famiglia hanno esigenze diverse: per questo con Solaris il primo passo è una consulenza gratuita con un esperto.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
${[["Ottimizzi l'investimento", "Evitiamo soluzioni sovradimensionate o poco efficienti per la tua realtà."], ["Hai un quadro chiaro", "Costi, risparmi e tempi di rientro, spiegati con trasparenza."], ["Più autoconsumo", "Soluzioni pensate per ridurre l'impatto ambientale e usare più energia prodotta da te."], ["Un partner affidabile", "Ci occupiamo noi di ogni dettaglio, dal progetto al collegamento."]].map(([t, s]) => box(t, s, "padding:4.5mm 5mm")).join("")}</div>
<div class="sez">Il sopralluogo gratuito</div><p style="color:#44506b">Il nostro team valuta le caratteristiche della tua abitazione, l'esposizione al sole e il tuo fabbisogno energetico. Ogni impianto è progettato considerando:</p>
${lista(["Esposizione e orientamento del tetto", "Dimensioni e spazi disponibili", "Consumi energetici della famiglia o dell'azienda", "Eventuali integrazioni: batterie di accumulo o pompe di calore"])}
<div class="sez">Dopo l'installazione</div><p style="color:#44506b">La nostra consulenza non si ferma alla posa: supporto costante, manutenzioni programmate e un servizio clienti sempre disponibile.</p>
<div style="margin-top:5mm">${await gal(["Firefly-agente-commerciale-di-impianti-fotovoltaici-98748", "Mascotte_Solaris_2"], 56, "center 30%")}</div>`, { testa: "Consulenza" });

async function glossario() {
  const g: [string, string][] = [["Fotovoltaico", "Tecnologia che trasforma la luce del sole in elettricità."], ["kWp", "Potenza massima dell'impianto in condizioni ideali di sole."], ["kWh", "Energia: un kilowatt usato per un'ora. È ciò che trovi in bolletta."], ["Autoconsumo", "La parte dell'energia prodotta che usi direttamente in casa."], ["Inverter", "Dispositivo che rende utilizzabile l'energia dei pannelli."], ["Batteria di accumulo", "Immagazzina l'energia in più per usarla la sera o di notte."], ["Half Cell", "Celle dimezzate: meno perdite e più resa con poca luce."], ["Scambio sul posto / vendita", "Il surplus immesso in rete viene valorizzato dal gestore."], ["Pompa di calore", "Macchina che scalda e raffresca sfruttando il calore dell'aria."], ["COP", "Quanto calore rende una pompa per ogni unità di energia consumata."], ["CER", "Comunità energetica rinnovabile: condividere energia pulita sul territorio."], ["Conto Termico", "Contributo diretto del GSE per la riqualificazione energetica."]];
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole dell'energia</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${g.map(([t, s]) => `<div class="box"><b>${T2(t)}</b><span>${T2(s)}</span></div>`).join("")}</div><div style="margin-top:6mm">${await gal(["Firefly-impianto-fotovoltaico-abitazione-privata.-106452", "colse-up-solar-panels-on-sunset-min_11zon-2048x1365-1"], 60, "center 50%")}</div>`, { testa: "Glossario" });
}

const retro = async () => pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("Firefly-immagine-che-descriva-come-lenergia-solare-puo-essere-utilizzata-sia-per-alimentare-la-casa", 2000)});background-position:center 50%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(20,34,79,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:130mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">Inizia a produrre la tua energia</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.92;line-height:1.55">Richiedi la consulenza gratuita: un nostro consulente ascolta le tue esigenze, verifica il tetto e ti propone la soluzione su misura, con un preventivo senza impegno.</p>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.95">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 19887497 · info@solarisfotovoltaico.com</p>
<div style="display:inline-block;margin-top:6mm;background:${TEAL};color:${INK};font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.solarisfotovoltaico.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.62">Solaris Fotovoltaico è un marchio di P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo Solaris, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });

async function main() {
  LOGO = await logoUri();
  const html: string[] = [await copertina(), await manifesto(), await percorso(), await funziona(), await pacchetti(), await pannelli(), await inverter(), await batterie(), await pergola(), await pompe(), await clima(), await incentivi(), await cer(), await noleggio(), await consulenza(), await glossario(), await retro()];
  if (numero !== PAGINE_ATTESE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_ATTESE}`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo Solaris</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  const note: string[] = await page.evaluate(`(() => { const n = [];
    document.querySelectorAll(".pag").forEach((pg, i) => { if (pg.classList.contains("vivo")) return; const c = pg.querySelector(".corpo"); const troppo = () => c.scrollHeight > c.clientHeight + 1; let k = 1.3; pg.style.setProperty("--k", "1.3");
      while (troppo() && k > 0.7) { k = Math.round((k - 0.02) * 100) / 100; pg.style.setProperty("--k", String(k)); }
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
