// Genera il «Catalogo Purafonte» (Ugo 29/12/2026: un catalogo per ognuno dei tre marchi, i dati dal sito del produttore e da purafonte.com).
// Frigogasatori sotto e sopra lavello, sistemi di filtrazione, rubinetti e miscelatori, intelligenza Eco-Logic, casa smart, manutenzione.
// Il produttore non è mai nominato; niente prezzi. Foto in public/immagini/catalogo-purafonte/ (dal sito purafonte.com).
// Uso: npx tsx scripts/listini/genera_catalogo_purafonte.ts  (serve Playwright, pdftoppm, sharp).
// Esce in public/cataloghi/catalogo-purafonte/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-purafonte";
const FILE = `/cataloghi/${SLUG}/Catalogo-Purafonte.pdf`;
const PAGINE_ATTESE = 18;
const TEAL = "#2aa3b6", TEAL_SCURO = "#127788", INK = "#17313b", CHIARO = "#eaf6f8", ACC = "#2c5563";
const D = "immagini/catalogo-purafonte";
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
const logoUri = async () => img("cropped-Logo_PuraFonte_Orizzontale_Icona_Titolo-e1764158285278", 700);
let LOGO = "";
const logo = (h: number) => `<img src="${LOGO}" style="height:${h}mm" alt="Purafonte">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(10)}<span>Catalogo Purafonte · <b>${o.testa}</b></span></div>` : "";
  const piede = o.senzaPiede ? "" : `<div class="foot"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${o.classe ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto } .pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative } .testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #d9ecef; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #7a8a90 } .testa span b { color: ${TEAL_SCURO} }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #d9ecef; padding-top: 2.2mm; font-size: 7.2pt; color: #7a8a90; display: flex; justify-content: space-between; z-index: 5 }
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
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #d9ecef } .dt td:first-child { color: #66767c; width: 44% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*8.8pt); padding: calc(var(--k)*1.9mm) 2.4mm; border-bottom: .3mm solid #d9ecef; vertical-align: top } .tb tr:nth-child(even) td { background: ${CHIARO} } .tb td:first-child { font-weight: 600; color: ${INK} }
.gal { display: grid; gap: 3mm } .gal .im { border-radius: 1.8mm; background: #f3f8f9 center 50%/cover no-repeat }
.grande p { font-size: 11.5pt } .grande .punti li { font-size: 11pt } .grande .sez { font-size: 10pt }
.cifre { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm } .cifre .box { text-align: center } .cifre .box b { font-size: calc(var(--k)*15pt); color: ${TEAL_SCURO}; margin-bottom: 1mm } .cifre .box span { font-size: calc(var(--k)*8pt) }`;

const foto = async (id: string, h: number, pos = "center 50%") =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(id, 900)});background-position:${pos}"></div>`;

// ---------- contenuti ----------
const SCEGLIERE: { titolo: string; testo: string }[] = [
  { titolo: "Dove lo metto?", testo: "Sotto il lavello (Nova Smart, Cosmo, Micro, Silver Flow) lascia il piano libero; sopra il lavello (Spark Duo) è pronto da appoggiare, senza interventi." },
  { titolo: "Che acqua vuoi?", testo: "Liscia a temperatura ambiente con i sistemi di filtrazione; liscia, fredda e frizzante con i frigogasatori." },
  { titolo: "Quanta filtrazione serve?", testo: "Carboni attivi per gusto e cloro, microfiltrazione o ultrafiltrazione per sicurezza in più, osmosi inversa per l'acqua più leggera." },
  { titolo: "Com'è la cucina?", testo: "Il raffreddamento ad acqua di Nova Smart permette di installarla anche in un vano chiuso senza ventilazione; Spark Duo, ad aria, vuole un posto aerato." },
  { titolo: "Quale rubinetto?", testo: "Un rubinetto dedicato all'acqua trattata, oppure un miscelatore che porta in un solo punto acqua calda, fredda e trattata." },
  { titolo: "Casa smart?", testo: "Tutti i modelli dialogano con gli assistenti vocali: «Alexa, acqua gasata» e il rubinetto fa il resto." },
];

const copertina = async () => pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("Bicchiere_Acqua_3", 2000)});background-position:62% 50%"></div>
<div class="velo" style="top:0;height:60mm;background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(255,255,255,0))"></div>
<div class="velo" style="bottom:0;height:150mm;background:linear-gradient(0deg,rgba(9,40,52,.95),rgba(9,40,52,.55) 55%,rgba(9,40,52,0))"></div>
<div style="position:absolute;left:15mm;top:12mm">${logo(16)}</div>
<div style="position:absolute;right:15mm;top:14mm;font-size:8.5pt;color:${ACC};letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo<br><b>Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${TEAL};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.9">Purificatori d'acqua per la casa</div>
<div style="font-size:50pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">Acqua pura<br>quando vuoi</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">Liscia, fresca, gasata o a temperatura ambiente, direttamente dal tuo rubinetto.</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.85)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 016 3002</span><b style="color:#9ee0ea">www.purafonte.com</b></div>`, { classe: "vivo", senzaPiede: true });

const manifesto = async () => pagina(`
<div class="foto" style="height:118mm;background-image:url(${await img("Cucina-moderna-di-gi", 1400)});background-position:center 28%;background-color:#eaf6f8"></div>
<div style="position:absolute;left:0;right:0;top:128mm"><div class="occhiello">Il manifesto</div>
<h1 style="margin-top:1.5mm;font-size:calc(var(--k)*29pt)">L'acqua del rubinetto,<br>finalmente come la vuoi</h1>
<p class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;line-height:1.4;margin-top:5mm;color:#2f4650">Pura Fonte nasce con una missione chiara: rendere l'acqua del rubinetto un bene di qualità, accessibile e rispettoso dell'ambiente.</p>
<p style="margin-top:4mm;color:#44555b">Purificatori modulari e intelligenti, che filtrano l'acqua di casa e la erogano liscia, fresca, gasata o a temperatura ambiente. Tecnologia avanzata e design compatto per migliorare non solo la qualità dell'acqua, ma anche la qualità della vita: meno bottiglie da portare a casa, meno plastica da smaltire, acqua buona sempre pronta.</p>
<div class="cifre" style="margin-top:7mm"><div class="box"><b>4 acque</b><span>liscia, fresca, gasata, a temperatura ambiente</span></div><div class="box"><b>Modulare</b><span>scegli la filtrazione, poi aggiungi la gasatura</span></div><div class="box"><b>Smart</b><span>compatibile con gli assistenti vocali</span></div></div></div>`, { testa: "Il manifesto" });

const perche = async () => pagina(`<div class="occhiello">I vantaggi</div><h1 style="margin-top:1.5mm">Perché non comprare più l'acqua in bottiglia</h1>
<p style="margin-top:3mm;color:#44555b">Un frigogasatore o un sistema di filtrazione trasforma l'acqua di casa in un'acqua sicura, dal gusto migliore e adatta sia a bere sia a cucinare. Meno spesa, meno fatica, meno plastica.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">🌱 Meno plastica</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">Ogni 5 giorni un italiano produce in media circa 1 kg di rifiuti plastici, e l'acqua in bottiglia è fra i maggiori responsabili. Qui la bottiglia non serve.</span></div>
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">💶 Meno spese</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">Niente acquisto ricorrente di casse d'acqua: il costo iniziale si ammortizza nel tempo grazie ai risparmi costanti.</span></div>
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">💪 Meno fatica</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">Niente più bottiglie pesanti da trasportare e da tenere in casa o in magazzino: l'acqua è già nel rubinetto.</span></div>
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">🔧 Elettrodomestici più longevi</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">Un'acqua filtrata riduce calcare e impurità, limitando guasti e manutenzioni.</span></div>
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">😋 Gusto migliore</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">I filtri eliminano cloro, odori, sedimenti e sostanze indesiderate: l'acqua è leggera e gradevole.</span></div>
<div class="box" style="padding:4.5mm 5mm"><b style="font-size:calc(var(--k)*11pt)">🛡️ Sicurezza</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">Filtrazione avanzata per un'acqua sicura ogni giorno, anche per le esigenze più delicate.</span></div></div>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:6mm">${await foto("l-acqua-sta-versando-da-un-rubinetto-un-bicchiere", 62, "center 45%")}${await foto("goccia-d-acqua-realistica-con-un-ecosistema1-scaled", 62, "center 55%")}</div>`, { testa: "I vantaggi" });

const scegliere = async () => pagina(`<div class="occhiello">Per orientarsi</div><h1 style="margin-top:1.5mm">Sei domande per scegliere</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:7mm">${SCEGLIERE.map((s, i) => `<div class="box" style="padding:4.5mm 5mm"><div class="serif" style="font-size:24pt;color:${TEAL};line-height:1">${i + 1}</div><b style="font-size:calc(var(--k)*11pt);margin-top:1.5mm">${T(s.titolo)}</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">${T(s.testo)}</span></div>`).join("")}</div>
<div class="nota" style="margin-top:6mm">Non sei sicuro? Chiedi la consulenza gratuita: un nostro incaricato ascolta le tue esigenze, guarda la tua cucina e ti propone la soluzione più adatta, senza impegno.</div>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:8mm">${await foto("PF-04_Pura_Fonte_NOVA_SMART_2", 70, "center 45%")}${await foto("PF_09_Miscelatore_3_VIE_DUAL_2", 70, "center 40%")}${await foto("PF-01_Pura_Fonte_MICRO_2", 70, "center 45%")}</div>`, { testa: "Come scegliere" });

// schema di funzionamento: acqua di rete → filtrazione → raffreddamento → gasatura → rubinetto
const SCHEMA = `<svg viewBox="0 0 560 150" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">
${[["Acqua di rete", "dal tuo impianto", "#cfe6ea"], ["Filtrazione", "carboni · osmosi", TEAL], ["Raffreddamento", "fredda o ambiente", "#7fc7d3"], ["Gasatura", "liscia o frizzante", "#5bb5c4"], ["Rubinetto", "dedicato o miscelatore", "#cfe6ea"]].map(([t, s, c], i) => `<g transform="translate(${4 + i * 114},34)"><rect width="92" height="64" rx="8" fill="${c}"/><text x="46" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${t}</text><text x="46" y="46" text-anchor="middle" font-size="7.4" fill="${ACC}">${s}</text></g>`).join("")}
${[0, 1, 2, 3].map((i) => `<path d="M${98 + i * 114} 66 l14 0 m-4 -4 l4 4 l-4 4" stroke="${ACC}" stroke-width="2" fill="none"/>`).join("")}
<text x="280" y="128" text-anchor="middle" font-size="10.5" fill="${ACC}">Scegli il modulo di filtrazione, poi aggiungi la gasatura: il sistema cresce con le tue esigenze.</text></svg>`;
const funziona = async () => pagina(`<div class="occhiello">Come funziona</div><h1 style="margin-top:1.5mm">Un sistema modulare</h1>
<p style="margin-top:3mm;color:#44555b">I purificatori Purafonte sono modulari: si sceglie il modulo di filtrazione che serve alla propria acqua e, se si vuole, si unisce il modulo per la gasatura. Così si arriva esattamente all'acqua che piace.</p>
<div style="margin-top:5mm;background:${CHIARO};border-radius:2mm;padding:4mm">${SCHEMA}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:2mm"><div><div class="sez">Le filtrazioni</div><ul class="punti"><li><b>Carboni attivi:</b> migliorano gusto e odore e riducono il cloro</li><li><b>Microfiltrazione e ultrafiltrazione:</b> trattengono impurità e sedimenti</li><li><b>Osmosi inversa:</b> l'acqua più leggera, con membrane che durano fino a 5 anni</li></ul></div>
<div><div class="sez">Le acque</div><ul class="punti"><li><b>Liscia</b> a temperatura ambiente</li><li><b>Liscia fredda</b></li><li><b>Frizzante fredda</b>, con il livello di gasatura che preferisci</li></ul></div></div>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:5mm">${await foto("PF-04_Pura_Fonte_NOVA_SMART_1", 62, "center 45%")}${await foto("PF-05_Pura_Fonte_SPARK_DUO_1", 62, "center 45%")}${await foto("PF-01_Pura_Fonte_MICRO_1", 62, "center 45%")}</div>`, { testa: "Come funziona" });

const frigogasatori = async () => pagina(`<div class="occhiello">Frigogasatori</div><h1 style="margin-top:1.5mm">Acqua filtrata, fresca e frizzante</h1>
<p style="margin-top:3mm;color:#44555b">Raffreddano e gasano l'acqua di casa al momento dell'erogazione: freschezza e qualità costanti, senza portare in casa neanche una bottiglia.</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:5mm">
${await [["COSMO03L-1024x819-2", "Cosmo Touch", "Sotto lavello, osmosi inversa", "Compatto, con tecnologia ad osmosi inversa: acqua filtrata naturale, fredda e frizzante, con prestazioni costanti e connettività avanzata."],
["PF-04_Pura_Fonte_NOVA_SMART_2", "Nova Smart", "Sotto lavello, microfiltrazione", "Compatto, tecnologico e sicuro: microfiltrazione integrata, raffreddamento ad acqua e gestione elettronica con LED."],
["PF-05_Pura_Fonte_SPARK_DUO_2", "Spark Duo", "Sopra lavello, plug-and-play", "Erogatore di ultima generazione, silenziosissimo, da appoggiare sul piano senza interventi strutturali."]].map(async ([f, n, s, d]) => `<div><div class="gal">${await foto(f, 58, "center 45%")}</div><div style="margin-top:2mm"><b style="font-size:calc(var(--k)*12pt);color:${INK}">${n}</b><div style="font-size:calc(var(--k)*8.4pt);color:${TEAL_SCURO};font-weight:700;margin-top:.4mm">${s}</div><p style="font-size:calc(var(--k)*8.8pt);margin-top:1.2mm;color:#44555b">${d}</p></div></div>`).reduce<Promise<string>>(async (a, b) => (await a) + (await b), Promise.resolve(""))}
</div>
<table class="tb" style="margin-top:6mm"><tr><th></th><th>Cosmo Touch</th><th>Nova Smart</th><th>Spark Duo</th></tr>
<tr><td>Installazione</td><td>Sotto lavello</td><td>Sotto lavello</td><td>Sopra lavello</td></tr>
<tr><td>Filtrazione</td><td>Osmosi inversa</td><td>Microfiltrazione integrata</td><td>Filtrazione esterna modulare</td></tr>
<tr><td>Raffreddamento</td><td>—</td><td>Ad acqua (anche in vano chiuso)</td><td>Ad aria (zona ventilata)</td></tr>
<tr><td>Acque</td><td>Naturale, fredda, frizzante</td><td>Naturale, fredda, frizzante</td><td>Naturale, fredda, frizzante</td></tr>
<tr><td>Rubinetto</td><td>Dedicato</td><td>Dedicato o miscelatore</td><td>Bocchetta integrata</td></tr>
<tr><td>Smart</td><td>Connettività avanzata</td><td>Comandi vocali</td><td>Comandi vocali</td></tr></table>`, { testa: "Frigogasatori" });

const prodotto = async (o: { chiave: string; nome: string; tipo: string; claim: string; testo: string; punti: string[]; dati: string[][]; foto: string[]; hero: string; eco: string[]; sez: string }) =>
  pagina(`<div class="occhiello">${T(o.sez)}</div><h1 style="margin-top:1.5mm">${T(o.nome)}</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${TEAL_SCURO};margin-top:1mm">${T(o.tipo)}</div>
<div style="display:grid;grid-template-columns:78mm 1fr;gap:7mm;margin-top:4mm"><div><div class="gal">${await foto(o.hero, 92, "center 45%")}</div></div>
<div><p style="color:#2f4650;font-weight:600">${T(o.claim)}</p><p style="margin-top:2mm;color:#44555b">${T(o.testo)}</p><table class="dt" style="margin-top:3mm">${o.dati.map(([a, b]) => `<tr><td>${T(a)}</td><td>${T(b)}</td></tr>`).join("")}</table></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Perché sceglierlo</div><ul class="punti">${o.punti.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div>
<div><div class="sez">Intelligenza Eco-Logic</div><ul class="punti">${o.eco.map((p) => `<li>${T(p)}</li>`).join("")}</ul></div></div>
<div class="gal" style="grid-template-columns:repeat(${o.foto.length},1fr);margin-top:5mm">${(await Promise.all(o.foto.map((f) => foto(f, 46, "center 45%")))).join("")}</div>`, { testa: o.nome });

const NOVA = { chiave: "nova", nome: "Nova Smart", sez: "Frigogasatore sotto lavello", tipo: "Microfiltrazione integrata, fredda e gasata",
  claim: "La soluzione completa e affidabile per chi vuole acqua filtrata naturale, fredda e frizzante.",
  testo: "Unisce microfiltrazione, raffreddamento ad acqua e gestione elettronica con LED: eroga acqua con continuità, silenziosità e controllo intuitivo. Si abbina a rubinetti dedicati, monoforo con doccetta estraibile, da installare accanto al miscelatore per l'erogazione esclusiva delle acque filtrate.",
  dati: [["Installazione", "Sotto lavello"], ["Filtrazione", "Microfiltrazione integrata"], ["Raffreddamento", "Ad acqua"], ["Acque", "Naturale, fredda, frizzante"], ["Comandi", "Tastierino con LED e codice colore"]],
  punti: ["Raffreddamento ad acqua: si installa anche in vani chiusi senza ventilazione, con meno rumore", "Selezione ON/OFF dal tastierino elettronico con LED: lo stato è chiaro a colpo d'occhio", "Rubinetto con canna progettata per acque filtrate: previene batteri e mucillagini nel condotto", "Connettività smart: diagnostica, aggiornamenti firmware e comandi vocali"],
  eco: ["Logical Energy Saving: consumi ridotti, con stand-by e auto-spegnimento", "Logical Anti-Leaking PLUS: rileva eventuali perdite fra dispenser e rubinetto", "Logical Soda Control PLUS: niente erogazioni anomale; blocca la gasatura se manca la CO₂", "Filtro gestito su due livelli: segnalazione di esaurimento oppure blocco dell'erogazione"],
  foto: ["PF-04_Pura_Fonte_NOVA_SMART_1", "PF-04_Pura_Fonte_NOVA_SMART_3", "PF_07_Miscelatore_5_VIE_ESTRAIBILE_2"], hero: "PF-04_Pura_Fonte_NOVA_SMART_2" };
const SPARK = { chiave: "spark", nome: "Spark Duo", sez: "Frigogasatore sopra lavello", tipo: "Il dispenser plug-and-play, silenzioso ed elegante",
  claim: "Acqua filtrata naturale, refrigerata e frizzante, con un funzionamento estremamente silenzioso.",
  testo: "Un erogatore di ultima generazione dal design moderno: si appoggia sul piano e funziona subito, senza interventi strutturali. Un pannello elettronico intuitivo lo rende compatibile con gli assistenti vocali, e la filtrazione esterna modulare si adatta alle caratteristiche dell'acqua locale.",
  dati: [["Installazione", "Sopra lavello, esterna"], ["Filtrazione", "Esterna, modulare"], ["Raffreddamento", "Ad aria (zona ventilata)"], ["Acque", "Naturale, fredda, frizzante"], ["Gestione", "Pannello elettronico"]],
  punti: ["Pronto all'uso: niente opere murarie né interventi sul mobile", "Bocchetta integrata che massimizza la gasatura; senza lunghe tubazioni l'acqua esce sempre alla temperatura giusta", "Sistema di filtrazione esterno personalizzabile sulla tua acqua", "Dispositivo IoT per la casa intelligente, con aggiornamento del firmware e comandi vocali"],
  eco: ["Logical Energy Saving e Logical Hardware Security: consumi ridotti e componenti protetti", "Stand-by e auto-spegnimento quando non è in uso", "Logical Anti-Leaking PLUS: monitoraggio costante delle perdite", "Diagnostic Control Safe e Color Code System: diagnostica segnalata dai colori dei LED"],
  foto: ["PF-05_Pura_Fonte_SPARK_DUO_1", "PF-05_Pura_Fonte_SPARK_DUO_3", "PF_06_Rubinetto_3_VIE_MONO_2"], hero: "PF-05_Pura_Fonte_SPARK_DUO_2" };

const cosmo = async () => pagina(`<div class="occhiello">Frigogasatore sotto lavello</div><h1 style="margin-top:1.5mm">Cosmo Touch</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${TEAL_SCURO};margin-top:1mm">Osmosi inversa, fredda e gasata, in pochi centimetri</div>
<div style="display:grid;grid-template-columns:82mm 1fr;gap:7mm;margin-top:4mm"><div style="background:#eef2f3;border-radius:2mm;padding:3mm">${await foto("COSMO03L-1024x819-2", 80, "center")}</div>
<div><p style="color:#2f4650;font-weight:600">Un frigogasatore compatto con tecnologia ad osmosi inversa, pensato per l'installazione sotto lavello.</p><p style="margin-top:2mm;color:#44555b">Offre acqua filtrata naturale, fredda e frizzante con prestazioni costanti e connettività avanzata. L'osmosi inversa rende l'acqua particolarmente leggera, e il design compatto lascia il vano sotto il lavello quasi libero.</p>
<table class="dt" style="margin-top:3mm"><tr><td>Installazione</td><td>Sotto lavello</td></tr><tr><td>Filtrazione</td><td>Osmosi inversa</td></tr><tr><td>Acque</td><td>Naturale, fredda, frizzante</td></tr><tr><td>Rubinetto</td><td>Dedicato, nero o satinato</td></tr><tr><td>Connettività</td><td>Avanzata</td></tr></table></div></div>
<div class="sez">Perché sceglierlo</div><ul class="punti"><li>L'acqua più leggera e gradevole: osmosi inversa a portata di rubinetto</li><li>Fredda e frizzante a comando, senza bottiglie e senza ingombri sul piano</li><li>Prestazioni costanti nel tempo, con gestione elettronica del sistema</li><li>Abbinabile ai rubinetti E-Tap e ai miscelatori della gamma</li></ul>
<div class="box" style="margin-top:5mm"><b>Sempre sotto controllo</b><span>Il sistema è predisposto per dialogare con dispositivi esterni, per la diagnostica e il controllo domotico, ed è compatibile con gli assistenti vocali.</span></div>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:5mm">${await foto("PF_06_Rubinetto_3_VIE_MONO_2", 52, "center 40%")}${await foto("PF_09_Miscelatore_3_VIE_DUAL_2", 52, "center 40%")}</div>`, { testa: "Cosmo Touch" });

const filtrazione = async () => pagina(`<div class="occhiello">Sistemi di filtrazione</div><h1 style="margin-top:1.5mm">Acqua liscia, più pura e sicura</h1>
<p style="margin-top:3mm;color:#44555b">Eliminano cloro, sedimenti e sostanze indesiderate: l'acqua è più leggera e gradevole, perfetta per bere e per cucinare, e protegge anche gli elettrodomestici. Si installano sotto il lavello e erogano acqua liscia a temperatura ambiente da un rubinetto inox dedicato.</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:5mm">
${(await Promise.all([["PF-01_Pura_Fonte_MICRO_2", "Micro", "Osmosi inversa (nanofiltrazione)", "Compatto, sotto lavello o zoccolo, in verticale o in orizzontale. Acqua liscia leggera e gradevole, con rubinetto inox dedicato incluso."],
["PF-01_Pura_Fonte_MICRO_3", "Silver Flow", "Carboni attivi, anche ultrafiltrazione", "Sistema sotto lavello compatto a carboni attivi, con possibilità di ultrafiltrazione e gestione elettronica del filtro."],
["Clik-Micro-02AG-LCD-1", "Crystal", "Filtrazione domestica compatta", "L'innovativo sistema di filtrazione compatto per chi desidera acqua di altissima qualità direttamente dal rubinetto di casa."]].map(async ([f, n, s, d]) => `<div><div class="gal">${await foto(f, 56, "center 45%")}</div><div style="margin-top:2mm"><b style="font-size:calc(var(--k)*12pt);color:${INK}">${n}</b><div style="font-size:calc(var(--k)*8.4pt);color:${TEAL_SCURO};font-weight:700;margin-top:.4mm">${s}</div><p style="font-size:calc(var(--k)*8.8pt);margin-top:1.2mm;color:#44555b">${d}</p></div></div>`))).join("")}</div>
<div class="sez">Cosa fanno</div><ul class="punti"><li>Eliminano cloro, odori, impurità e sedimenti, senza alterare i sali minerali (prefiltrazione a carboni attivi)</li><li>Sicurezza e salute: acqua pulita e delicata anche per le esigenze più sensibili</li><li>Riducono l'acquisto di bottiglie di plastica e proteggono gli elettrodomestici dal calcare</li><li>Centralina elettronica con avvisi per anomalie, allagamenti ed esaurimento del filtro</li></ul>
<div class="box" style="margin-top:4mm"><b>Si può aggiungere la gasatura</b><span>I sistemi di filtrazione sono il primo modulo: in un secondo momento si può passare a un frigogasatore per avere anche acqua fredda e frizzante.</span></div>`, { testa: "Filtrazione" });

const micro = async () => pagina(`<div class="occhiello">Sistema di filtrazione</div><h1 style="margin-top:1.5mm">Micro</h1>
<div class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;color:${TEAL_SCURO};margin-top:1mm">Osmosi inversa compatta, sempre sotto controllo</div>
<div style="display:grid;grid-template-columns:78mm 1fr;gap:7mm;margin-top:4mm"><div class="gal">${await foto("PF-01_Pura_Fonte_MICRO_1", 92, "center 45%")}</div>
<div><p style="color:#2f4650;font-weight:600">Un sistema compatto di nanofiltrazione con osmosi inversa, per l'installazione sotto lavello.</p><p style="margin-top:2mm;color:#44555b">Garantisce acqua liscia filtrata a temperatura ambiente, sempre leggera e gradevole. L'acqua trattata esce da un rubinetto inox a 1 via, dedicato e incluso, affiancato a quello già presente sul lavello.</p>
<table class="dt" style="margin-top:3mm"><tr><td>Installazione</td><td>Sotto lavello o zoccolo, verticale o orizzontale</td></tr><tr><td>Prefiltrazione</td><td>Carboni attivi batteriostatici 0,5 micron</td></tr><tr><td>Filtri</td><td>Da sostituire ogni 12.000 litri</td></tr><tr><td>Membrane</td><td>Durata fino a 5 anni</td></tr><tr><td>Acqua</td><td>Liscia a temperatura ambiente</td></tr></table></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Perché sceglierlo</div><ul class="punti"><li>Compatto: sta anche nello zoccolo della cucina</li><li>Sgancio rapido dei filtri: manutenzione semplice e veloce</li><li>Avvisi automatici per anomalie, allagamenti e filtro esaurito</li><li>Predisposto per la diagnostica in cloud e il controllo IoT</li></ul></div>
<div><div class="sez">Intelligenza Eco-Logic</div><ul class="punti"><li>Logical Energy Saving Plus con stand-by e auto-spegnimento</li><li>Logical Hardware Security per proteggere i componenti</li><li>Diagnostic Control Safe e Color Code System</li><li>Filtro su due livelli: solo segnalazione o blocco dell'erogazione</li></ul></div></div>
<div class="gal" style="grid-template-columns:1fr 1fr 1fr;margin-top:5mm">${await foto("PF-01_Pura_Fonte_MICRO_2", 46, "center 45%")}${await foto("PF-01_Pura_Fonte_MICRO_3", 46, "center 45%")}${await foto("Clik-Micro-02AG-LCD-1", 46, "center")}</div>`, { testa: "Micro" });

const rubinetti = async () => pagina(`<div class="occhiello">Rubinetti e miscelatori</div><h1 style="margin-top:1.5mm">Il punto da cui esce l'acqua giusta</h1>
<p style="margin-top:3mm;color:#44555b">Un rubinetto dedicato all'acqua trattata, oppure un miscelatore che porta in un solo punto acqua calda, fredda e trattata. In acciaio inox satinato, con linee pulite e compatte.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:5mm">
${(await Promise.all([["PF_06_Rubinetto_3_VIE_MONO_2", "Rubinetto 3 vie mono", "Canna a «C», con comandi E-Tap", "La scelta pratica ed elegante per gestire acqua calda, fredda e trattata da un unico punto, con linee pulite e compatte."],
["PF_09_Miscelatore_3_VIE_DUAL_2", "Miscelatore 3 vie Dual", "Bicomando in inox satinato", "Unisce eleganza e funzionalità: acqua calda, fredda e trattata da un unico punto."],
["PF_08_Miscelatore_3_VIE_SHOWER_2", "Miscelatore 3 vie Shower", "Con doccetta flessibile", "Libertà di movimento grazie alla doccetta flessibile integrata, con una finitura inox satinata resistente e raffinata."],
["PF_07_Miscelatore_5_VIE_ESTRAIBILE_2", "Miscelatore 5 vie estraibile", "Comandi digitali E-Tap", "Porta la tecnologia in cucina: cinque funzioni in un solo rubinetto, con doccetta estraibile e comandi digitali."]].map(async ([f, n, s, d]) => `<div style="display:grid;grid-template-columns:44mm 1fr;gap:4mm;align-items:center"><div class="gal">${await foto(f, 44, "center 40%")}</div><div><b style="font-size:calc(var(--k)*11pt);color:${INK}">${n}</b><div style="font-size:calc(var(--k)*8.2pt);color:${TEAL_SCURO};font-weight:700;margin-top:.4mm">${s}</div><p style="font-size:calc(var(--k)*8.6pt);margin-top:1mm;color:#44555b">${d}</p></div></div>`))).join("")}</div>
<div class="sez">I comandi E-Tap</div><ul class="punti"><li>I rubinetti E-Tap hanno comandi elettronici: si sceglie l'acqua con un tocco e la centralina di controllo gestisce l'erogazione</li><li>Anche in versione meccanica a 1 o 2 vie, per chi preferisce i comandi tradizionali</li><li>Canna progettata per le acque filtrate, per prevenire batteri e mucillagini nel condotto</li><li>Si abbinano a tutti i frigogasatori e ai sistemi di filtrazione della gamma</li></ul>
<div class="gal" style="grid-template-columns:1fr 1fr;margin-top:4mm">${await foto("Bicchiere_Acqua_3", 40, "center 50%")}${await foto("l-acqua-sta-versando-da-un-rubinetto-un-bicchiere", 40, "center 40%")}</div>`, { testa: "Rubinetti e miscelatori" });

const ecologic = () => pagina(`<div class="occhiello">Intelligenza</div><h1 style="margin-top:1.5mm">Eco-Logic: il cervello dei purificatori</h1>
<p style="margin-top:3mm;color:#44555b">Eco-Logic è la famiglia di funzioni intelligenti che monitorano ogni parametro dell'apparecchio e ne ottimizzano il funzionamento: più efficienza e sicurezza, meno consumi e meno usura.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm">
${[["Logical Energy Saving", "Riduce i consumi: l'apparecchio va in stand-by dopo un tempo di inutilizzo e si spegne dopo uno più lungo, calcolato sulle abitudini."], ["Logical Hardware Security", "Protegge i componenti interni (ventola, serpentine, compressore, parti elettriche) limitandone l'usura."],
["Logical Anti-Leaking PLUS", "Controllo combinato che rileva le perdite fra il dispenser e il rubinetto, e quelle all'esterno."], ["Logical Soda Control PLUS", "Evita erogazioni anomale (solo CO₂, acqua non gasata quando si seleziona frizzante), blocca la gasatura senza CO₂ e mantiene la portata costante."],
["Logical Pressure Control", "Tiene sotto controllo la pressione per un'erogazione regolare e sicura."], ["Direct Steril Water", "Pensata per mantenere l'acqua igienica fino al punto di erogazione."],
["Diagnostic Control Safe", "Diagnostica continua delle anomalie dell'apparecchio."], ["Color Code System", "I LED cambiano colore e dicono subito lo stato del sistema: tutto in ordine, filtro in esaurimento, anomalia."]].map(([t, s]) => `<div class="box" style="padding:3.6mm 4.4mm"><b style="font-size:calc(var(--k)*10.5pt)">${T(t)}</b><span style="font-size:calc(var(--k)*9pt);margin-top:.8mm">${T(s)}</span></div>`).join("")}</div>
<div class="sez">Gestione del filtro su due livelli</div><p style="color:#44555b">Il sistema controlla l'autonomia del filtro e può limitarsi a segnalare l'esaurimento oppure bloccare l'erogazione, subito o in ritardo, per garantire sempre la massima qualità dell'acqua.</p>
<p class="nota">Le funzioni disponibili dipendono dal modello: vedi la scheda di ogni prodotto.</p>`, { testa: "Eco-Logic" });

const smart = async () => pagina(`<div class="foto" style="height:112mm;background-image:url(${await img("Acqua_Pura_Fonte_2-scaled", 1800)});background-position:center 50%;background-color:#d6eef2"></div>
<div style="position:absolute;left:15mm;right:15mm;top:44mm"><div class="serif" style="font-size:36pt;font-style:italic;color:${INK};line-height:1.1;text-align:center">«Alexa, acqua gasata»</div></div>
<div style="position:absolute;left:15mm;right:15mm;top:122mm"><div class="occhiello">Casa smart</div><h1 style="margin-top:1.5mm;font-size:calc(var(--k)*25pt)">Comandi vocali e aggiornamenti da sola</h1>
<p style="margin-top:3mm;color:#44555b">I purificatori Purafonte sono dispositivi IoT pronti per la casa intelligente: comunicano con sistemi esterni per la diagnostica e il controllo domotico e sono compatibili con gli assistenti vocali Amazon Echo (Alexa). Basta chiedere e dal rubinetto esce l'acqua fresca e gasata al livello che preferisci.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm"><div><div class="sez">Cosa puoi fare</div><ul class="punti"><li>Chiedere a voce acqua liscia, fredda o gasata</li><li>Controllare lo stato dell'apparecchio e del filtro</li><li>Ricevere la diagnostica in cloud</li><li>Integrarlo con altri dispositivi della casa</li></ul></div>
<div><div class="sez">Sempre aggiornato</div><ul class="punti"><li>Aggiornamenti del firmware in modalità wireless</li><li>Nessuna applicazione pesante da installare sullo smartphone</li><li>Gestione semplice e intuitiva, anche per chi non ama la tecnologia</li></ul></div></div></div>
<div class="gal" style="position:absolute;left:15mm;right:15mm;top:222mm;grid-template-columns:1fr 1fr 1fr">${await foto("PF-05_Pura_Fonte_SPARK_DUO_1", 58, "center 45%")}${await foto("PF-04_Pura_Fonte_NOVA_SMART_2", 58, "center 45%")}${await foto("PF_08_Miscelatore_3_VIE_SHOWER_2", 58, "center 40%")}</div>`, { classe: "vivo grande", testa: undefined });

const manutenzione = async () => pagina(`<div class="occhiello">Installazione e manutenzione</div><h1 style="margin-top:1.5mm">Pensati per durare, facili da mantenere</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:4mm"><div><div class="sez">L'installazione</div><ul class="punti"><li>Consulenza gratuita e sopralluogo nella tua cucina</li><li>Installazione a cura della nostra squadra, sotto o sopra il lavello</li><li>Rubinetto dedicato accanto al miscelatore esistente</li><li>Collaudo e spiegazione dell'uso</li></ul></div>
<div><div class="sez">La manutenzione</div><ul class="punti"><li>Manutenzione programmata dei filtri</li><li>Sgancio rapido: la sostituzione è veloce</li><li>Avvisi automatici di filtro in esaurimento</li><li>Assistenza dal nostro showroom di Rosta (TO)</li></ul></div></div>
<div class="gal" style="grid-template-columns:2fr 1fr;margin-top:4mm">${await foto("PF-04_Pura_Fonte_NOVA_SMART_3", 64, "center 40%")}${await foto("PF-01_Pura_Fonte_MICRO_3", 64, "center 45%")}</div>
<div class="sez">Filtri e accessori di ricambio</div><ul class="punti"><li><b>Filtri di ricambio:</b> a carbone attivo, per sedimenti e per l'affinamento, da sostituire alle scadenze indicate (per il sistema Micro, ogni 12.000 litri)</li><li><b>Cilindro di CO₂ da 1 kg</b> e kit di installazione per i frigogasatori: si sostituisce quando è finito</li><li><b>Rubinetti e miscelatori</b> di ricambio e centraline di controllo E-Tap</li></ul>
<div class="box" style="margin-top:4mm"><b>Ti ricordiamo noi</b><span>Il cambio dei filtri si programma: ti avvisiamo prima della scadenza e fissiamo l'intervento insieme a te.</span></div>`, { testa: "Installazione e manutenzione" });

const confronto = () => pagina(`<div class="occhiello">A confronto</div><h1 style="margin-top:1.5mm">Tutta la gamma in una tabella</h1>
<table class="tb" style="margin-top:6mm"><tr><th>Modello</th><th>Tipo</th><th>Installazione</th><th>Filtrazione</th><th>Acque</th></tr>
<tr><td>Cosmo Touch</td><td>Frigogasatore</td><td>Sotto lavello</td><td>Osmosi inversa</td><td>Naturale, fredda, frizzante</td></tr>
<tr><td>Nova Smart</td><td>Frigogasatore</td><td>Sotto lavello</td><td>Microfiltrazione integrata</td><td>Naturale, fredda, frizzante</td></tr>
<tr><td>Spark Duo</td><td>Frigogasatore</td><td>Sopra lavello</td><td>Esterna, modulare</td><td>Naturale, fredda, frizzante</td></tr>
<tr><td>Micro</td><td>Filtrazione</td><td>Sotto lavello o zoccolo</td><td>Osmosi inversa (nano)</td><td>Liscia ambiente</td></tr>
<tr><td>Silver Flow</td><td>Filtrazione</td><td>Sotto lavello</td><td>Carboni attivi, ultra opzionale</td><td>Liscia ambiente</td></tr>
<tr><td>Crystal</td><td>Filtrazione</td><td>Sotto lavello</td><td>Compatta</td><td>Liscia ambiente</td></tr></table>
<div class="sez">Rubinetti e miscelatori</div><table class="tb"><tr><th>Modello</th><th>Funzioni</th><th>Particolarità</th></tr>
<tr><td>Rubinetto 3 vie mono</td><td>Calda, fredda, trattata</td><td>Canna a «C», comandi E-Tap</td></tr><tr><td>Miscelatore 3 vie Dual</td><td>Calda, fredda, trattata</td><td>Bicomando, inox satinato</td></tr>
<tr><td>Miscelatore 3 vie Shower</td><td>Calda, fredda, trattata</td><td>Doccetta flessibile</td></tr><tr><td>Miscelatore 5 vie estraibile</td><td>Cinque funzioni</td><td>Doccetta estraibile, comandi digitali</td></tr></table>
<div class="sez">Caratteristiche comuni</div><ul class="punti"><li>Acqua di rete filtrata, per bere e cucinare</li><li>Gestione elettronica, avvisi e protezione dalle perdite</li><li>Compatibili con gli assistenti vocali</li><li>Consulenza e installazione a cura di Purafonte</li></ul>
<p class="nota">Le caratteristiche tecniche dettagliate di ogni modello sono nella scheda del prodotto e nel manuale d'uso.</p>`, { testa: "Confronto" });

function glossario() {
  const g: [string, string][] = [
    ["Frigogasatore", "Apparecchio che raffredda e gasa l'acqua di casa al momento dell'erogazione."], ["Osmosi inversa", "Filtrazione a membrana che trattiene sali e impurità: l'acqua risulta molto leggera."],
    ["Microfiltrazione", "Filtro che trattiene particelle e sedimenti molto piccoli."], ["Ultrafiltrazione", "Filtrazione ancora più fine, che trattiene anche le impurità più piccole."],
    ["Carboni attivi", "Materiale che assorbe cloro, odori e sapori sgradevoli."], ["Sotto lavello", "Apparecchio nascosto nel mobile: sul piano resta solo il rubinetto."],
    ["Sopra lavello", "Apparecchio da appoggiare sul piano, pronto all'uso."], ["E-Tap", "Rubinetti con comandi elettronici per scegliere il tipo di acqua con un tocco."],
    ["CO₂ alimentare", "L'anidride carbonica che rende frizzante l'acqua, in un piccolo cilindro."], ["IoT", "«Internet of Things»: apparecchi che dialogano con la rete e con altri dispositivi."],
    ["Stand-by", "Modalità di risparmio energetico quando l'apparecchio non viene usato."], ["Batteriostatico", "Trattamento che impedisce ai batteri di moltiplicarsi nel filtro."],
  ];
  return pagina(`<div class="occhiello">Glossario</div><h1 style="margin-top:1.5mm">Le parole dell'acqua</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:5mm">${g.map(([t, s]) => `<div class="box"><b>${T(t)}</b><span>${T(s)}</span></div>`).join("")}</div>`, { testa: "Glossario" });
}

const retro = async () => pagina(`<div class="foto" style="height:150mm;background-image:url(${await img("l-acqua-sta-versando-da-un-rubinetto-un-bicchiere", 1800)});background-position:center 40%"></div>
<div class="velo" style="top:108mm;height:42mm;background:linear-gradient(180deg,rgba(23,49,59,0),${INK})"></div><div class="velo" style="top:150mm;bottom:0;background:${INK}"></div>
<div style="position:absolute;left:15mm;right:15mm;top:132mm;color:#fff;text-align:center"><div class="serif" style="font-size:33pt;font-style:italic;line-height:1.1">Assaggia la differenza</div>
<p style="font-size:11.3pt;margin-top:4mm;opacity:.9;line-height:1.55">Richiedi la consulenza gratuita: un nostro incaricato ascolta le tue esigenze, guarda la tua cucina e ti propone la soluzione più adatta, con un preventivo senza impegno.</p>
<p style="font-size:11.5pt;margin-top:7mm;line-height:1.7;opacity:.92">Showroom: Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 016 3002 · Cell. 393 138 8207 · info@purafonte.com</p>
<div style="display:inline-block;margin-top:6mm;background:${TEAL};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.purafonte.com</div>
<p style="font-size:7.8pt;margin-top:12mm;opacity:.6">Purafonte è un marchio di P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo Purafonte, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });

async function main() {
  LOGO = await logoUri();
  const html: string[] = [await copertina(), await manifesto(), await perche(), await scegliere(), await funziona(), await frigogasatori(), await prodotto(NOVA), await prodotto(SPARK), await cosmo(), await filtrazione(), await micro(), await rubinetti(), ecologic(), await smart(), await manutenzione(), confronto(), glossario(), await retro()];
  if (numero !== PAGINE_ATTESE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_ATTESE}`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo Purafonte</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
