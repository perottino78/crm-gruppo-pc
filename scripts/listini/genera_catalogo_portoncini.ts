// Genera il «Catalogo portoncini d'ingresso P&C» unico (Ugo 28/12/2026: catalogo dei portoncini d'ingresso, in Indoor).
// Dati e foto dal catalogo 2026 del produttore, che qui non è mai nominato (né i nomi interni dei suoi sistemi e dei suoi modelli, né i marchi di
// maniglie, lettori e app). Sistemi 100 e 90, aperture a scomparsa e a bilico, misure, sicurezza RC2-RC4, tecnologia, dieci linee di design,
// finiture, vetri, accessori, confronto e glossario. Nessun prezzo.
// Uso: npx tsx scripts/listini/genera_catalogo_portoncini.ts  (serve Playwright, pdftoppm, sharp). Foto in public/immagini/catalogo-portoncini/.
// Esce in public/cataloghi/catalogo-portoncini/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-portoncini";
const FILE = `/cataloghi/${SLUG}/Catalogo-portoncini-PC.pdf`;
const PAGINE_ATTESE = 25;
const ARANCIO = "#f3a51d", ARANCIO_SCURO = "#b87400", INK = "#1f2a33", CREMA = "#faf6ee", ACC = "#3d4f5f";
const D = "immagini/catalogo-portoncini";
const T = (t?: string) => esc(t ?? "");
const n2 = (i: number) => String(i).padStart(2, "0");

const cache = new Map<string, string>();
async function img(id: string, lato = 1400): Promise<string> {
  const k = `${id}@${lato}`;
  if (cache.has(k)) return cache.get(k)!;
  const buf = await sharp(readFileSync(path.join(radice, "public", D, `${id}.jpg`)))
    .resize({ width: lato, height: lato, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" })
    .jpeg({ quality: 72, progressive: true, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  cache.set(k, uri);
  return uri;
}
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo portoncini d'ingresso P&amp;C · <b>${o.testa}</b></span></div>` : "";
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
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #ece7dc } .dt td:first-child { color: #6a7076; width: 52% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*8.8pt); padding: calc(var(--k)*1.9mm) 2.4mm; border-bottom: .3mm solid #ece7dc; vertical-align: top } .tb tr:nth-child(even) td { background: ${CREMA} } .tb td:first-child { font-weight: 600; color: ${INK} }
.gal { display: grid; gap: 3mm } .gal .im { border-radius: 1.8mm; background: #f1efea center 38%/cover no-repeat }
.cifre { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm } .cifre .box { text-align: center } .cifre .box b { font-size: calc(var(--k)*15pt); color: ${ARANCIO_SCURO}; margin-bottom: 1mm } .cifre .box span { font-size: calc(var(--k)*8pt) }`;

const foto = async (id: string, h: number, pos = "center 38%") =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(id, 800)});background-position:${pos}"></div>`;

// ---------- contenuti ----------
const INDICE: [string, number][] = [
  ["I due sistemi: 100 e 90", 4], ["Aperture e misure", 6], ["Sicurezza RC2 – RC4", 7], ["Tecnologia e controllo accessi", 8],
  ["Effect · Form · Materika", 9], ["Vitrum e Lumière", 12], ["Style e Pure", 15], ["Classic · Frame · Natural", 18],
  ["Finiture e colori", 21], ["Vetri, maniglioni e accessori", 22], ["Confronto e glossario", 23],
];
const SCEGLIERE: { titolo: string; testo: string }[] = [
  { titolo: "Quanta luce vuoi in ingresso?", testo: "Pannello cieco (Effect, Form, Style, Pure, Classic, Frame) oppure vetro protagonista (Vitrum, Lumière): la luce entra senza rinunciare alla sicurezza." },
  { titolo: "Che stile ha la casa?", testo: "Moderno e pulito (Effect, Pure, Style), caldo e naturale (Natural, Form), con carattere decorativo (Materika, Frame) o tradizionale (Classic)." },
  { titolo: "Quanta sicurezza serve?", testo: "Tutte le porte hanno la serratura a 3 punti; con le versioni RC2, RC3 e RC4 si sale di classe antieffrazione, fino alla più alta." },
  { titolo: "Quanto isolare?", testo: "Il Sistema 100 arriva a Ud 0,68 W/m²K e a 40 dB di abbattimento acustico; il Sistema 90 a Ud 0,79 con telai più sottili." },
  { titolo: "Come vuoi aprire la porta?", testo: "Con la chiave, con l'impronta digitale, con un codice o con lo smartphone, anche da lontano: il controllo accessi si aggiunge senza cambiare il design." },
  { titolo: "Che misure ha il vano?", testo: "Ogni porta è su misura: fino a 1.060 × 2.250 mm di serie, oltre con i formati Special; fianchiluce e sopraluce completano l'ingresso." },
];

interface Linea {
  nome: string; tipo: string; claim: string; racconto: string; descrizione: string; punti: string[]; dati: string[][]; foto: string[]; hero: string; pos?: string; nota?: string;
}
const LINEE: Record<string, Linea> = {
  effect: {
    nome: "Effect", tipo: "Linea 01", claim: "Finiture ed effetti che si adattano a ogni architettura",
    racconto: "Con una sapiente scelta e combinazione di finiture ed effetti, i modelli Effect si trasformano per adattarsi ai diversi stili di ogni esigenza architettonica, dalle ristrutturazioni alle nuove costruzioni.",
    descrizione: "È la linea più ricca di combinazioni: alluminio in tinta unita o effetto legno, inserti in acciaio inox o nero opaco, lavorazioni pantografate e fresate, maniglioni incassati e lettori biometrici integrati. Il design si riproporziona sulle misure della porta, mantenendo l'identità del disegno.",
    punti: ["Alluminio texture o effetto legno, anche in due colori sulla stessa porta", "Inserti in inox satinato o nero opaco e fresature da 6 a 11 mm", "Maniglioni anche incassati e con lettore d'impronte integrato", "Disponibile a bilico fino a 2.100 × 3.400 mm, solo per questa linea", "Composizioni con fianchiluce e sopraluce"],
    dati: [["Sistema", "100"], ["Rivestimento", "Alluminio · effetto legno"], ["Versioni vetrate", "Sì, con vetro decorato"], ["Bilico", "Fino a 2.100 × 3.400 mm"], ["Antieffrazione", "Fino a RC4"]],
    foto: ["037-234", "039-244", "039-245", "040-251", "041-258", "042-264"], hero: "038-239",
  },
  form: {
    nome: "Form", tipo: "Linea 02", claim: "Listelli che disegnano l'ingresso",
    racconto: "Gli inserti a listelli dialogano con le superfici circostanti creando contrasti di forte impatto visivo. I ritmi verticali e orizzontali, l'alternanza tra pieni e vuoti e l'integrazione pulita degli elementi funzionali trasformano la porta in un vero elemento architettonico.",
    descrizione: "Pannelli a listelli rilevati, in alluminio tinto in massa o con effetto legno, con luci a LED che accompagnano il disegno. Il listello verticale rende l'ingresso più alto e slanciato, quello orizzontale più largo e accogliente.",
    punti: ["Listelli verticali e orizzontali, a pieni e vuoti", "Tinte a campione e effetto legno chiaro o scuro", "Possibile illuminazione integrata", "Maniglione a scelta in inox o nero opaco"],
    dati: [["Sistema", "100"], ["Rivestimento", "Alluminio · effetto legno"], ["Disegno", "Listelli rilevati"], ["Antieffrazione", "Fino a RC4"]],
    foto: ["047-293", "048-301", "048-303", "049-307"], hero: "047-295",
  },
  materika: {
    nome: "Materika", tipo: "Linea 03", claim: "L'alluminio incontra le texture",
    racconto: "L'esclusivo design si esprime attraverso tagli geometrici decisi e composizioni asimmetriche, dove l'alluminio incontra texture sofisticate creando giochi di luce e contrasti cromatici che catturano lo sguardo fin dal primo istante.",
    descrizione: "Pannelli con inserti in materiali evoluti: finitura a effetto cemento (CementoFlex, in tre tinte dal chiaro allo scuro) e superfici marmorizzate, tagliate in forme geometriche asimmetriche. Una porta che si nota prima ancora di aprirla.",
    punti: ["Tagli geometrici decisi e composizioni asimmetriche", "Effetto cemento in tre tinte: chiaro, medio, scuro", "Inserti a effetto marmo e legno", "Ogni porta è un pezzo unico, su misura"],
    dati: [["Sistema", "100"], ["Materiali", "Alluminio · CementoFlex"], ["Disegno", "Tagli asimmetrici"], ["Antieffrazione", "Non certificata (linea di design)"]],
    foto: ["051-316", "051-318", "052-324"], hero: "051-316",
  },
  vitrum: {
    nome: "Vitrum", tipo: "Linea 04", claim: "Il vetro come protagonista",
    racconto: "La linea Vitrum presenta una selezione di modelli di design con il vetro che diventa assoluto protagonista dello stile architettonico, conferendo alla porta un alto grado di raffinatezza sia sotto il profilo sensoriale che della diffusione luminosa negli ambienti.",
    descrizione: "Pannello in alluminio con finestrature verticali, orizzontali o a riquadri e maniglione a tutta altezza. Il vetrocamera è sempre di sicurezza: tre camere e quattro lastre nel Sistema 100 (92 mm), due camere e tre lastre nel Sistema 90 (73 mm).",
    punti: ["Finestrature a riquadri, a feritoia, a tutta altezza o curve", "Vetro satinato, trasparente, bronzo, fumé o con motivi", "Vetrocamera con lastre stratificate di sicurezza", "Disponibile con fianchiluce e porte a due ante"],
    dati: [["Sistema", "100 o 90"], ["Vetrocamera", "92 mm (100) · 73 mm (90)"], ["Lastre", "4 lastre · 3 camere (100)"], ["Antieffrazione", "Fino a RC3 (RC4 su richiesta)"]],
    foto: ["057-391", "057-392", "057-394", "058-398", "058-399", "059-406"], hero: "060-411",
  },
  lumiere: {
    nome: "Lumière", tipo: "Linea 05", claim: "Un ingresso di luce",
    racconto: "Lumière è l'innovativo portoncino con anta vetrata, progettato per trasformare l'ingresso in uno spazio elegante e luminoso. La trasparenza del vetro diventa protagonista assoluta, permettendo alla luce di fluire liberamente negli ambienti e creando una continuità visiva tra interno ed esterno.",
    descrizione: "L'anta è quasi tutta di vetro, con telaio in alluminio sottile e fermavetro interno non rimovibile. Il vetrocamera è semicomplanare sul lato esterno; sono disponibili spessori da 38 e da 52 mm, con una o due camere.",
    punti: ["Anta vetrata a tutta superficie", "Vetrocamera da 38 mm (misure Special) o da 52 mm", "Maniglioni tondi anche zancati, in inox satinato", "Vetro satinato bianco per la riservatezza"],
    dati: [["Sistema", "100"], ["Vetrocamera", "38 o 52 mm"], ["Camere", "1 o 2"], ["Antieffrazione", "Non certificata"]],
    foto: ["068-457", "069-458", "070-463"], hero: "070-463",
  },
  style: {
    nome: "Style", tipo: "Linea 06", claim: "Partizioni regolari, inserti in alluminio",
    racconto: "Il design della linea Style offre una selezione di modelli con schemi di partizione regolari, valorizzati da raffinati inserti in alluminio. Ciò rende ogni porta una proposta attuale e poliedrica, in cui l'uso sapiente dell'accessorio e della finitura ne consentono l'integrazione con ogni stile architettonico.",
    descrizione: "Pannelli con fasce orizzontali o verticali separate da profili in alluminio, nelle tinte lisce o a effetto legno. È la linea più versatile: con un maniglione sobrio sta bene in una villetta, con uno importante diventa un ingresso di rappresentanza.",
    punti: ["Fasce regolari con inserti in alluminio o inox", "Alluminio texture o effetto legno", "Disponibile anche a due ante e con fianchiluce", "Maniglioni da 500 a 1.600 mm"],
    dati: [["Sistema", "100 o 90"], ["Rivestimento", "Alluminio · effetto legno"], ["Versioni", "1 anta · 2 ante · fianchiluce"], ["Antieffrazione", "Fino a RC4 (1 anta)"]],
    foto: ["073-472", "073-473", "073-474", "074-479", "075-489", "075-490"], hero: "074-481",
  },
  pure: {
    nome: "Pure", tipo: "Linea 07", claim: "Il minimalismo che sa farsi notare",
    racconto: "Partiture geometriche definite da sottili fresature o incisioni, forme artistiche originali e suddivisioni modulari. La ricerca di particolari di design confluisce nel carattere minimal ed elegante delle porte della linea Pure.",
    descrizione: "È la linea più ampia e la più premiata: pannelli lisci o appena incisi, in tinte pastello, scure o a effetto legno, con maniglioni a tutta altezza o piccole maniglie incassate. Alcuni modelli hanno decori geometrici in rilievo.",
    punti: ["Fresature e incisioni sottili, tinte piene o effetto legno", "Maniglie incassate e maniglioni a tutta altezza", "Una proposta per ogni gusto, dal classico al contemporaneo", "Modello premiato agli Awards del Serramento 2025"],
    dati: [["Sistema", "100 o 90"], ["Disegno", "Fresature e incisioni"], ["Versioni", "1 anta · 2 ante · fianchiluce"], ["Antieffrazione", "Fino a RC4 (1 anta)"]],
    foto: ["077-498", "078-503", "079-509", "081-517", "082-525", "083-529"], hero: "083-531",
  },
  classic: {
    nome: "Classic", tipo: "Linea 08", claim: "Eleganza senza tempo",
    racconto: "Una cornice a rilievo conferisce alle porte della linea Classic quel carattere di eleganza e ricercatezza che ben si abbinano allo stile classico e senza tempo delle abitazioni tradizionali.",
    descrizione: "Pannelli con specchiature e cornici a rilievo, nelle tinte a effetto legno o nei colori RAL, con maniglie e pomoli in ottone, bronzo o argento. Anche in versione a due ante per ingressi importanti.",
    punti: ["Cornici e specchiature a rilievo", "Effetto legno o colore RAL", "Maniglie e pomoli in ottone, bronzo o argento", "Con vetro, luci laterali o a due ante"],
    dati: [["Sistema", "100 o 90"], ["Disegno", "Cornici a rilievo"], ["Versioni", "1 anta · 2 ante"], ["Antieffrazione", "Fino a RC4 (1 anta)"]],
    foto: ["095-599", "096-604", "096-605"], hero: "096-605",
  },
  frame: {
    nome: "Frame", tipo: "Linea 09", claim: "Bugnature che raccontano le città europee",
    racconto: "La ricerca della forma artistica delle porte della linea Frame nasce dall'analisi dei motivi architettonici delle principali città europee che trovano espressione nel particolare motivo geometrico delle bugnature.",
    descrizione: "Pannelli a bugnato, con riquadri in rilievo di forme diverse (rettangolari, centinati, ovali), in tinte a effetto legno o colori pieni anche decisi come il verde o il blu. Con vetri, sopraluce e fianchiluce.",
    punti: ["Riquadri in rilievo rettangolari, centinati o ovali", "Colori pieni o effetto legno", "Con oblò, vetro e luci laterali", "Maniglioni e pomoli per lo stile di casa"],
    dati: [["Sistema", "100 o 90"], ["Disegno", "Bugnature a rilievo"], ["Versioni", "1 anta · 2 ante · luci laterali"], ["Antieffrazione", "Fino a RC4 (1 anta)"]],
    foto: ["099-621", "100-625", "101-631", "102-636", "103-648", "105-657"], hero: "099-623",
  },
  natural: {
    nome: "Natural", tipo: "Linea 10", claim: "Il calore del legno, la tecnologia dell'alluminio",
    racconto: "L'eleganza intramontabile e il calore del legno si combinano con la tecnologia dell'alluminio, per dare origine alle porte della linea Natural.",
    descrizione: "Il lato esterno è rivestito in vero legno: multistrato di okoumè da 14 mm in otto tinte, oppure massello da 20 mm in castagno, rovere, iroko, ciliegio, mogano e canoe wood. Sotto, il cuore resta in alluminio a taglio termico: niente deformazioni, tutta la prestazione.",
    punti: ["Okoumè tinto da 14 mm: naturale, sbiancato, ciliegio, rovere, mogano, castagno, noce, wengè", "Massello da 20 mm in otto essenze e tinte", "Pannelli lisci, a doghe verticali o con motivi incisi", "Cuore in alluminio a taglio termico"],
    dati: [["Sistema", "100"], ["Rivestimento", "Legno okoumè 14 mm · massello 20 mm"], ["Okoumè", "Adatto anche all'esterno"], ["Antieffrazione", "Non certificata (linea in legno)"]],
    foto: ["107-667", "107-669", "108-675", "110-684", "110-685", "111-689"], hero: "113-701",
  },
};

// ---------- pagine ----------
async function copertina() {
  return pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("038-239", 1800)});background-position:center 30%"></div>
<div class="velo" style="top:0;height:70mm;background:linear-gradient(180deg,rgba(14,20,28,.7),rgba(14,20,28,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(12,18,24,.94),rgba(12,18,24,.55) 55%,rgba(12,18,24,0))"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2.4mm;padding:2.4mm 3.4mm">${logo(17)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:rgba(255,255,255,.88);letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b style="color:#fff">Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${ARANCIO};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Ingressi · Catalogo</div>
<div style="font-size:50pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">Portoncini<br>d'ingresso</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">Alluminio a taglio termico, dieci linee di design, sicurezza fino alla classe RC4.</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 1988 7497</span><b style="color:${ARANCIO}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });
}
async function manifesto() {
  const voci = INDICE.map(([n, p]) => `<div class="iv"><b>${T(n)}</b><span>${p}</span></div>`).join("");
  return pagina(`<style>.ivs{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;margin-top:2mm}.iv{display:flex;justify-content:space-between;padding:1.6mm 0;border-bottom:.3mm solid #efeae0}.iv b{font-size:10pt;color:${INK};font-weight:600}.iv span{font-weight:700;color:${ARANCIO_SCURO};font-size:10pt}</style>
<div class="foto" style="height:118mm;background-image:url(${await img("029-198", 1600)});background-position:center 35%"></div>
<div class="velo" style="top:76mm;height:43mm;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)"></div>
<div style="position:absolute;left:15mm;top:12mm;background:#fff;border-radius:2mm;padding:2mm 3mm">${logo(11)}</div>
<div style="position:absolute;left:15mm;right:15mm;top:102mm"><div class="occhiello">Il nostro manifesto</div>
<div class="serif" style="font-size:29pt;font-style:italic;line-height:1.05;color:${INK};margin-top:1.5mm">La porta è il primo sorriso di casa</div>
<div class="serif" style="font-size:12.4pt;line-height:1.48;color:#3a3f45;font-style:italic;border-left:1.4mm solid ${ARANCIO};padding-left:5mm;margin-top:4mm">Porte d'ingresso di design con un cuore in alluminio, che vivono in armonia con chi le sceglie e raccontano la casa dentro e fuori, con finiture e particolari di qualità. Realizzate in Italia su misura, uniscono design, tecnologia e sicurezza.</div>
<div class="occhiello" style="margin-top:7mm">In questo catalogo</div><div class="ivs">${voci}</div></div>`, { classe: "vivo" });
}
function scegliere() {
  const qa = SCEGLIERE.map((q, i) =>
    `<div class="box" style="display:flex;gap:3.4mm"><span style="flex:none;width:7mm;height:7mm;border-radius:50%;background:${ARANCIO};color:#fff;font-weight:800;text-align:center;line-height:7mm;font-size:10pt">${i + 1}</span><div><b>${T(q.titolo)}</b><span>${T(q.testo)}</span></div></div>`).join("");
  return pagina(`<div class="occhiello">Come scegliere</div><h1 style="margin-top:1.5mm">Sei domande per trovare il tuo portoncino</h1><div style="display:grid;gap:3.4mm;margin-top:6mm">${qa}</div>
<p class="nota">Il prezzo dipende da sistema, linea, finiture, vetri, accessori e misure: lo prepara il tuo consulente P&amp;C dopo il sopralluogo.</p>`, { testa: "Come scegliere" });
}
async function sistema100() {
  return pagina(`<style>.fh{margin:-11mm -15mm 0;height:calc(var(--k)*92mm);display:flex}.fh .pn{flex:1;background:${ACC};color:#fff;padding:11mm 8mm 8mm 15mm;display:flex;flex-direction:column;justify-content:flex-end;position:relative}.fh .ph{width:98mm;background:center/cover no-repeat}.fh .nn{position:absolute;right:7mm;top:9mm;color:rgba(255,255,255,.2);font-size:64pt;font-weight:800;line-height:.9}.fh .lg{position:absolute;left:15mm;top:11mm;background:#fff;border-radius:2mm;padding:2mm 3mm}</style>
<div class="fh"><div class="pn"><div class="lg">${logo(10)}</div><div class="nn">100</div>
<div style="font-size:8.4pt;letter-spacing:2.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">Sistema</div>
<div style="font-size:calc(var(--k)*34pt);font-weight:800;line-height:1.02;margin-top:2.4mm">Sistema 100</div>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;margin-top:3mm">Il massimo di isolamento e sicurezza</div></div>
<div class="ph" style="background-image:url(${await img("027-172", 1200)});background-position:center 30%"></div></div>
<p style="margin-top:calc(var(--k)*5mm);color:#3a3f45">Un sistema esclusivo in alluminio a taglio termico con barra continua: profili estrusi in lega di primaria qualità, telaio da 84 mm e anta da 98, 102 o 121 mm secondo la soluzione scelta. Tutte le porte hanno la marcatura CE secondo la norma UNI EN 14351-1.</p>
<div class="cifre" style="margin-top:3mm"><div class="box"><b>Ud 0,68</b><span>trasmittanza termica W/m²K, con il kit di miglioramento termico</span></div><div class="box"><b>9A</b><span>tenuta all'acqua</span></div><div class="box"><b>40 dB</b><span>abbattimento acustico</span></div><div class="box"><b>C4</b><span>resistenza al vento</span></div><div class="box"><b>Classe 4</b><span>permeabilità all'aria</span></div><div class="box"><b>RC2 · RC3 · RC4</b><span>resistenza all'effrazione</span></div></div>
<div style="display:flex;gap:6mm"><div style="flex:1.1"><div class="sez">Di serie</div><ul class="punti"><li>Anta e telaio complanari all'esterno</li><li>3 cerniere a 2 ali in alluminio, in tinta con pannello e telaio</li><li>Serratura meccanica a ganci e punzoni a 3 punti</li><li>Cilindro europeo frizionato a 5 chiavi più chiave da cantiere</li><li>Soglia ribassata ossidata argento o nera, alta 24 mm</li><li>Anello defender di sicurezza, maniglia interna e pomolo esterno in alluminio</li></ul>
<div class="sez">A richiesta</div><ul class="punti"><li>Kit di miglioramento termico dei profili</li><li>Serratura meccanica a 5 punti o a riarmo automatico a 3 e 4 punti (motorizzabile)</li><li>Soglia mobile (paraspifferi), con prestazioni ridotte di tenuta</li></ul></div>
<div style="flex:1"><div class="sez">Spessore dell'anta (mm)</div><table class="tb"><tr><th>Esterno ↓ / Interno →</th><th>Alluminio 2,5</th><th>Legno 7</th><th>Legno 14</th></tr><tr><td>Alluminio 2,5 mm</td><td>98</td><td>102</td><td>109</td></tr><tr><td>Legno 14 mm</td><td>109</td><td>114</td><td>121</td></tr></table>
<div class="sez">Le sei soluzioni</div><p style="font-size:calc(var(--k)*8.8pt);color:#4a4f55">Tutto alluminio · pannello interno in laminato da 7 mm · pannello interno in okoumè da 14 mm · telaio esterno in legno · telaio esterno in legno con interno in laminato · legno su entrambi i lati.</p></div></div>`, { classe: "fam" });
}
function sistema90() {
  return pagina(`<div class="occhiello">Sistema</div><h1 style="margin-top:1.5mm">Sistema 90: prestazioni elevate, telai sottili</h1>
<p style="margin-top:3mm;color:#4a4f55">Profilati estrusi in lega di alluminio a taglio termico con telaio da 84 o 71 mm e anta da 78 mm. Il sistema di tenuta a tre guarnizioni garantisce il massimo delle prestazioni. Quattro tipologie di telaio, con 2 cerniere a tre ali e due tipologie di anta; si può ottenere la complanarità interna ed esterna.</p>
<div class="cifre" style="margin-top:4mm"><div class="box"><b>Ud 0,79</b><span>trasmittanza termica W/m²K</span></div><div class="box"><b>E1200</b><span>tenuta all'acqua</span></div><div class="box"><b>C5</b><span>resistenza al vento</span></div><div class="box"><b>Classe 4</b><span>permeabilità all'aria</span></div><div class="box"><b>fino a RC3</b><span>resistenza all'effrazione</span></div><div class="box"><b>78 mm</b><span>spessore dell'anta</span></div></div>
<div style="display:flex;gap:6mm"><div style="flex:1"><div class="sez">Di serie</div><ul class="punti"><li>2 cerniere 3D a 2 ali in acciaio zincato, con cappucci in alluminio in 5 finiture</li><li>Serratura meccanica con incontri sciolti, ganci e punzoni a 3 punti</li><li>Cilindro europeo frizionato a 5 chiavi più chiave da cantiere</li><li>Soglia ribassata ossidata argento o nera, alta 24 mm</li><li>Iniezione espansiva strutturale nell'anta</li><li>Maniglia interna e pomolo esterno in alluminio argento, anello defender</li></ul>
<div class="sez">A richiesta</div><ul class="punti"><li>Cerniera a 3 ali, di serie sul telaio super ridotto</li><li>Serratura a 5 punti, a rullini, a riarmo automatico a 3 e 4 punti</li><li>Soglia mobile (solo per pianerottolo, senza prestazioni dichiarate)</li></ul></div>
<div style="flex:1"><div class="sez">I telai super ridotti da 45 mm</div><table class="tb"><tr><th>Versione</th><th>Anta</th><th>Complanare</th></tr><tr><td>Standard</td><td>78 mm</td><td>—</td></tr><tr><td>Super ridotto SRD</td><td>78 mm</td><td>—</td></tr><tr><td>Super ridotto SRE</td><td>85 mm</td><td>Esterno</td></tr><tr><td>Super ridotto SRI</td><td>78 mm</td><td>Interno</td></tr><tr><td>Super ridotto SRC</td><td>85 mm</td><td>Interno ed esterno</td></tr></table><p class="nota">Lamiera di 1,5 mm. Cerniere in cinque finiture: bianco, nero opaco, argento satinato, bronzo satinato, ottone lucido.</p>
<div class="sez">Con il vetro</div><p style="font-size:calc(var(--k)*8.8pt);color:#4a4f55">Vetrocamera da 73 mm con due camere e tre lastre, semicomplanare all'anta da 78 mm: 33.1 satinato / camera / 4 basso emissivo / camera / 33.1 satinato.</p></div></div>`, { testa: "Sistema 90" });
}
async function aperture() {
  return pagina(`<div class="occhiello">Aperture e misure</div><h1 style="margin-top:1.5mm">Cerniere a scomparsa, bilico, fianchiluce</h1>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin-top:5mm">${await foto("035-225", 86, "center 25%")}${await foto("036-228", 86, "center 25%")}${await foto("036-230", 86, "center 25%")}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:4mm"><div class="box"><b>Anta e telaio complanari: cerniere a scomparsa</b><span>Anta (98 o 121 mm) e telaio (96 mm) a filo sia all'interno che all'esterno. Le cerniere nascoste consentono un'apertura a 180° con portata fino a 160 kg.</span></div><div class="box"><b>Bilico: porte fino a 2.100 × 3.400 mm</b><span>Anta (98 o 121 mm) e telaio (96 mm) complanari sui due lati; il sistema a bilico regge fino a 500 kg. Disponibile solo per i modelli della linea Effect.</span></div></div>
<div class="sez">Dimensioni e tipologie</div><p style="color:#4a4f55">Ogni porta è su misura: dimensioni standard fino a 1.060 × 2.250 mm (anta singola, misura esterno telaio); fino a 1.300 × 2.500 mm con il formato Special 1; altezza fino a 2.800 mm con il formato Special 2 (misure riferite al Sistema 100).</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:3mm"><div><ul class="punti"><li>Fianchiluce e sopraluce fissi, squadrati o centinati</li><li>Sopraluce apribili a wasistas</li><li>Anta secondaria simmetrica o asimmetrica</li></ul></div><div><ul class="punti"><li>Telaio del fianco luce da 48 mm, o maggiorato da 71 mm</li><li>Vetrocamera dei fianchiluce da 52 mm</li><li>Consegnati separatamente nell'imballo, per un trasporto e un montaggio più semplici</li></ul></div></div>
<p class="nota">Con cerniere a scomparsa e bilico il telaio è di 89 mm: non è possibile l'allineamento prospettico del fianco luce.</p>`, { testa: "Aperture e misure" });
}
function sicurezza() {
  const righe = [
    ["Standard", "Porte Vitrum (tutti i modelli)", "Serratura a 3 punti · cilindro a 5 chiavi a cifratura protetta · Sistema 90: 2 cerniere a 2 ali in acciaio · Sistema 100: 3 cerniere a 2 ali in alluminio", "Serratura a 5 punti · riarmo automatico a 3 o 4 punti (motorizzabile) · rostri in acciaio lato cerniere (solo Sistema 100)"],
    ["RC2", "Porte Vitrum (esclusi vetri curvi e Lumière)", "Serratura a 3 punti · cilindro a 5 chiavi certificato · Sistema 100: 3 cerniere a 2 ali in acciaio", "Serratura a 5 punti · riarmo automatico a 3 o 4 punti · rostri lato cerniere"],
    ["RC3", "Porte cieche (tutti i modelli)", "Serratura a 3 punti · cilindro a 5 chiavi certificato · cerniere a 2 ali (100: alluminio, 90: acciaio)", "Serratura a 5 punti · riarmo automatico · rostri e piatti di rinforzo su anta e telaio (solo Sistema 100)"],
    ["RC3", "Porte Vitrum (esclusi vetri curvi e Lumière)", "Serratura a 5 punti · cilindro certificato · 3 cerniere a 2 ali in alluminio · rostri lato cerniere · piatti di rinforzo su anta e telaio", "Riarmo automatico a 3 o 4 punti (motorizzabile)"],
    ["RC4", "Porte cieche (tutti i modelli)", "Serratura a 5 punti · cilindro certificato · 3 cerniere a 2 ali in acciaio · rostri · piatti di rinforzo su anta e telaio · rinforzo interno del pannello", "Riarmo automatico a 4 punti (motorizzabile)"],
  ];
  return pagina(`<div class="occhiello">Sicurezza massima</div><h1 style="margin-top:1.5mm">Resistere all'effrazione: RC2, RC3, RC4</h1>
<p style="margin-top:2.5mm;color:#4a4f55">Le porte sono progettate e costruite per resistere ai tentativi di effrazione e possono offrire protezione secondo la norma EN 1627-1630 nelle classi certificate RC2, RC3 e RC4. Più sale la classe, più a lungo la porta resiste a un attacco con attrezzi.</p>
<table class="tb" style="margin-top:4mm"><tr><th style="width:12mm">Classe</th><th style="width:34mm">Per quali porte</th><th>Dotazione</th><th>Su richiesta</th></tr>${righe.map((r) => `<tr>${r.map((c) => `<td>${T(c)}</td>`).join("")}</tr>`).join("")}</table>
<p class="nota">Le porte con cerniere a scomparsa, a bilico, a due ante e le linee Materika e Natural non sono certificate antieffrazione.</p>
<div class="sez">Il cilindro di sicurezza</div><p style="font-size:calc(var(--k)*9.4pt);color:#3a3f45">Cilindro europeo frizionato (certificato fino alla classe RC4) nelle versioni a chiave diversa — una chiave da cantiere più cinque chiavi padronali — o a chiave unificata, per più accessi (adatto anche ai sistemi master key a più livelli). Cifratura a 15 perni in acciaio inox su tre file, protezione antitrapano, antipicking e antibumping.</p>`, { testa: "Sicurezza" });
}
async function tecnologia() {
  return pagina(`<div class="occhiello">Tecnologia avanzata</div><h1 style="margin-top:1.5mm">Aprire diventa un gesto naturale</h1>
<p style="margin-top:2.5mm;color:#4a4f55">Il controllo intelligente è integrato nel portoncino: lettori di nuova generazione dal design essenziale, che si fondono con il maniglione, con la cover in inox o nera. Funzioni avanzate, materiali di qualità e nessun compromesso estetico.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:5mm"><div style="height:112mm;border-radius:2.2mm;background:url(${await img("027-172", 900)}) center 40%/cover"></div><div style="display:grid;gap:3mm;align-content:start">
<div class="box"><b>Lettore di impronte digitali</b><span>Fino a 166 persone, nascosto nel maniglione, in inox o nero opaco.</span></div>
<div class="box"><b>Tastiera numerica</b><span>Fino a 100 codici da 4 a 16 cifre. Ideale per ospiti, collaboratori o addetti alle pulizie.</span></div>
<div class="box"><b>Lettore misto impronte e codice</b><span>Fino a 50 impronte e 50 codici sullo stesso dispositivo.</span></div>
<div class="box"><b>Maniglioni con lettore integrato</b><span>Tre forme (rettangolare, tonda, quadrata) in cinque lunghezze da 600 a 1.800 mm.</span></div></div></div>
<div class="sez">Controllo da smartphone</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm"><ul class="punti"><li>Apertura da remoto, ovunque ci si trovi</li><li>Gestione utenti con codici e impronte</li><li>Notifiche in tempo reale sullo stato della porta</li><li>Storico degli accessi e registro degli eventi</li></ul><ul class="punti"><li>Orari di accesso e numero di ingressi per ogni utente</li><li>Accessi temporanei: ideale per affitti brevi e alloggi turistici</li><li>Controllo della luce del maniglione (orari e intensità)</li><li>Aggiornamenti del programma da remoto</li></ul></div>
<p class="nota">Le connessioni remote avvengono con protocolli protetti e crittografia avanzata, via rete mobile o Wi-Fi.</p>`, { testa: "Tecnologia" });
}
async function linea(c: Linea, testa = c.nome) {
  const cols = c.foto.length <= 3 ? c.foto.length : c.foto.length === 4 ? 4 : 3;
  const righe = Math.ceil(c.foto.length / cols);
  const grid = await Promise.all(c.foto.map((f) => foto(f, righe === 1 ? 58 : 44)));
  return pagina(`<style>.fh{margin:-11mm -15mm 0;height:calc(var(--k)*92mm);display:flex}.fh .pn{flex:1;background:${ACC};color:#fff;padding:11mm 8mm 8mm 15mm;display:flex;flex-direction:column;justify-content:flex-end;position:relative}.fh .ph{width:98mm;background:center/cover no-repeat}.fh .nn{position:absolute;right:7mm;top:9mm;color:rgba(255,255,255,.2);font-size:64pt;font-weight:800;line-height:.9}.fh .lg{position:absolute;left:15mm;top:11mm;background:#fff;border-radius:2mm;padding:2mm 3mm}</style>
<div class="fh"><div class="pn"><div class="lg">${logo(10)}</div><div class="nn">${c.tipo.replace("Linea ", "")}</div>
<div style="font-size:8.4pt;letter-spacing:2.6px;text-transform:uppercase;font-weight:700;color:${ARANCIO}">${T(c.tipo)}</div>
<div style="font-size:calc(var(--k)*34pt);font-weight:800;line-height:1.02;margin-top:2.4mm">${T(c.nome)}</div>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;margin-top:3mm">${T(c.claim)}</div></div>
<div class="ph" style="background-image:url(${await img(c.hero, 1500)});background-position:${c.pos ?? "center 35%"}"></div></div>
<div class="serif" style="font-size:calc(var(--k)*11.4pt);font-style:italic;line-height:1.48;color:#3a3f45;margin-top:calc(var(--k)*5mm)">${T(c.racconto)}</div>
<div style="display:flex;gap:7mm;margin-top:1mm"><div style="flex:1.25"><div class="sez">Com'è fatta</div><p style="font-size:calc(var(--k)*9.2pt);color:#3a3f45">${T(c.descrizione)}</p><div class="sez">Perché sceglierla</div><ul class="punti">${c.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div>
<div style="flex:1"><div class="sez">I dati</div><table class="dt">${c.dati.map(([a, b]) => `<tr><td>${T(a)}</td><td>${T(b)}</td></tr>`).join("")}</table></div></div>
<div class="sez">Alcuni modelli</div><div class="gal" style="grid-template-columns:repeat(${cols},1fr)">${grid.join("")}</div>
<p class="nota">${T(c.nota ?? "Finiture e maniglioni delle foto sono indicativi: ogni modello si combina con la gamma di colori e di accessori.")}</p>`, { classe: "fam" });
}
async function galleria(titolo: string, occhiello: string, intro: string, ids: string[], cols: number, h: number, testa: string) {
  const g = await Promise.all(ids.map((f) => foto(f, h)));
  return pagina(`<div class="occhiello">${T(occhiello)}</div><h1 style="margin-top:1.5mm">${T(titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f55">${T(intro)}</p>
<div class="gal" style="grid-template-columns:repeat(${cols},1fr);margin-top:5mm">${g.join("")}</div><p class="nota">Finiture e maniglioni delle foto sono indicativi.</p>`, { testa });
}
async function finiture() {
  const ral: [string, string, string][] = [
    ["9010", "Bianco puro", "#f1ece1"], ["1013", "Bianco perla", "#e3d9c6"], ["9016", "Bianco traffico", "#f4f4f1"], ["9006", "Alluminio brillante", "#a5a8a6"], ["9007", "Alluminio grigio", "#8f8f8c"],
    ["7001", "Grigio argento", "#8a959e"], ["7016", "Grigio antracite", "#383e42"], ["9005", "Nero intenso", "#101010"], ["6005", "Verde muschio", "#2f4538"], ["8017", "Marrone cioccolato", "#45322e"],
  ];
  const pastiglie = ral.map(([c, n, h]) => `<div style="text-align:center"><div style="width:14mm;height:14mm;border-radius:50%;background:${h};box-shadow:inset 0 0 0 .3mm rgba(0,0,0,.2);margin:0 auto"></div><div style="font-size:7.6pt;margin-top:1.4mm;font-weight:700">RAL ${c}</div><div style="font-size:7pt;color:#5f646a">${n}</div></div>`).join("");
  const interne = ["Bianco", "Bianco Matrix", "Rovere", "Ciliegio", "Noce"].map((x) => `<li>${x}</li>`).join("");
  const special = ["Palissandro chiaro", "Atlas glaciale", "Etna taiga", "Lino Cancun", "Etna estepa", "Mesura Joplin", "Rovere R-6", "Noce boreale", "Wengué", "Rovere nero"].map((x) => `<li>${x}</li>`).join("");
  return pagina(`<div class="occhiello">Finiture e colori</div><h1 style="margin-top:1.5mm">Una porta, mille combinazioni</h1>
<p style="margin-top:2.5mm;color:#4a4f55">Tutta la gamma dei colori e dei materiali si combina fra interno ed esterno. Su tutte le finiture in alluminio la verniciatura a polvere goffrata «Texture» è di serie: più resistente ai graffi e agli urti, più calda e meno scivolosa al tatto delle finiture lisce.</p>
<div class="sez">Alluminio all'esterno: i dieci colori RAL standard</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:3.4mm">${pastiglie}</div>
<div class="gal" style="grid-template-columns:repeat(3,1fr);margin-top:4mm">${await foto("097-610", 42)}${await foto("080-514", 42)}${await foto("121-805", 42)}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm"><div><div class="sez">Altre finiture esterne</div><ul class="punti"><li>6 effetti legno standard e 9 speciali</li><li>RAL speciali: 24 colori, dal verde salvia al rosso e al beige</li><li>Rivestimento in legno okoumè (8 tinte) o massello (8 essenze), solo linea Natural</li><li>Effetto cemento in tre tinte, solo linea Materika</li></ul></div>
<div><div class="sez">All'interno</div><ul class="punti"><li>Alluminio in tinta o rivestimento in legno</li><li>Laminato standard: ${interne.replace(/<\/?li>/g, " ").trim().replace(/\s{2,}/g, ", ")}</li><li>Laminato speciale: ${special.replace(/<\/?li>/g, " ").trim().replace(/\s{2,}/g, ", ")}</li><li>Cerniere in tinta o ossidate argento, bronzo, ottone lucido</li></ul></div></div>
<p class="nota">I colori riprodotti sono indicativi: la scelta definitiva si fa sul campionario con il consulente.</p>`, { testa: "Finiture" });
}
async function vetriAccessori() {
  return pagina(`<div class="occhiello">Vetri, maniglioni e accessori</div><h1 style="margin-top:1.5mm">I dettagli che fanno la differenza</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:3mm"><div><div class="sez">I vetri</div><ul class="punti"><li><b>Satinato bianco</b> (di serie): riservatezza e luce</li><li><b>Trasparente chiaro</b>: massima luce, per le porte con fianco luce</li><li><b>Satinato bronzo</b> e <b>satinato fumé</b>: tinte calde o scure</li><li><b>Riflettente</b> in due varianti: più privacy dall'esterno</li><li><b>Con motivi</b>: Linear (punti e linee), Materica (texture) e Design (incisioni profonde e smalti)</li></ul>
<p style="font-size:calc(var(--k)*8.8pt);color:#4a4f55;margin-top:2mm">Vetro porta: 33.1 satinato / camera / 4 basso emissivo / camera / 4 / camera / 33.1 satinato, spessore 92 mm (Sistema 100). Fianchiluce: 33.1 / camera / 4 / camera / 33.1, spessore 52 mm.</p></div>
<div><div class="sez">I maniglioni esterni</div><ul class="punti"><li>Forme: tonda ø30 (dritta o zancata), rettangolare, quadrata, ovale, piatta, curva</li><li>Lunghezze da 500 a 1.600 mm, anche tagliate su misura</li><li>Inox satinato oppure nero opaco, anche con rivestimento in legno</li><li>Maniglie incassate nel pannello, da 60 a 1.600 mm o a tutta altezza, anche con LED</li><li>Con lettore di impronte digitali integrato</li></ul></div></div>
<div class="gal" style="grid-template-columns:repeat(3,1fr);margin-top:4mm">${await foto("060-412", 66)}${await foto("065-440", 66)}${await foto("073-473", 66)}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:6mm"><div><div class="sez">All'esterno</div><ul class="punti"><li>Pomoli fissi o girevoli in alluminio argento o bronzo, ottone cromo o lucido, acciaio inox</li><li>Battenti decorativi in ottone</li><li>Spioncino in ottone cromo, lucido o alluminio bronzo</li><li>Anello defender in cinque finiture</li></ul></div>
<div><div class="sez">All'interno</div><ul class="punti"><li>Maniglie in alluminio argento, oro o bronzo, inox satinato, ottone lucido, nero opaco</li><li>Nottolino in sei finiture</li><li>Pomolo e maniglia di serie in alluminio argento</li></ul></div></div>`, { testa: "Vetri e accessori" });
}
function confronto() {
  const righe = [
    ["Telaio / anta", "84 mm / 98–121 mm", "84 o 71 mm / 78 mm (o 85)"], ["Telaio super ridotto", "—", "45 mm"], ["Trasmittanza termica", "fino a Ud 0,68 W/m²K", "fino a Ud 0,79 W/m²K"],
    ["Tenuta all'acqua", "fino a 9A", "E1200"], ["Resistenza al vento", "fino a C4", "C5"], ["Permeabilità all'aria", "fino a classe 4", "classe 4"],
    ["Abbattimento acustico", "fino a 40 dB", "—"], ["Antieffrazione", "RC2, RC3, RC4", "fino a RC3"], ["Cerniere di serie", "3 a 2 ali in alluminio", "2 a 2 ali in acciaio"],
    ["Rivestimento interno", "Alluminio, laminato o legno", "Alluminio, laminato"], ["Cerniere a scomparsa e bilico", "Sì", "No"], ["Formati Special", "Fino a 1.300 × 2.500 (altezza 2.800)", "Misure standard"],
  ];
  return pagina(`<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Sistema 100 e Sistema 90</h1>
<table class="tb" style="margin-top:6mm"><tr><th></th><th>Sistema 100</th><th>Sistema 90</th></tr>${righe.map((x) => `<tr>${x.map((y) => `<td>${T(y)}</td>`).join("")}</tr>`).join("")}</table>
<div class="sez">Garanzia e qualità</div><p style="color:#3a3f45">Le porte sono garantite 15 anni sulla piena funzionalità dei componenti e sulla qualità della verniciatura, con un controllo di qualità sull'intero processo produttivo, dalla progettazione all'imballo. Tutti i prodotti sono certificati presso laboratori nazionali e internazionali.</p>
<div class="sez">Riconoscimenti</div><ul class="punti"><li>2018 · Oscar del Serramento, categoria «Porte d'ingresso», con le serie a cerniere a scomparsa e a bilico</li><li>2019 · Premio per il «Miglior prodotto finito» con la serie a bilico</li><li>2022 · Oscar del Serramento, categoria «Effortless», con un modello della linea Effect</li><li>2025 · Awards del Serramento, «Porte d'ingresso e portoni da garage», con un modello della linea Pure</li></ul>`, { testa: "A confronto" });
}
function glossario() {
  const g: [string, string][] = [
    ["Taglio termico", "Una barriera isolante inserita nel profilo di alluminio, che impedisce al freddo di passare dall'esterno all'interno."], ["Ud", "Trasmittanza termica della porta intera: più è bassa, meno calore disperde."],
    ["Classe RC", "Resistenza all'effrazione secondo la norma EN 1627: RC2, RC3 e RC4 indicano attrezzi e tempi di attacco sempre più impegnativi."], ["Complanare", "Anta e telaio a filo: nessun gradino fra i due, dentro o fuori."],
    ["Bilico", "Porta che ruota su perni verticali al centro in alto e in basso, anziché sulle cerniere laterali."], ["Cerniere a scomparsa", "Cerniere nascoste nel profilo: all'esterno non si vedono, e l'anta si apre a 180°."],
    ["Fianco luce / sopraluce", "Vetri fissi o apribili ai lati o sopra la porta, per fare entrare più luce."], ["Wasistas", "Apertura a ribalta, con la cerniera sul lato basso."],
    ["Vetrocamera", "Più lastre separate da camere d'aria o di gas: isolano dal freddo e dai rumori."], ["Stratificato 33.1", "Due lastre unite da una pellicola: se si rompe, i frammenti restano attaccati."],
    ["Texture (R TX)", "Verniciatura a polvere goffrata, più resistente ai graffi e più piacevole al tatto delle finiture lisce."], ["Cilindro frizionato", "Cilindro di sicurezza con frizione: se si tenta di forzarlo, resta libero e non trasmette il movimento alla serratura."],
  ];
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole del portoncino</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${g.map(([t, s]) => `<div class="box"><b>${T(t)}</b><span>${T(s)}</span></div>`).join("")}</div>`, { testa: "Glossario" });
}
async function retro() {
  return pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("121-805", 1800)});background-position:center 55%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(31,42,51,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">La porta giusta, su misura per te</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.88;line-height:1.55">Vieni nel nostro showroom o chiedi un sopralluogo: ti aiutiamo a scegliere linea, colori, vetri e accessori, e ti prepariamo un'offerta su misura per la tua casa.</p><div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 8mm;margin-top:9mm">${logo(26)}</div>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 1988 7497 · info@gruppopec.com</p>
<div style="display:inline-block;margin-top:6mm;background:${ARANCIO};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.55">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo portoncini d'ingresso, edizione dicembre 2026. Dati, colori e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });
}

async function main() {
  const L = LINEE;
  const html: string[] = [await copertina(), await manifesto(), scegliere(), await sistema100(), sistema90(), await aperture(), sicurezza(), await tecnologia()];
  html.push(await linea(L.effect), await linea(L.form), await linea(L.materika));
  html.push(await linea(L.vitrum), await galleria("Vitrum: altri modelli", "Linea 04 · Vitrum", "Il vetro cambia forma, posizione e dimensione: riquadri, feritoie, fasce a tutta altezza, anche a due ante.", ["060-411", "060-412", "061-418", "061-419", "063-431", "063-433", "065-440", "065-441", "066-444"], 3, 60, "Vitrum"));
  html.push(await linea(L.lumiere), await linea(L.style), await linea(L.pure));
  html.push(await galleria("Pure: altri modelli", "Linea 07 · Pure", "Fresature, incisioni e decori in rilievo: la linea con più varianti di colore e di disegno.", ["083-531", "083-533", "084-537", "084-538", "085-543", "086-548", "087-554", "090-573", "091-576", "092-582", "092-584", "093-588"], 3, 52, "Pure"));
  html.push(await linea(L.classic), await linea(L.frame), await linea(L.natural));
  html.push(await finiture(), await vetriAccessori(), confronto(), glossario(), await retro());
  if (numero !== PAGINE_ATTESE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_ATTESE}`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo portoncini d'ingresso P&amp;C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
