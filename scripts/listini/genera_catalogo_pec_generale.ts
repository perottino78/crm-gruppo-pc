// Genera il «Catalogo P&C» (Ugo 29/12/2026: un catalogo per ognuno dei tre marchi). Sintesi per famiglia dei cataloghi di dettaglio già fatti.
// Fotovoltaico, accumulo, pergola, pompe di calore, climatizzatori, incentivi, CER, noleggio. Mai i produttori dei componenti; niente prezzi.
// Foto in public/immagini/catalogo-pec/ (dal sito di Solaris e dal listino).
// Uso: npx tsx scripts/listini/genera_catalogo_pec_generale.ts  (serve Playwright, pdftoppm, sharp).
// Esce in public/cataloghi/catalogo-pec/ (PDF + copertina.jpg + pagine/p-<n>.jpg).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-pec";
const FILE = `/cataloghi/${SLUG}/Catalogo-PC-generale.pdf`;
const PAGINE_ATTESE = 9;
const TEAL = "#E97B36", TEAL_SCURO = "#C25A1A", INK = "#23272e", CHIARO = "#FDF1E8", ACC = "#4a4f58";
const D = "immagini/catalogo-pec";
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
const logoUri = async () => img("pc_logo", 700);
let LOGO = "";
const logo = (h: number) => `<img src="${LOGO}" style="height:${h}mm" alt="P&C">`;
let numero = 0;
function pagina(corpo: string, o: { classe?: string; senzaPiede?: boolean; testa?: string } = {}): string {
  numero++;
  const testa = o.testa ? `<div class="testa">${logo(11)}<span>Catalogo P&C · <b>${o.testa}</b></span></div>` : "";
  const piede = o.senzaPiede ? "" : `<div class="foot"><span>${PIEDE_PC}</span><b>${numero}</b></div>`;
  return `<section class="pag ${o.classe ?? ""}">${testa}<div class="corpo">${corpo}</div>${piede}</section>`;
}
const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #2a2f35 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; --k: 1; padding: 11mm 15mm 0 15mm; background: #fff }
.pag:last-child { page-break-after: auto } .pag.vivo { padding: 0 } .pag.vivo .corpo { height: 297mm }
.corpo { height: 263mm; overflow: hidden; position: relative } .testa + .corpo { height: 250mm }
.testa { display: flex; justify-content: space-between; align-items: center; height: 13mm; border-bottom: .3mm solid #f0dccd; margin-bottom: 4mm }
.testa span { font-size: 8.2pt; color: #7a8a90 } .testa span b { color: ${TEAL_SCURO} }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; border-top: .3mm solid #f0dccd; padding-top: 2.2mm; font-size: 7.2pt; color: #7a8a90; display: flex; justify-content: space-between; z-index: 5 }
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
.dt { width: 100%; font-size: calc(var(--k)*9pt) } .dt td { padding: calc(var(--k)*1.5mm) 2mm; border-bottom: .3mm solid #f0dccd } .dt td:first-child { color: #66767c; width: 44% } .dt td:last-child { font-weight: 700; color: ${INK} }
.tb { width: 100% }
.tb th { background: ${ACC}; color: #fff; font-size: calc(var(--k)*8.6pt); padding: 2.2mm 2.4mm; text-align: left } .tb td { font-size: calc(var(--k)*8.8pt); padding: calc(var(--k)*1.9mm) 2.4mm; border-bottom: .3mm solid #f0dccd; vertical-align: top } .tb tr:nth-child(even) td { background: ${CHIARO} } .tb td:first-child { font-weight: 600; color: ${INK} }
.gal { display: grid; gap: 3mm } .gal .im { border-radius: 1.8mm; background: #f3f8f9 center 50%/cover no-repeat }
.grande p { font-size: 11.5pt } .grande .punti li { font-size: 11pt } .grande .sez { font-size: 10pt }
.cifre { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm } .cifre .box { text-align: center } .cifre .box b { font-size: calc(var(--k)*15pt); color: ${TEAL_SCURO}; margin-bottom: 1mm } .cifre .box span { font-size: calc(var(--k)*8pt) }`;

const foto = async (id: string, h: number, pos = "center 50%") =>
  `<div class="im" style="height:${h}mm;background-image:url(${await img(id, 900)});background-position:${pos}"></div>`;

// ---------- contenuti ----------
type Cat = { cop: string; titolo: string; pagine: number; testo: string; punti: string[] };
const CAT: Record<string, Cat> = {
  serramenti: { cop: "cop-serramenti", titolo: "Serramenti", pagine: 29, testo: "Finestre e portefinestre in PVC, PVC-alluminio, alluminio, acciaio e legno-alluminio, più gli alzanti scorrevoli, in ordine di prezzo.", punti: ["Optima 70, Zenith, Fidra, Fenix", "Plasma 30 nelle versioni Slim, K e Wood", "Alzanti scorrevoli in quattro materiali"] },
  porte: { cop: "cop-porte", titolo: "Porte interne", pagine: 34, testo: "Diciassette famiglie, dalle ECO alle laccate lucide con vetro fino al raso muro, con finiture, vetri e dieci tipi di apertura.", punti: ["54 modelli, effetto legno e laccati", "Battenti, scorrevoli, a libro, raso muro", "Misure, luce netta e accessori"] },
  blindati: { cop: "cop-blindati", titolo: "Porte blindate", pagine: 21, testo: "Classe 3, classe 4 e due ante, con pannelli esterni e interni, serrature, vetri e controtelai.", punti: ["Cerniere a scomparsa, taglio termico e fuoco", "Pannelli pantografati e per esterni", "Prestazioni e confronto"] },
  portoncini: { cop: "cop-portoncini", titolo: "Portoncini d'ingresso", pagine: 25, testo: "Sistemi 100 e 90 con dieci linee di design, sicurezza RC2-RC4, lettori di impronte e controllo da smartphone.", punti: ["Dieci linee, finiture e vetri", "Bilico fino a 2.100 × 3.400 mm", "Tecnologia e accessori"] },
  tapparelle: { cop: "cop-tapparelle", titolo: "Tapparelle avvolgibili", pagine: 30, testo: "Venti famiglie in PVC, alluminio e acciaio, dai prezzi d'ingresso alle linee di design e di sicurezza, con colori, motori e accessori.", punti: ["Guida alla scelta del motore", "Campionari colori veri", "Serrande, frangisole e minicassonetti"] },
  "tende-interne": { cop: "cop-tende-interne", titolo: "Tende interne", pagine: 25, testo: "Rulli, plissé Eclypser e Fox Garden con diciassette tessuti e i loro colori, comandi, montaggio e misure.", punti: ["Oscuranti, filtranti, screen", "Per vetri e lucernari", "Come si montano"] },
  zanzariere: { cop: "cop-zanzariere", titolo: "Zanzariere", pagine: 25, testo: "Otto famiglie per finestre, porte-finestre e porte: verticali, da incasso, scorrevoli, plissé e antivento.", punti: ["Otto aperture disegnate", "Reti e colori", "Cambio rete e accessori"] },
  persiane: { cop: "cop-persiane", titolo: "Persiane in alluminio", pagine: 17, testo: "Persiane a telaio, genovesi, scorrevoli e scuroni, con sei lamelle, ante e forme, colori e verniciatura.", punti: ["Cinque famiglie", "Garanzia di 30 anni sulla verniciatura", "Campioni colore"] },
  inferriate: { cop: "cop-inferriate", titolo: "Inferriate", pagine: 23, testo: "Quattro collezioni con sistemi di apertura, fisse, spanciate e forme del vano, in classe 3.", punti: ["Trend, Storica, Liberty, Luxury", "Sistemi di apertura", "Certificazioni"] },
  pergole: { cop: "cop-pergole", titolo: "Pergole", pagine: 30, testo: "Tende a pergola, pergole in alluminio e bioclimatiche in ordine di prezzo, con una pagina emozionale e una tecnica per ogni serie.", punti: ["Nuvola, Lucilla, Panarea, Tempra", "Wawe, Rain Cover, Solaria, Cielo, Aurora", "Nubes, la pergola All Season"] },
  tende: { cop: "cop-tende", titolo: "Tende da sole", pagine: 36, testo: "Otto famiglie, trentadue serie: cappottine, a caduta, a bracci, orizzontali, Zip e tenda veranda.", punti: ["Tessuti, comandi e colori", "Fascia di prezzo a pallini", "Confronto fra le serie"] },
  vetrate: { cop: "cop-vetrate", titolo: "Vetrate panoramiche", pagine: 26, testo: "Cinque vetrate dal Fisso alla vetrocamera, con aperture, chiusure, pomoli, vetri e finiture.", punti: ["Scintilla, Brillante, Solco, Book", "Porte a vetro", "Ricambi e manutenzione"] },
  pavimenti: { cop: "cop-pavimenti-galleggianti", titolo: "Pavimenti galleggianti", pagine: 20, testo: "Gres da 20 mm antiscivolo in nove collezioni e tre formati, con piedini, pezzi speciali e posa.", punti: ["Dati tecnici del gres", "Square border, gradone, piscina", "Posa e manutenzione"] },
};
const cartella = (k: string) => k === "pavimenti" ? "catalogo-pavimenti-galleggianti" : `catalogo-${k}`;

let COMPATTA = false;
const scheda = async (k: string) => {
  const c = CAT[k];
  return `<div style="display:grid;grid-template-columns:${COMPATTA ? 21 : 27}mm 1fr;gap:5mm;padding:2.6mm 0;border-bottom:.3mm solid #f0dccd">
<div style="border-radius:1.5mm;overflow:hidden;box-shadow:0 .6mm 2mm rgba(0,0,0,.18);height:${COMPATTA ? 30 : 38}mm;background:#eee center top/cover no-repeat;background-image:url(${await img(c.cop, 500)})"></div>
<div><div style="display:flex;align-items:baseline;justify-content:space-between"><b style="font-size:calc(var(--k)*13pt);color:${INK}">${T2(c.titolo)}</b><span style="font-size:8pt;color:${TEAL_SCURO};font-weight:700">${c.pagine} pagine</span></div>
<p style="font-size:calc(var(--k)*9.2pt);margin-top:1.2mm;color:#4a4f58">${T2(c.testo)}</p>${COMPATTA ? "" : `<div style="font-size:calc(var(--k)*8.4pt);color:#66707a;margin-top:1.4mm">${c.punti.map(T2).join(" · ")}</div>`}</div></div>`;
};
const lista = (v: string[]) => `<ul class="punti" style="margin-top:1.8mm">${v.map((x) => `<li style="font-size:calc(var(--k)*8.6pt)">${T2(x)}</li>`).join("")}</ul>`;
const T2 = (t: string) => esc(t);
const famiglia = async (compatta: boolean, occhiello: string, titolo: string, intro: string, sezioni: [string, string[]][], testa: string) => pagina(`<div class="occhiello">${T2(occhiello)}</div><h1 style="margin-top:1.5mm">${T2(titolo)}</h1><p style="margin-top:2.5mm;color:#4a4f58">${T2(intro)}</p>
${(COMPATTA = compatta, (await Promise.all(sezioni.map(async ([nome, ks]) => `<div class="sez">${T2(nome)}</div>${(await Promise.all(ks.map(scheda))).join("")}`))).join(""))}`, { testa });

const copertina = async () => pagina(`
<div class="foto" style="height:297mm;background-image:url(${await img("hero-pergola", 2000)});background-position:center 50%"></div>
<div class="velo" style="inset:0;top:0;bottom:0;background:linear-gradient(180deg,rgba(255,255,255,.97) 0,rgba(255,255,255,.9) 70mm,rgba(35,39,46,.55) 150mm,rgba(35,39,46,.96) 297mm)"></div>
<div style="position:absolute;left:15mm;top:14mm">${logo(22)}</div>
<div style="position:absolute;right:15mm;top:16mm;font-size:8.5pt;color:${ACC};letter-spacing:1.6px;text-transform:uppercase;text-align:right">Catalogo generale<br><b>Edizione dicembre 2026</b></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:30mm;color:#fff"><div style="width:22mm;height:1.6mm;background:${TEAL};margin-bottom:6mm"></div>
<div style="font-size:10pt;letter-spacing:4px;text-transform:uppercase;font-weight:700;opacity:.92">Serramenti · Pergole · Vetrate · Tende · Zanzariere</div>
<div style="font-size:48pt;font-weight:800;line-height:.98;letter-spacing:-1.5px;margin-top:2mm">Il tuo spazio,<br>fatto bene</div>
<div class="serif" style="font-size:19pt;font-style:italic;line-height:1.35;margin-top:5mm;max-width:165mm">Tutta la gamma P&amp;C in un colpo d'occhio, con un catalogo di dettaglio per ogni prodotto.</div></div>
<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.6pt;color:rgba(255,255,255,.88)"><span>Corso Moncenisio, 28 · Rosta (TO) · Tel. 011 19887497</span><b style="color:${TEAL}">www.gruppopec.com</b></div>`, { classe: "vivo", senzaPiede: true });

const manifesto = async () => pagina(`<div class="occhiello">Il Gruppo</div><h1 style="margin-top:1.5mm">Una casa, tanti mestieri, un solo referente</h1>
<p class="serif" style="font-size:calc(var(--k)*15pt);font-style:italic;line-height:1.4;margin-top:4mm;color:#3a3f48">Dal serramento alla pergola, dalla vetrata alla tenda: progettiamo, forniamo e posiamo, con un unico interlocutore dal primo incontro all'assistenza.</p>
<p style="margin-top:4mm;color:#4a4f58">P&amp;C è la divisione del Gruppo dedicata a infissi, porte, schermature e coperture per casa e azienda, con showroom a Rosta (TO). Ogni prodotto di questo catalogo è raccontato in un catalogo di dettaglio, con configurazioni, finiture e dati tecnici.</p>
<div class="cifre" style="margin-top:6mm"><div class="box"><b>13 cataloghi</b><span>uno per ogni famiglia di prodotti</span></div><div class="box"><b>Posa inclusa</b><span>nostre squadre, dal rilievo alla consegna</span></div><div class="box"><b>Consulenza</b><span>sopralluogo e preventivo gratuiti</span></div></div>
<div class="sez">I marchi del Gruppo</div>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm">
${[["P&C", "Serramenti, pergole, vetrate, tende, zanzariere, blindati…", "cop-serramenti"], ["Solaris", "Fotovoltaico, accumulo, pompe di calore, climatizzatori", "cop-solaris"], ["Purafonte", "Purificatori d'acqua, frigogasatori, rubinetti", "cop-purafonte"]].map(async () => "").length ? "" : ""}</div>
${await (async () => `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm">${(await Promise.all([["P&C", "Serramenti, pergole, vetrate, tende, zanzariere, blindati", "cop-serramenti"], ["Solaris", "Fotovoltaico, accumulo, pompe di calore, climatizzatori", "cop-solaris"], ["Purafonte", "Purificatori d'acqua, frigogasatori e rubinetti", "cop-purafonte"]].map(async ([n, s, c]) => `<div><div style="height:58mm;border-radius:1.5mm;background:#eee center top/cover no-repeat;background-image:url(${await img(c, 500)});box-shadow:0 .6mm 2mm rgba(0,0,0,.18)"></div><b style="display:block;margin-top:2mm;font-size:calc(var(--k)*11pt)">${n}</b><div style="font-size:calc(var(--k)*8.6pt);color:#4a4f58;margin-top:.6mm">${s}</div></div>`))).join("")}</div>`)()}`, { testa: "Il Gruppo" });

const indice = () => pagina(`<div class="occhiello">Indice</div><h1 style="margin-top:1.5mm">Tutti i cataloghi</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:5mm"><div>
<div class="sez">Indoor · Infissi e porte</div><table class="dt"><tr><td>Serramenti</td><td>29 pag.</td></tr><tr><td>Porte interne</td><td>34 pag.</td></tr><tr><td>Porte blindate</td><td>21 pag.</td></tr><tr><td>Portoncini d'ingresso</td><td>25 pag.</td></tr></table>
<div class="sez">Indoor · Schermature e sicurezza</div><table class="dt"><tr><td>Tapparelle avvolgibili</td><td>30 pag.</td></tr><tr><td>Tende interne</td><td>25 pag.</td></tr><tr><td>Zanzariere</td><td>25 pag.</td></tr><tr><td>Persiane in alluminio</td><td>17 pag.</td></tr><tr><td>Inferriate</td><td>23 pag.</td></tr></table></div>
<div><div class="sez">Outdoor · Coperture</div><table class="dt"><tr><td>Pergole</td><td>30 pag.</td></tr><tr><td>Tende da sole</td><td>36 pag.</td></tr><tr><td>Vetrate panoramiche</td><td>26 pag.</td></tr></table>
<div class="sez">Outdoor · Pavimenti</div><table class="dt"><tr><td>Pavimenti galleggianti</td><td>20 pag.</td></tr></table>
<div class="sez">Altri marchi</div><table class="dt"><tr><td>Solaris Fotovoltaico</td><td>17 pag.</td></tr><tr><td>Purafonte</td><td>18 pag.</td></tr></table></div></div>
<div class="box" style="margin-top:8mm"><b>Come si usano</b><span>Ogni catalogo si apre dalla pagina Cataloghi di P&amp;C ONE: si scarica, si manda al cliente con un link o si stampa. I prezzi non sono nei cataloghi: si trovano nel preventivo.</span></div>`, { testa: "Indice" });

const come = () => pagina(`<div class="occhiello">Come lavoriamo</div><h1 style="margin-top:1.5mm">Dal primo incontro alla posa</h1>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:6mm">
${[["Incontro e consulenza", "Ascoltiamo le tue esigenze, in showroom o a casa tua."], ["Rilievo delle misure", "Un nostro tecnico rileva misure e condizioni, senza impegno."], ["Preventivo chiaro", "Offerta dettagliata con prodotti, finiture e condizioni."], ["Ordine e produzione", "Confermi l'ordine e ci occupiamo noi dei fornitori."], ["Posa a regola d'arte", "Squadre nostre, con il cantiere lasciato in ordine."], ["Assistenza e kit", "Ti restiamo vicino con manutenzione e un kit di cura."]].map(([t, s], i) => `<div class="box" style="padding:4.5mm 5mm"><div class="serif" style="font-size:24pt;color:${TEAL};line-height:1">${i + 1}</div><b style="font-size:calc(var(--k)*11pt);margin-top:1.5mm">${T2(t)}</b><span style="font-size:calc(var(--k)*9.2pt);margin-top:1mm">${T2(s)}</span></div>`).join("")}</div>
<div class="sez">Il preventivo</div><p style="color:#4a4f58">Dall'offerta si parte con il pagamento di un acconto alla conferma dell'ordine; per le spese più importanti sono disponibili formule di finanziamento. I dettagli economici sono sempre nel preventivo, mai nei cataloghi.</p>`, { testa: "Come lavoriamo" });

const retro = async () => pagina(`<div class="foto" style="height:297mm;background-image:url(${await img("hero-interno", 1600)});background-position:center top"></div>
<div class="velo" style="inset:0;background:rgba(35,39,46,.93)"></div>
<div style="position:absolute;left:15mm;right:15mm;top:80mm;color:#fff;text-align:center"><div style="display:inline-block;background:#fff;border-radius:3mm;padding:5mm 9mm">${logo(22)}</div>
<div class="serif" style="font-size:34pt;font-style:italic;line-height:1.1;margin-top:12mm">Vieni a trovarci</div>
<p style="font-size:11.5pt;margin-top:5mm;opacity:.92;line-height:1.55">Nel nostro showroom puoi vedere e toccare materiali, finiture e colori, e farti consigliare da chi installa ogni giorno.</p>
<p style="font-size:12pt;margin-top:8mm;line-height:1.7">Corso Moncenisio, 28 · 10090 Rosta (TO)<br>Tel. 011 19887497 · info@gruppopec.com</p>
<div style="display:inline-block;margin-top:7mm;background:${TEAL};color:#fff;font-weight:800;font-size:15pt;padding:3.5mm 9mm;border-radius:10mm">www.gruppopec.com</div>
<p style="font-size:7.8pt;margin-top:14mm;opacity:.65">P&amp;C srl unipersonale · P.IVA 10741080013 · PEC gruppopec@cert.ica-net.it<br>Catalogo generale P&amp;C, edizione dicembre 2026. Dati e immagini indicativi; fa fede la conferma d'ordine.</p></div>`, { classe: "vivo", senzaPiede: true });

async function main() {
  LOGO = await logoUri();
  const html: string[] = [await copertina(), await manifesto(), indice(),
    await famiglia(false, "Indoor", "Infissi e porte", "La barriera fra dentro e fuori: serramenti, porte interne, blindate e portoncini.", [["Infissi", ["serramenti"]], ["Porte", ["porte", "blindati", "portoncini"]]], "Infissi e porte"),
    await famiglia(true, "Indoor", "Schermature e sicurezza", "Tapparelle, tende, zanzariere, persiane e inferriate: comfort, ombra e protezione.", [["Per le finestre", ["tapparelle", "tende-interne", "zanzariere"]], ["Persiane e inferriate", ["persiane", "inferriate"]]], "Schermature e sicurezza"),
    await famiglia(false, "Outdoor", "Pergole e tende da sole", "Vivere all'aperto tutto l'anno: ombra, riparo e comfort per terrazzi e giardini.", [["Coperture", ["pergole", "tende"]]], "Pergole e tende"),
    await famiglia(false, "Outdoor", "Vetrate e pavimenti", "Chiudere senza perdere la vista, e un pavimento che drena e dura.", [["Vetrate", ["vetrate"]], ["Pavimenti", ["pavimenti"]]], "Vetrate e pavimenti"),
    come(), await retro()];
  if (numero !== PAGINE_ATTESE) throw new Error(`numerazione: ${numero} pagine, attese ${PAGINE_ATTESE}`);
  const documento = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Catalogo P&C</title><style>${CSS}</style></head><body>${html.join("")}</body></html>`;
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
