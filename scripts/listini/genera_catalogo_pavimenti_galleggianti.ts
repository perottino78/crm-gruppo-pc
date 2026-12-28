// Genera il «Catalogo pavimenti galleggianti P&C» unico (Ugo 28/12/2026: catalogo dei pavimenti esterni galleggianti, in Outdoor › Pavimenti).
// Dati dal listino e dalla scheda tecnica P&C del gres da 20 mm antiscivolo (nove collezioni, formati, colori, pezzi speciali, piedini).
// Il produttore non è mai nominato. Nessun prezzo. Foto delle collezioni in public/immagini/pavimenti-galleggianti/ (le stesse del listino).
// Uso: npx tsx scripts/listini/genera_catalogo_pavimenti_galleggianti.ts  (serve Playwright, pdftoppm, sharp).
// Esce in public/cataloghi/catalogo-pavimenti-galleggianti/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-pavimenti-galleggianti";
const FILE = `/cataloghi/${SLUG}/Catalogo-pavimenti-galleggianti-PC.pdf`;
const PAGINE_ATTESE = 20;
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INK = "#1f2a33", CREMA = "#faf6ee", ACC = "#3d4f5f";
const D = "immagini/pavimenti-galleggianti";
const T = (t?: string) => esc(t ?? "");

const cache = new Map<string, string>();
async function img(id: string, lato = 1400): Promise<string> {
  const k = `${id}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", D, `${id}.jpg`)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" })
    .jpeg({ quality: 74, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo pavimenti galleggianti P&amp;C · <b>${o.testa}</b></span></div>` : "";
  const piede = o.senzaPiede ? "" : `<div class="foot"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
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
.foot b { color: ${ARANCIO_SCURO}; font-size: 9pt }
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
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #ece7dc } .dt td:first-child { color: #6a7076; width: 46% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*8.8pt); padding: calc(var(--k)*1.9mm) 2.4mm; border-bottom: .3mm solid #ece7dc; vertical-align: top } .tb tr:nth-child(even) td { background: ${CREMA} } .tb td:first-child { font-weight: 600; color: ${INK} }
.gal { display: grid; gap: 3mm } .gal .im { border-radius: 1.8mm; background: #f1efea center 50%/cover no-repeat }
.cifre { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm } .cifre .box { text-align: center } .cifre .box b { font-size: calc(var(--k)*15pt); color: ${ARANCIO_SCURO}; margin-bottom: 1mm } .cifre .box span { font-size: calc(var(--k)*8pt) }
.sw { display: flex; flex-wrap: wrap; gap: 2.4mm } .sw div { width: 27mm; font-size: calc(var(--k)*8pt); color: #4a4f55; line-height: 1.25 } .sw i { display: block; height: 11mm; border-radius: 1.6mm; border: .25mm solid rgba(0,0,0,.14); margin-bottom: 1mm }`;

const foto = async (id: string, h: number, pos = "center 50%") =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(id, 900)});background-position:${pos}"></div>`;

// ---------- contenuti ----------
interface Coll { id: string; nome: string; foto: string; effetto: string; claim: string; racconto: string; punti: string[]; formati: string[]; colori: [string, string][]; speciali: string; pos?: string }
const COLL: Coll[] = [
  { id: "blanco", nome: "Blanco", foto: "blanco", effetto: "Pietra chiara", claim: "La pietra chiara che illumina la terrazza",
    racconto: "Una superficie dal tono pietra morbido e luminoso, con venature appena accennate: riflette la luce del giorno senza abbagliare e fa sembrare più grande ogni terrazza.",
    punti: ["Un solo formato grande 90×90 cm, con poche fughe", "Quattro tonalità, dal bianco all'almond fino al grigio", "Pezzi speciali (square border) in tutti e quattro i colori"],
    formati: ["90×90"], colori: [["Almond", "#d9c9b3"], ["Beige", "#d6c6ac"], ["Grigio", "#a9a8a5"], ["Bianco", "#eceae5"]], speciali: "Square border 90×90", pos: "center 35%" },
  { id: "cocoon", nome: "Cocoon", foto: "cocoon", effetto: "Cemento caldo", claim: "Toni terra, avvolgenti come un abbraccio",
    racconto: "Il beige sabbioso e il terracotta danno al pavimento un carattere caldo e mediterraneo: sta bene con il legno, con le piante e con gli arredi in tessuto.",
    punti: ["Due formati: 90×90 e 60×60 cm", "Due tonalità: beige e terracotta", "Square border e gradone nelle stesse tonalità"],
    formati: ["90×90", "60×60"], colori: [["Beige", "#d4c3a7"], ["Terracotta", "#b9694b"]], speciali: "Square border 90×90 e 60×60 · gradone 33×60", pos: "center 60%" },
  { id: "couture", nome: "Couture", foto: "couture", effetto: "Pietra grigio-beige", claim: "Eleganza sobria per i dehors più curati",
    racconto: "Una pietra dal grigio-beige raffinato, regolare e sofisticata, pensata per i dehors e per le terrazze che si affacciano su interni importanti: l'interno e l'esterno sembrano un unico ambiente.",
    punti: ["Due formati: 90×90 e 60×60 cm", "Almond e beige, tonalità neutre e luminose", "Gradone e square border per rifinire scale e bordi"],
    formati: ["90×90", "60×60"], colori: [["Almond", "#d9c9b3"], ["Beige", "#d3c3aa"]], speciali: "Square border 90×90 e 60×60 · gradone 33×60", pos: "center 55%" },
  { id: "dama", nome: "Dama", foto: "dama", effetto: "Legno chiaro", claim: "Il calore del legno, la resistenza del gres",
    racconto: "Doghe lunghe 30×120 cm con venatura di legno chiaro: l'aspetto di un parquet da giardino, ma senza la manutenzione del legno vero e con la resistenza del gres porcellanato.",
    punti: ["Formato a doga 30×120 cm", "Tre tonalità: beige, miele, nocciola", "Gradone 30×120 nelle tre tonalità"],
    formati: ["30×120"], colori: [["Beige", "#d9c7a3"], ["Miele", "#c79d63"], ["Nocciola", "#a57c52"]], speciali: "Gradone 30×120", pos: "center 40%" },
  { id: "gea", nome: "Gea", foto: "gea", effetto: "Pietra", claim: "La collezione più completa, anche per la piscina",
    racconto: "Una pietra naturale in quattro tonalità neutre, con la gamma più ricca di pezzi speciali: oltre a square border e gradone, anche il bordo e la griglia per la piscina nello stesso colore del pavimento.",
    punti: ["Due formati: 90×90 e 60×60 cm", "Quattro tonalità: argento, avorio, grigio, sabbia", "Bordo piscina 30×60 e griglia piscina 20×60 nelle quattro tonalità"],
    formati: ["90×90", "60×60"], colori: [["Argento", "#c3c2bf"], ["Avorio", "#e7decb"], ["Grigio", "#a9a8a6"], ["Sabbia", "#d1bf9c"]], speciali: "Square border · gradone 33×60 · bordo piscina 30×60 · griglia piscina 20×60", pos: "center 45%" },
  { id: "maxxi", nome: "Maxxi", foto: "maxxi", effetto: "Pietra scura", claim: "Carattere deciso, tonalità profonde",
    racconto: "Toni grigi profondi, dall'argento al grigio scuro: un pavimento di forte personalità, che incornicia le terrazze moderne e fa risaltare arredi chiari e vegetazione.",
    punti: ["Formato 60×60 cm", "Tre tonalità: argento, grigio, grigio scuro", "Square border in tutte e tre le tonalità"],
    formati: ["60×60"], colori: [["Argento", "#c3c2bf"], ["Grigio", "#a5a5a3"], ["Grigio scuro", "#6a6b6d"]], speciali: "Square border 60×60", pos: "center 50%" },
  { id: "party", nome: "Party", foto: "party", effetto: "Cemento", claim: "L'effetto cemento, pronto per vivere all'aperto",
    racconto: "Un grigio materico che richiama il cemento levigato, in due tonalità: lo scenario perfetto per terrazze contemporanee dove la protagonista è la vita all'aperto.",
    punti: ["Due formati: 90×90 e 60×60 cm", "Due tonalità: grigio e grigio scuro", "Square border e gradone nelle stesse tonalità"],
    formati: ["90×90", "60×60"], colori: [["Grigio", "#a9a9a7"], ["Grigio scuro", "#6d6e70"]], speciali: "Square border 90×90 e 60×60 · gradone 33×60", pos: "center 50%" },
  { id: "vis", nome: "Vis", foto: "vis", effetto: "Pietra", claim: "Otto sfumature per scegliere con precisione",
    racconto: "La tavolozza più ampia: otto tonalità di pietra, dal bianco al piombo, per abbinare il pavimento alla facciata, alle ringhiere e agli arredi con la massima precisione.",
    punti: ["Formato grande 90×90 cm", "Otto tonalità: almond, biscuit, bone, middle grey, piombo, phard, taupe, bianco", "Square border in tutte le otto tonalità"],
    formati: ["90×90"], colori: [["Almond", "#d9c9b3"], ["Biscuit", "#d5c1a1"], ["Bone", "#e1d7c3"], ["Middle grey", "#8f8f8d"], ["Piombo", "#5f6266"], ["Phard", "#b49d86"], ["Taupe", "#a39384"], ["Bianco", "#eceae5"]], speciali: "Square border 90×90", pos: "center 50%" },
  { id: "yakisugi", nome: "Yakisugi", foto: "yakisugi", effetto: "Legno scuro", claim: "Il legno bruciato, eterno",
    racconto: "Ispirata alla tecnica giapponese del legno carbonizzato: una doga lunga 30×120 cm con venature profonde e contrasti marcati, in tre toni dal beige al nero.",
    punti: ["Formato a doga 30×120 cm", "Tre tonalità: beige, beige scuro, nero", "Gradone 30×120 nelle tre tonalità"],
    formati: ["30×120"], colori: [["Beige", "#cdb690"], ["Beige scuro", "#a88a62"], ["Nero", "#2b2a29"]], speciali: "Gradone 30×120", pos: "center 40%" },
];

const SCEGLIERE: { titolo: string; testo: string }[] = [
  { titolo: "Che aspetto vuoi?", testo: "Pietra chiara o scura (Blanco, Couture, Gea, Maxxi, Vis), cemento (Cocoon, Party) o legno (Dama, Yakisugi): nove collezioni, tutte antiscivolo." },
  { titolo: "Quanto è grande la terrazza?", testo: "I formati grandi (90×90) riducono le fughe e allargano otticamente lo spazio; il 60×60 è più versatile; le doghe 30×120 danno direzione e allungano." },
  { titolo: "C'è una piscina?", testo: "Gea è l'unica collezione con bordo e griglia per la piscina nello stesso colore del pavimento." },
  { titolo: "Ci sono scale o gradini?", testo: "Gradone e square border rifiniscono bordi e scalini con pezzi dello stesso colore, senza ritagliare le piastrelle." },
  { titolo: "Serve poter ispezionare?", testo: "Il pavimento è posato a secco: le piastrelle si sollevano e il piano sottostante, con scarichi e impianti, resta sempre raggiungibile." },
  { titolo: "Quanto pesa sul solaio?", testo: "Circa 45 kg/m² la piastrella, circa 60 kg/m² con i piedini: verifichiamo sempre la portata del solaio prima di ordinare." },
];

const copertina = async () => pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("terrazza", 1800)});background-position:center 55%"></div>
<div class="velo" style="top:0;height:70mm;background:linear-gradient(180deg,rgba(14,20,28,.7),rgba(14,20,28,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.94),rgba(12,18,24,.55) 55%,rgba(12,18,24,0))"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Outdoor · Pavimenti</div>
<div style="font-size:48pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">Pavimenti<br>galleggianti</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">Gres porcellanato da 20 mm antiscivolo, posato a secco su piedini regolabili.</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });

const manifesto = async () => pagina(`
<div class="foto" style="height:122mm;background-image:url(${await img("couture", 1800)});background-position:center 55%"></div>
<div style="position:absolute;left:0;right:0;top:132mm"><div class="occhiello">Il manifesto</div>
<h1 style="margin-top:1.5mm;font-size:calc(var(--k)*30pt)">Una terrazza nuova,<br>senza demolire niente</h1>
<p class="serif" style="font-size:calc(var(--k)*15.5pt);font-style:italic;line-height:1.4;margin-top:5mm;color:#3a3f45">Il pavimento galleggiante si appoggia sul piano esistente: niente colla, niente massetto, niente demolizioni. Le piastrelle poggiano su piedini regolabili che livellano ogni dislivello e lasciano scorrere l'acqua sotto, verso gli scarichi.</p>
<p style="margin-top:4mm;color:#4a4f55">Il risultato è un pavimento da esterni che dura nel tempo: gres porcellanato da 20 mm colorato in massa, antiscivolo, resistente al gelo, ai raggi del sole e ai detergenti. E se un giorno serve intervenire su un impianto o su uno scarico, basta sollevare le piastrelle: sotto è tutto raggiungibile.</p>
<div class="cifre" style="margin-top:7mm"><div class="box"><b>20 mm</b><span>di spessore, per camminare e arredare senza pensieri</span></div><div class="box"><b>R11</b><span>antiscivolo, classe B+C secondo le norme DIN</span></div><div class="box"><b>9</b><span>collezioni, con formati e colori per ogni terrazza</span></div></div></div>`, { testa: "Il manifesto" });

const scegliere = async () => pagina(`<div class="occhiello">Per orientarsi</div><h1 style="margin-top:1.5mm">Sei domande per scegliere</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:7mm">${SCEGLIERE.map((s, i) => `<div class="box" style="padding:4.5mm 5mm"><div class="serif" style="font-size:24pt;color:${ARANCIO};line-height:1">${i + 1}</div><b style="font-size:calc(var(--k)*11pt);margin-top:1.5mm">${T(s.titolo)}</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">${T(s.testo)}</span></div>`).join("")}</div>
<div class="nota" style="margin-top:6mm">Non sei sicuro? Vieni a vedere i campioni nel nostro showroom o chiedi un sopralluogo: misuriamo il tuo terrazzo, verifichiamo la portata e ti proponiamo la soluzione migliore.</div>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:6mm">${await foto("blanco", 70, "center 40%")}${await foto("dama", 70, "center 40%")}${await foto("party", 70, "center 50%")}</div>`, { testa: "Come scegliere" });

// sezione del sistema: soletta, impermeabilizzazione, piedini, piastrella
const SEZIONE = `<svg viewBox="0 0 520 250" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">
<defs><pattern id="ht" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#cfd3d6"/><line x1="0" y1="0" x2="0" y2="9" stroke="#9aa1a6" stroke-width="2"/></pattern></defs>
<rect x="10" y="190" width="500" height="44" fill="url(#ht)"/><rect x="10" y="184" width="500" height="6" fill="${ACC}"/>
${[70, 190, 310, 430].map((x) => `<g><rect x="${x - 26}" y="178" width="52" height="6" rx="2" fill="#e8e9ea" stroke="#9aa1a6"/><rect x="${x - 7}" y="118" width="14" height="60" fill="#f4f4f3" stroke="#9aa1a6"/><rect x="${x - 14}" y="108" width="28" height="10" rx="2" fill="#d8dadc" stroke="#9aa1a6"/></g>`).join("")}
${[10, 130, 250, 370].map((x) => `<rect x="${x + 2}" y="92" width="116" height="16" rx="2" fill="#d6c6ad" stroke="#a6957b"/>`).join("")}
<path d="M135 172 C 175 160, 230 176, 300 168 S 440 170 495 163" stroke="#4f8fb8" stroke-width="2.4" fill="none" stroke-dasharray="6 5"/>
<path d="M486 158 l9 5 l-10 3" stroke="#4f8fb8" stroke-width="2.4" fill="none"/>
<g font-size="11" fill="${INK}"><text x="12" y="82" font-weight="700">Piastrella in gres 20 mm</text><line x1="64" y1="86" x2="64" y2="94" stroke="${INK}"/>
<text x="318" y="82" font-weight="700">Piedino regolabile</text><line x1="332" y1="86" x2="318" y2="116" stroke="${INK}"/>
<text x="300" y="212" font-weight="700" fill="${INK}">Solaio o piano esistente</text><text x="238" y="150" fill="#2c6e98" font-weight="700">l'acqua scorre sotto, verso lo scarico</text>
<text x="14" y="232" fill="${ACC}" font-size="10">piano con impermeabilizzazione esistente</text></g></svg>`;

const sistema = async () => pagina(`<div class="occhiello">Il sistema</div><h1 style="margin-top:1.5mm">Come è fatto un pavimento galleggiante</h1>
<p style="margin-top:3mm;color:#3a3f45">Ogni piastrella poggia agli angoli su un piedino regolabile in altezza. I piedini appoggiano sul piano esistente — un solaio, un lastrico solare, un vecchio pavimento — e lo lasciano com'è. Tra la piastrella e il piano resta un'intercapedine in cui l'acqua piovana scorre libera fino agli scarichi.</p>
<div style="margin-top:4mm;background:${CREMA};border-radius:2mm;padding:4mm">${SEZIONE}</div>
<div style="display:grid;grid-template-columns:1fr 62mm;gap:6mm;margin-top:2mm"><div><div class="sez">Perché conviene</div><ul class="punti"><li>Si posa sopra il pavimento esistente: niente demolizioni né massetti</li><li>I piedini compensano i dislivelli e correggono la planarità</li><li>L'acqua non ristagna sotto la piastrella: niente macchie né efflorescenze</li><li>Piano sottostante sempre ispezionabile: si sollevano le piastrelle e si interviene</li><li>Posa a secco, senza colla: cantiere pulito e tempi rapidi</li><li>Si può smontare e rimontare, anche in un secondo momento</li></ul></div>
<div><div class="gal">${await foto("piedino", 62, "center")}</div><p class="nota" style="margin-top:1.6mm">Il piedino regolabile sotto la piastrella.</p></div></div>`, { testa: "Il sistema" });

const DATI: [string, string][] = [
  ["Materiale", "Gres porcellanato colorato in massa, rettificato"], ["Spessore", "20 mm"], ["Finitura", "Antiscivolo (AS), per esterni"], ["Norma di prodotto", "UNI EN 14411 (ISO 13006), gruppo BIa"],
  ["Antiscivolo", "R11 (DIN 51130) · classe B+C (DIN 51097)"], ["Coefficiente d'attrito dinamico", "maggiore di 0,42 (BOT 3000)"], ["Assorbimento d'acqua", "meno dello 0,1% (limite di norma 0,5%)"],
  ["Resistenza a flessione", "oltre 45 N/mm² (minimo di norma 35)"], ["Carico di rottura*", "13.000 N"], ["Abrasione profonda", "meno di 140 mm³ (limite di norma 175)"],
  ["Gelo e sbalzi termici", "Resiste al gelo e agli sbalzi di temperatura"], ["Prodotti chimici", "Detergenti domestici e additivi per piscina: classe minima B · acidi e alcali a bassa concentrazione: da LA a LC"],
  ["Resistenza alle macchie", "Classe minima 3"], ["Peso", "circa 44–46 kg/m² (circa 60 con i piedini)"],
];
const dati = () => pagina(`<div class="occhiello">Dati tecnici</div><h1 style="margin-top:1.5mm">Un gres nato per l'esterno</h1>
<p style="margin-top:3mm;color:#3a3f45">Le piastrelle sono prodotte in gres porcellanato colorato in massa: il colore attraversa tutto lo spessore, quindi un graffio o una scheggia non lasciano un fondo di tinta diversa. Lo spessore da 20 mm le rende adatte al passaggio e agli arredi pesanti.</p>
<table class="dt" style="margin-top:4mm">${DATI.map(([a, b]) => `<tr><td>${T(a)}</td><td>${T(b)}</td></tr>`).join("")}</table>
<p class="nota">* Valore riferito al formato 60×60. Valori medi dichiarati dal produttore, secondo i metodi di prova ISO 10545.</p>
<div class="cifre" style="margin-top:6mm"><div class="box"><b>R11</b><span>il livello antiscivolo adatto ad aree esterne bagnate</span></div><div class="box"><b>&lt; 0,1%</b><span>di assorbimento: l'acqua non entra, il gelo non spacca</span></div><div class="box"><b>13.000 N</b><span>di carico di rottura sul formato 60×60</span></div></div>`, { testa: "Dati tecnici" });

// formati proporzionali + piedini
const rett = (w: number, h: number, x: number, y: number, nome: string, sub: string) => {
  const s = 1.05; const W = w * s, H = h * s;
  return `<g transform="translate(${x},${y})"><rect width="${W}" height="${H}" fill="#e4d9c6" stroke="${ACC}" stroke-width="1.6"/>${[[0, 0], [W, 0], [0, H], [W, H]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${ARANCIO}" stroke="#fff" stroke-width="1.2"/>`).join("")}
<text x="${W / 2}" y="${H / 2 - 2}" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">${nome}</text><text x="${W / 2}" y="${H / 2 + 12}" text-anchor="middle" font-size="9.5" fill="#4a4f55">${sub}</text></g>`;
};
const FORMATI = `<svg viewBox="0 0 560 180" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">${rett(60, 60, 14, 50, "60×60 cm", "4 piedini")}${rett(90, 90, 140, 22, "90×90 cm", "4 piedini")}${rett(120, 30, 300, 62, "30×120 cm", "4 piedini")}</svg>`;
const formati = async () => pagina(`<div class="occhiello">Formati e piedini</div><h1 style="margin-top:1.5mm">Tre formati, quattro piedini per piastrella</h1>
<p style="margin-top:3mm;color:#3a3f45">I piedini (i cerchi arancioni) si mettono negli angoli e sono condivisi fra le piastrelle vicine. Più grande è la piastrella, meno piedini servono per ogni metro quadro.</p>
<div style="margin-top:4mm;background:${CREMA};border-radius:2mm;padding:4mm">${FORMATI}</div>
<table class="tb" style="margin-top:5mm"><tr><th>Formato</th><th>Piastrelle al m²</th><th>Piedini al m²</th><th>Collezioni</th></tr>
<tr><td>60×60 cm</td><td>circa 2,8</td><td>circa 11</td><td>Cocoon, Couture, Gea, Maxxi, Party</td></tr>
<tr><td>90×90 cm</td><td>circa 1,2</td><td>circa 5</td><td>Blanco, Cocoon, Couture, Gea, Party, Vis</td></tr>
<tr><td>30×120 cm</td><td>circa 2,8</td><td>circa 11</td><td>Dama, Yakisugi</td></tr></table>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:5mm">${await foto("gea", 52, "center 45%")}${await foto("dama", 52, "center 45%")}${await foto("vis", 52, "center 45%")}</div>
<div class="sez">Come si sceglie il formato</div><ul class="punti"><li><b>90×90:</b> poche fughe e un colpo d'occhio ampio, ideale per le terrazze grandi</li><li><b>60×60:</b> il formato più versatile, adatto a ogni dimensione e a ogni disegno</li><li><b>30×120:</b> le doghe danno direzione e movimento, e richiamano il parquet</li></ul>`, { testa: "Formati" });

async function collezione(c: Coll) {
  return pagina(`<div class="foto" style="height:112mm;background-image:url(${await img(c.foto, 1800)});background-position:${c.pos ?? "center 50%"}"></div>
<div class="velo" style="top:70mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0),rgba(31,42,51,.78))"></div>
<div style="position:absolute;left:15mm;right:15mm;top:92mm;color:#fff"><div style="font-size:8.5pt;letter-spacing:2.4px;text-transform:uppercase;font-weight:700;opacity:.9">Collezione · ${T(c.effetto)}</div><div style="font-size:30pt;font-weight:800;line-height:1.05;margin-top:.5mm">${T(c.nome)}</div></div>
<div style="position:absolute;left:15mm;right:15mm;top:120mm">
<div class="serif" style="font-size:calc(var(--k)*17pt);font-style:italic;line-height:1.25;color:${INK}">${T(c.claim)}</div>
<p style="margin-top:3mm;color:#3a3f45">${T(c.racconto)}</p>
<div style="display:grid;grid-template-columns:1fr 72mm;gap:7mm;margin-top:2mm"><div><div class="sez">Perché sceglierla</div><ul class="punti">${c.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div>
<div><div class="sez">In breve</div><table class="dt"><tr><td>Formati</td><td>${T(c.formati.join(" · "))} cm</td></tr><tr><td>Colori</td><td>${c.colori.length}</td></tr><tr><td>Spessore</td><td>20 mm</td></tr><tr><td>Antiscivolo</td><td>R11</td></tr></table></div></div>
<div class="sez">Le tonalità</div><div class="sw">${c.colori.map(([n, h]) => `<div><i style="background:${h}"></i>${T(n)}</div>`).join("")}</div>
<div class="sez">Pezzi speciali</div><p style="font-size:calc(var(--k)*9.2pt);color:#3a3f45">${T(c.speciali)}, nelle stesse tonalità del pavimento.</p>
<p class="nota">Le tonalità riportate sono indicative: i colori delle fotografie e dello schermo possono differire dal prodotto reale. Chiedi i campioni.</p></div>`, { classe: "vivo fam" });
}

const speciali = async () => pagina(`<div class="occhiello">Pezzi speciali e finiture</div><h1 style="margin-top:1.5mm">Bordi, scalini e piscina</h1>
<p style="margin-top:3mm;color:#3a3f45">Per rifinire il pavimento senza ritagliare le piastrelle esistono pezzi dedicati, nello stesso gres e nelle stesse tonalità della collezione scelta.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
<div class="box" style="padding:4mm"><b style="font-size:calc(var(--k)*11pt)">Square border</b><span>Il bordo con costa lucida che chiude il perimetro della terrazza. Formati 90×90 e 60×60 cm, in quasi tutte le collezioni.</span></div>
<div class="box" style="padding:4mm"><b style="font-size:calc(var(--k)*11pt)">Gradone</b><span>Lo scalino con costa lucida per scale e dislivelli: 33×60 cm nelle collezioni in piastrella, 30×120 cm in Dama e Yakisugi.</span></div>
<div class="box" style="padding:4mm"><b style="font-size:calc(var(--k)*11pt)">Bordo piscina</b><span>Pezzo 30×60 cm con costa lucida per il bordo della vasca. Disponibile nella collezione Gea.</span></div>
<div class="box" style="padding:4mm"><b style="font-size:calc(var(--k)*11pt)">Griglia piscina</b><span>Griglia 20×60 cm per il deflusso dell'acqua a bordo vasca. Disponibile nella collezione Gea.</span></div></div>
<table class="tb" style="margin-top:6mm"><tr><th>Collezione</th><th>Square border</th><th>Gradone</th><th>Bordo e griglia piscina</th></tr>
${[["Blanco", "90×90", "—", "—"], ["Cocoon", "90×90 · 60×60", "33×60", "—"], ["Couture", "90×90 · 60×60", "33×60", "—"], ["Dama", "—", "30×120", "—"], ["Gea", "90×90 · 60×60", "33×60", "30×60 · 20×60"], ["Maxxi", "60×60", "—", "—"], ["Party", "90×90 · 60×60", "33×60", "—"], ["Vis", "90×90", "—", "—"], ["Yakisugi", "—", "30×120", "—"]].map((r) => `<tr>${r.map((x) => `<td>${T(x)}</td>`).join("")}</tr>`).join("")}</table>
<div class="sez">Altre finiture</div><ul class="punti"><li><b>Angolari di finitura:</b> profili in alluminio 5×10×300 cm per chiudere i bordi del pavimento</li><li><b>Angolari battiscopa:</b> stesso profilo, per raccordare il pavimento alla parete</li><li><b>Piedini regolabili:</b> uno ogni angolo, con la regolazione in altezza per livellare il piano</li></ul>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:4mm">${await foto("gea", 44, "center 50%")}${await foto("couture", 44, "center 60%")}</div>`, { testa: "Pezzi speciali" });

const posa = async () => pagina(`<div class="occhiello">Posa e manutenzione</div><h1 style="margin-top:1.5mm">Posato bene, per durare</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:4mm"><div><div class="sez">La posa</div><ul class="punti"><li>Sopralluogo: misuriamo il terrazzo e controlliamo pendenze e scarichi</li><li>Verifica della portata del solaio: il pavimento pesa circa 60 kg/m² con i piedini</li><li>Posa a secco dalla nostra squadra, senza colla né massetto</li><li>Regolazione dei piedini per livellare tutto il piano</li><li>Posa di bordi, scalini e finiture</li></ul></div>
<div><div class="sez">La fornitura</div><ul class="punti"><li>Il materiale si fornisce a scatole intere</li><li>Aggiungiamo lo sfrido per tagli e angoli</li><li>Ogni scatola riporta lo stesso lotto di tonalità</li><li>Autoscala e trasferta si programmano insieme alla posa</li></ul></div></div>
<div class="gal" style="grid-template-columns:2fr 1fr;margin-top:4mm">${await foto("terrazza", 70, "center 55%")}${await foto("piedino", 70, "center")}</div>
<div class="sez">La manutenzione</div><ul class="punti"><li>Si lava con acqua e detergenti domestici: il gres resiste anche agli additivi per piscina</li><li>Resiste agli acidi e agli alcali a bassa concentrazione e alle macchie (classe minima 3)</li><li>Non teme gelo, pioggia, sole e sbalzi di temperatura</li><li>Niente trattamenti protettivi né cere: il colore è in massa e non si consuma</li><li>Se si rompe una piastrella la si sostituisce da sola: basta sollevare quella danneggiata</li><li>Il piano sottostante si ispeziona e si pulisce sollevando le piastrelle</li></ul>
<div class="box" style="margin-top:4mm"><b>Prima di ordinare</b><span>Verifica sempre la portata del solaio e il livello degli scarichi: il nostro tecnico lo fa durante il sopralluogo, prima di preparare l'offerta.</span></div>`, { testa: "Posa e manutenzione" });

const confronto = () => pagina(`<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Le nove collezioni</h1>
<table class="tb" style="margin-top:6mm"><tr><th>Collezione</th><th>Aspetto</th><th>Formati (cm)</th><th>Tonalità</th></tr>
${COLL.map((c) => `<tr><td>${T(c.nome)}</td><td>${T(c.effetto)}</td><td>${T(c.formati.join(" · "))}</td><td>${T(c.colori.map((x) => x[0]).join(", "))}</td></tr>`).join("")}</table>
<div class="sez">Caratteristiche comuni</div><ul class="punti"><li>Gres porcellanato colorato in massa, rettificato, spessore 20 mm</li><li>Finitura antiscivolo R11, classe B+C</li><li>Posa a secco su piedini regolabili, ispezionabile</li><li>Resistente a gelo, sbalzi termici, detergenti e macchie</li><li>Pezzi speciali per bordi, scale e piscina (secondo la collezione)</li></ul>
<p class="nota">Gli aspetti indicati sono orientativi: per scegliere con sicurezza chiedi i campioni e prova le tonalità sulla tua terrazza.</p>`, { testa: "Confronto" });

function glossario() {
  const g: [string, string][] = [
    ["Pavimento galleggiante", "Pavimento posato senza colla, appoggiato su piedini: non è fissato al piano sottostante."], ["Gres porcellanato", "Ceramica compatta cotta ad altissima temperatura: poco poroso, duro e resistente."],
    ["Colorato in massa", "Il colore attraversa tutto lo spessore: una scheggia o un graffio non mostrano un fondo diverso."], ["Rettificato", "Piastrella rifilata dopo la cottura per avere lati precisi e fughe sottili."],
    ["R11", "Livello di aderenza antiscivolo (prova DIN 51130): R11 è adatto ad aree esterne e scivolose."], ["Classe B+C", "Antiscivolo a piedi nudi (DIN 51097): adatto a bordo piscina e docce."],
    ["Square border", "Pezzo speciale con costa lucida per chiudere il bordo del pavimento."], ["Gradone", "Pezzo speciale a forma di scalino, con costa lucida."],
    ["Piedino regolabile", "Supporto in plastica che si alza o si abbassa per livellare la piastrella."], ["Intercapedine", "Il vuoto fra pavimento e solaio, dove scorre l'acqua piovana."],
    ["Carico di rottura", "La forza, in Newton, che serve a rompere la piastrella: più è alto, più resiste."], ["Sfrido", "Il materiale in più che si ordina per tagli, angoli e scarti di posa."],
  ];
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole del pavimento</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${g.map(([t, s]) => `<div class="box"><b>${T(t)}</b><span>${T(s)}</span></div>`).join("")}</div>`, { testa: "Glossario" });
}

const retro = async () => pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("terrazza", 1800)});background-position:center 60%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">La terrazza che hai sempre immaginato</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">Vieni nel nostro showroom a vedere i campioni o chiedi un sopralluogo: misuriamo il terrazzo, verifichiamo la portata e ti prepariamo un'offerta su misura.</p>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
<div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo pavimenti galleggianti, edizione dicembre 2026. Dati, colori e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });

async function main() {
  const html: string[] = [await copertina(), await manifesto(), await scegliere(), await sistema(), dati(), await formati()];
  for (const c of COLL) html.push(await collezione(c));
  html.push(await speciali(), await posa(), confronto(), glossario(), await retro());
  if (numero !== PAGINE_ATTESE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_ATTESE}`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo pavimenti galleggianti P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(documento, { waitUntil: "load" });
  const note: string[] = await page.evaluate(`(() => { const n = [];
    document.querySelectorAll(".pag").forEach((pg, i) => { if (pg.classList.contains("vivo") && !pg.classList.contains("fam")) return; const c = pg.querySelector(".corpo"); const troppo = () => c.scrollHeight > c.clientHeight + 1; let k = 1.3; pg.style.setProperty("--k", "1.3");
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
