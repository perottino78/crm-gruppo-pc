// Genera il «Catalogo tapparelle P&C» completo per i commerciali (Ugo 17/12/2026: «un catalogo unito di tutto, con motori ecc.»): copertina, indice, riepilogo,
// tutte le famiglie di avvolgibili (alluminio, acciaio, estrusi e sicurezza, PVC), colori, motori con la guida alla scelta, minicassonetti, guide, terminali,
// tappi, accessori e serrande. Nessun prezzo (si vedono nel listino dell'offerta) e il fornitore non è nominato.
// Uso: npx tsx scripts/listini/genera_catalogo_tapparelle.ts   (serve Playwright e pdftoppm; le foto delle famiglie e i dati vengono da
// scripts/listini/estrai_catalogo_tapparelle.py, già eseguito: public/immagini/tapparelle/pracal/ e src/lib/listini/catalogo-tapparelle-dati.json)
// Esce in public/cataloghi/catalogo-tapparelle/ (PDF + copertina.jpg + pagine/p-<n>.jpg per l'anteprima).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { LOGO_PC } from "../../src/lib/ordini/logo-pc";
import {
  FAMIGLIE_CATALOGO, SEZIONI_FAMIGLIE, MOTORI, GUIDA_MOTORI, ALTEZZE_GUIDA, LARGHEZZE_GUIDA, COPPIE_GUIDA, coppiaConsigliata,
  type FamigliaCatalogo,
} from "../../src/lib/listini/catalogo-tapparelle";
import { htmlFamiglia, esc, PIEDE_PC } from "./tapparelle-pagina";

const require = createRequire(import.meta.url);
const radice = path.resolve(import.meta.dirname, "../..");
const SLUG = "catalogo-tapparelle";
export const FILE_CATALOGO_TAPPARELLE = `/cataloghi/${SLUG}/Catalogo-tapparelle-PC.pdf`;
const ARANCIO = "#f3a51d";

type Articolo = { codice: string; descrizione: string; um: string; sezione: string; categoria: string; pagina: number };
const ARTICOLI: Articolo[] = JSON.parse(readFileSync(path.join(radice, "prisma/seed-data/pracal_articoli.json"), "utf8"));

const CSS = `@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
body { width: 210mm; font-family: Helvetica, Arial, sans-serif; color: #222 }
.pag { width: 210mm; height: 297mm; position: relative; overflow: hidden; padding: 14mm 16mm 0 16mm }
.foot { position: absolute; left: 16mm; right: 16mm; bottom: 8mm; border-top: 1px solid #ddd; padding-top: 2.5mm; font-size: 8pt; color: #777 }
.testa { display: flex; justify-content: space-between; align-items: center; height: 15mm } .testa img { height: 14mm } .testa span { font-size: 8.5pt; color: #777 }
.band { background: ${ARANCIO}; color: #fff; padding: 4mm 6mm; font-size: 19pt; font-weight: 700; margin-top: 4mm }
.intro { color: #444; font-size: 10.5pt; line-height: 1.5; margin: 3mm 0 }
h3 { background: ${ARANCIO}; color: #fff; padding: 1.8mm 4mm; font-size: 11pt; margin: 4mm 0 2mm }
h4 { color: #c77f00; font-size: 10.5pt; margin: 3mm 0 1mm }
p, li { font-size: 9.6pt; line-height: 1.45 } ul { padding-left: 5mm }
table { border-collapse: collapse; width: 100% } th { background: #f2f2f2; text-align: left } th, td { padding: 1.4mm 2mm; border-bottom: 1px solid #ddd; font-size: 8.6pt }
.sez td { background: #fdf1d8; color: #8a5a00; font-weight: 700 }`;
const PIEDE = `<div class="foot">${PIEDE_PC}</div>`;
const logo = (h: number) => `<img src="data:image/jpeg;base64,${LOGO_PC.base64}" style="height:${h}mm" alt="P&amp;C Gruppo">`;
const doc = (corpo: string, extra = "") => `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>${CSS}${extra}</style></head><body>${corpo}</body></html>`;
const testa = (titolo: string) => `<div class="testa">${logo(13)}<span>Catalogo tapparelle P&amp;C · ${esc(titolo)}</span></div>`;

// ---------- numerazione ----------
const N_FAM = FAMIGLIE_CATALOGO.length;
const PRIMA_FAMIGLIA = 4; // 1 copertina, 2 indice, 3 riepilogo
const PAG_COLORI = PRIMA_FAMIGLIA + N_FAM;
const PAG_MOTORI = PAG_COLORI + 1;
const PAG_GUIDA = PAG_MOTORI + 1; // prima pagina della guida alla scelta
const paginaFamiglia = (f: FamigliaCatalogo) => PRIMA_FAMIGLIA + FAMIGLIE_CATALOGO.indexOf(f);
const paginaGuida = (chiave: string) => PAG_GUIDA + Math.floor(GUIDA_MOTORI.findIndex((g) => g.chiave === chiave) / 4);

// ---------- copertina e riepilogo ----------
function copertina(): string {
  const foto = (f: string) => `data:image/jpeg;base64,${readFileSync(path.join(radice, "public/immagini/tapparelle/pracal", f)).toString("base64")}`;
  const box = (f: string) => `<div style="flex:1;height:62mm;border-radius:2mm;border:1px solid #eee;background:#fff url(${foto(f)}) center/contain no-repeat"></div>`;
  return doc(`<div class="pag" style="padding-top:16mm">${logo(30)}
<div style="margin-top:26mm;background:${ARANCIO};color:#fff;padding:12mm 10mm"><div style="font-size:15pt;letter-spacing:2px">CATALOGO COMPLETO</div><div style="font-size:34pt;font-weight:700;margin-top:3mm">TAPPARELLE<br>AVVOLGIBILI</div></div>
<div style="display:flex;gap:4mm;margin-top:8mm">${["ariel.jpg", "l14.jpg", "secure12.jpg", "c12.jpg"].map(box).join("")}</div>
<div style="margin-top:10mm;font-size:12pt;line-height:1.6;color:#444">Alluminio, acciaio, estrusi di sicurezza e PVC. Motori e guida alla scelta, minicassonetti, guide, terminali, accessori e serrande: tutto quello che serve per proporre, misurare e ordinare una tapparella.<br>Edizione dicembre 2026.</div>
<div style="position:absolute;left:16mm;bottom:22mm;font-size:10pt;line-height:1.7"><b>P&amp;C Gruppo</b><br>Corso Moncenisio, 28 - Rosta (TO)<br>Tel. +39 011 198 874 97 · info@gruppopec.com<br>www.gruppopec.com</div>${PIEDE}</div>`);
}

function valore(f: FamigliaCatalogo, ...etichette: string[]): string {
  for (const e of etichette) { const r = f.dati.find(([k]) => k.startsWith(e)); if (r && r[1] && r[1] !== "—") return r[1]; }
  return "—";
}
function riepilogo(): string {
  const righe = SEZIONI_FAMIGLIE.map((s) => {
    const fam = FAMIGLIE_CATALOGO.filter((f) => f.sezione === s.id);
    return `<tr class="sez"><td colspan="7">${esc(s.titolo)}</td></tr>` + fam.map((f) => {
      const nome = f.nome.replace(/^Tapparella (blindata |di sicurezza |frangisole |antizanzara |in acciaio |in PVC )?/, "");
      return `<tr><td><b>${esc(nome)}</b></td><td>${esc(valore(f, "Materiale").replace(" con schiuma poliuretanica", ""))}</td><td>${esc(valore(f, "Misura nominale").replace(" mm", ""))}</td>` +
        `<td style="text-align:center">${esc(valore(f, "Barre per"))}</td><td style="text-align:center">${esc(valore(f, "Larghezza massima").replace(" mm", ""))}</td>` +
        `<td>${esc(valore(f, "Densità"))}</td><td style="text-align:center">${paginaFamiglia(f)}</td></tr>`;
    }).join("");
  }).join("");
  return doc(`<div class="pag">${testa("Le famiglie a colpo d'occhio")}<div class="band">LE FAMIGLIE A COLPO D'OCCHIO</div>
<div class="intro">Per ogni famiglia: materiale, misura nominale della stecca, barre per metro di altezza, larghezza massima e densità. La scheda completa (diametri di avvolgimento, guide e terminali compatibili, colori) è alla pagina indicata.</div>
<table><tr><th>Famiglia</th><th>Materiale</th><th>Stecca (mm)</th><th>Barre/m</th><th>Larg. max (mm)</th><th>Densità</th><th>Pag.</th></tr>${righe}</table>
<div class="intro" style="font-size:8.6pt;color:#666;margin-top:3mm">Larghezze indicate dal catalogo (massima o massima consigliata). I minimi fatturabili e le misure definitive si verificano al rilievo.</div>${PIEDE}</div>`);
}

// ---------- colori ----------
function colori(): string {
  return doc(`<div class="pag">${testa("Colori")}<div class="band">COLORI E FINITURE</div>
<div class="intro">Il campionario (la mazzetta colori) è il riferimento per la scelta: colori a video e in stampa sono indicativi. I codici del campionario indicano il materiale: <b>A…</b> per alluminio e acciaio, <b>V…</b> per il PVC, <b>R…</b> per gli accessori in colori RAL.</div>
<h3>Tapparelle in alluminio e in acciaio</h3>
<ul><li><b>Tinte unite</b> e <b>colori particolari</b>: dal bianco e dall'avorio ai grigi, ai verdi, ai marroni, fino ai colori più ricercati.</li>
<li><b>Colori Raffaello</b>: finiture dedicate (grigio, verde, rosso e testa di moro Raffaello).</li>
<li><b>Effetto legno</b>: castagno, ciliegio, pino, olmo, rovere, douglas e altre essenze.</li>
<li><b>Matt</b>: disponibile su alcune famiglie (per esempio L15 e le nuove Ariel e Zazà); non su Aléa Essential e Maxi.</li>
<li>Per la Bicolore si scelgono due colori: uno per l'esterno e uno per l'interno.</li></ul>
<h3>Tapparelle in PVC</h3>
<ul><li>Colori del campionario PVC (codici <b>V…</b>): bianco, avorio, grigi, marroni, verdi, rosso mattone, blu e altri.</li></ul>
<h3>Guide, terminali e accessori</h3>
<ul><li><b>Colori ossidati</b>: argento, bronzo e nero.</li>
<li><b>Colori RAL</b> (codici <b>R…</b>): bianco, avorio, sabbia, beige, grigi, verdi, rossi, marroni, blu e molti altri.</li>
<li>Guide e terminali si scelgono in tinta con la tapparella o a contrasto.</li></ul>
<div class="intro" style="font-size:9pt;color:#666;margin-top:5mm">Il numero e i nomi dei colori disponibili cambiano da famiglia a famiglia: alcune finiture non sono disponibili su tutti i profili. L'elenco completo è nel campionario e nel listino dell'offerta.</div>${PIEDE}</div>`);
}

// ---------- motori ----------
function motori(): string {
  const righe = MOTORI.map((m) => `<tr><td><b>${esc(m.codice)}</b></td><td>${esc(m.tipo)}</td><td style="text-align:center">${m.coppia}</td><td style="text-align:center">${m.rullo}</td><td style="text-align:center">${m.giri}</td><td style="text-align:center">${esc(m.watt)}</td><td style="text-align:center">${esc(m.ampere)}</td><td style="text-align:center">${esc(m.kg)}</td></tr>`).join("");
  return doc(`<div class="pag">${testa("Motori")}<div class="band">MOTORIDUTTORI PER TAPPARELLE</div>
<div class="intro">Motori tubolari 230 V / 50 Hz, protezione IP44, fine corsa meccanico o elettronico, termico dopo 4 minuti. Si scelgono per coppia (Nm) in base alla tapparella: la <b>guida alla scelta</b> è alle pagine ${PAG_GUIDA}–${PAG_GUIDA + Math.ceil(GUIDA_MOTORI.length / 4) - 1}.</div>
<table><tr><th>Codice</th><th>Tipo</th><th>Coppia (Nm)</th><th>Rullo Ø (mm)</th><th>Giri/min</th><th>Potenza (W)</th><th>Corrente (A)</th><th>Peso (kg)</th></tr>${righe}</table>
<h4>Come sono fatti</h4>
<ul><li><b>Senza manovra di soccorso (SM)</b>: il motore base, con fine corsa meccanico e centralina esterna.</li>
<li><b>Con manovra di soccorso (CM)</b>: permette di muovere la tapparella anche senza corrente (asta e snodo).</li>
<li><b>Con radiocomando (RM)</b>: centralina incorporata, connessione via cavo e via radio.</li>
<li><b>3 fine corsa elettrici (FE)</b>: fine corsa elettronico con centralina incorporata; il pulsante verde inverte il senso di marcia.</li>
<li>Versioni <b>short</b>: motori più corti per cassonetti con poco spazio.</li></ul>
<div class="intro" style="font-size:9pt;color:#666;margin-top:3mm">Nella confezione: corona e adattatore per il rullo, supporto a stella, coppiglia e fermi, bastoncino per impostare il fine corsa. Radiocomandi, centraline, supporti, aste e raccordi sono negli elenchi «Motori e comandi». Per MOT120FE i dati elettrici del catalogo vanno confermati.</div>${PIEDE}</div>`);
}

function griglia(g: (typeof GUIDA_MOTORI)[number]): string {
  const colore = (livello: number) => ["#fdf1d8", "#f9cf7a", ARANCIO, "#a85f00"][livello];
  const testaCol = LARGHEZZE_GUIDA.map((l) => `<th style="background:#c8102e;color:#fff;font-size:4.6pt;padding:0;text-align:center;border:0.2mm solid #fff;width:3.3mm">${l}</th>`).join("");
  const celle = g.righe.map((r, i) => `<tr><th style="background:#c8102e;color:#fff;font-size:4.8pt;padding:0 1mm;text-align:center;border:0.2mm solid #fff">${ALTEZZE_GUIDA[i]}</th>${r.map((c) => `<td style="background:${colore(c)};padding:0;height:2.9mm;border:0.2mm solid #fff"></td>`).join("")}</tr>`).join("");
  const legenda = g.coppie.map((c, i) => `<span style="display:inline-block;margin-right:2.5mm"><i style="display:inline-block;width:3.5mm;height:3mm;background:${colore(i)};vertical-align:middle;margin-right:1mm;border:0.2mm solid #ccc"></i>${c} Nm</span>`).join("");
  return `<div style="width:88mm"><div style="font-size:15pt;font-weight:700;color:#222">${esc(g.nome)}</div>
<div style="font-size:8pt;color:#555;margin:0.5mm 0 1.5mm">Rullo Ø ${g.rullo} mm · ${legenda}</div>
<table style="table-layout:fixed;width:88mm"><tr><th style="width:7mm;background:#fff;border:0"></th>${testaCol}</tr>${celle}</table>
<div style="font-size:7pt;color:#666;margin-top:0.8mm">Larghezza della tapparella (cm) → · altezza (cm) ↓</div></div>`;
}
function guidaMotori(): string[] {
  const pagine: string[] = [];
  for (let i = 0; i < GUIDA_MOTORI.length; i += 4) {
    const gruppo = GUIDA_MOTORI.slice(i, i + 4);
    const primo = i === 0;
    const es = coppiaConsigliata("L14", 200, 220);
    const intro = primo
      ? `<div class="intro">Per ogni profilo, la coppia minima consigliata (colore della cella) in base alla larghezza e all'altezza della tapparella. Esempio: una L14 larga 200 cm e alta 220 cm richiede un motore da almeno <b>${es} Nm</b>. I valori sono indicativi: per misure al limite o per carichi particolari verificare con l'ufficio tecnico.</div>`
      : "";
    pagine.push(doc(`<div class="pag">${testa("Guida alla scelta del motore")}<div class="band" style="margin-top:2mm;font-size:16pt;padding:3mm 6mm">GUIDA ALLA SCELTA DEL MOTORE</div>${intro}
<div style="display:grid;grid-template-columns:88mm 88mm;gap:8mm 6mm;margin-top:${primo ? "1" : "5"}mm">${gruppo.map(griglia).join("")}</div>${PIEDE}</div>`));
  }
  return pagine;
}

// ---------- minicassonetti (pagina descrittiva) ----------
function minicassonetti(): string {
  return doc(`<div class="pag">${testa("Minicassonetti")}<div class="band">MINICASSONETTI</div>
<div class="intro">Cassonetti in alluminio preverniciato per tapparelle, con profilo alto o basso e fianchi a 90°, a 45° o tondi: tutti i componenti per montare un minicassonetto completo, dalle guide alla manovra.</div>
<h3>Profili e fianchi</h3>
<ul><li><b>Profilo alto 90°</b>: altezze 125, 137, 150, 165, 180 e 205 mm, a barre da 6,00 m o su misura.</li>
<li><b>Profilo basso 90°</b>, <b>basso 45°</b> e <b>basso tondo</b>.</li>
<li><b>Fianchi</b> in alluminio preverniciato: a 45° con perno (125–250 mm) o per piastra (250 e 300 mm), tondi (137–205 mm) e a 90° (125–205 mm), venduti a coppia.</li>
<li><b>Colori standard</b>: Bianco 9010, Avorio 1013, Testa di moro.</li></ul>
<h3>Tapparelle compatibili</h3>
<ul><li><b>Tapparelle «Mignon»</b> (guida GU5322): L08, L09, C09, L8P.</li>
<li><b>Tapparelle «Max»</b> (guida GU8B): L14, L15, Ariel (L16), Bicolore, C12, Vega (M13), Soleil (MSO).</li></ul>
<h3>Manovra</h3>
<ul><li><b>Con motoriduttore</b>: rullo zincato e supporti.</li><li><b>Con argano</b> e <b>con avvolgitore</b>: puleggie, calotte, guidacinghia, supporti e cuscinetti.</li></ul>
<div class="intro" style="font-size:9pt;color:#666;margin-top:4mm">I codici, le altezze e le confezioni di tutti i componenti sono negli elenchi delle pagine seguenti.</div>${PIEDE}</div>`);
}

// ---------- elenchi articoli (a due colonne) ----------
const NOMI_CATEGORIA: Record<string, string> = {
  "Profilo bass0 90°": "Profilo basso 90°", "Profilo bass0 45°": "Profilo basso 45°", "Profilo bass0 tondo": "Profilo basso tondo",
  "Minpul...p": "Calotte in plastica con perno", "Motoriduttori A-OK": "Motoriduttori serie A-OK (tubolari Ø 17 e altri)", "G85i - g75i - invito guida universale": "Guide G85i e G75i, invito guida universale",
  "Disponibile nei seguenti colori con relativo codice:": "Colori disponibili (codice)", "Argani e bgm": "Argani BGM", "Argani e sydney": "Argani Sydney", "Argani e fune": "Argani e fune",
};
const pulita = (t: string) => t.replace(/\s+/g, " ").trim();
function descrizione(a: Articolo): string {
  if (/^(ARTICOLO|DESCRIZIONE)/.test(a.descrizione)) {
    const m = /^MOT(\d+)AOK/.exec(a.codice);
    return m ? `Motoriduttore A-OK da ${m[1]} Nm (vedi codice)` : "(vedi listino)";
  }
  return pulita(a.descrizione).replace(/^./, (c) => c.toUpperCase());
}
function elenco(titolo: string, intro: string, categorie: (a: Articolo) => boolean, escludi: (a: Articolo) => boolean = () => false): string {
  const sel = ARTICOLI.filter((a) => categorie(a) && !escludi(a));
  const gruppi = new Map<string, Articolo[]>();
  for (const a of sel) { const k = a.categoria; if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k)!.push(a); }
  const corpo = [...gruppi.entries()].map(([cat, lista]) =>
    `<div class="cat">${esc(NOMI_CATEGORIA[cat] ?? pulita(cat))}</div>` +
    lista.map((a) => `<div class="r"><b>${esc(a.codice)}</b><span class="d">${esc(descrizione(a))}</span><span class="u">${esc(a.um ?? "")}</span></div>`).join("")).join("");
  const extra = `@page { size: A4; margin: 13mm 16mm 17mm 16mm } body { width: auto } .sec { padding: 0 } .cat { font-weight: 700; color: #c77f00; font-size: 8.4pt; border-bottom: 0.3mm solid ${ARANCIO}; margin: 2.5mm 0 0.8mm; break-after: avoid }
.r { display: flex; gap: 2mm; font-size: 7pt; line-height: 1.28; padding: 0.55mm 0; border-bottom: 0.2mm solid #eee; break-inside: avoid } .r b { flex: none; width: 24mm; font-size: 6.8pt; overflow-wrap: anywhere } .r .d { flex: 1 } .r .u { flex: none; color: #888; font-size: 6.4pt }
.cols { column-count: 2; column-gap: 7mm; column-fill: auto; margin-top: 2mm }`;
  return doc(`<div class="sec"><div class="testa">${logo(13)}<span>Catalogo tapparelle P&amp;C · ${esc(titolo)}</span></div><div class="band" style="font-size:16pt;padding:3mm 5mm;margin-top:1mm">${esc(titolo.toUpperCase())}</div><div class="intro" style="font-size:9pt;margin:2mm 0">${esc(intro)}</div><div class="cols">${corpo}</div></div>`, extra);
}

const FLUSSI: { titolo: string; intro: string; html: () => string }[] = [
  { titolo: "Motori e comandi", intro: "Motoriduttori serie A-OK, radiocomandi, comandi a muro, smart home, supporti, aste e raccordi per i motori.",
    html: () => elenco("Motori e comandi", "Motoriduttori serie A-OK, radiocomandi, comandi a muro, smart home, supporti, aste e raccordi per i motori. I motoriduttori a coppia fissa sono alla pagina " + PAG_MOTORI + ".", (a) => a.sezione === "Motori e comandi", (a) => a.categoria === "Motoriduttori") },
  { titolo: "Minicassonetti: componenti", intro: "Profili, guide, fianchi, inviti, manovre, puleggie, supporti e cuscinetti per i minicassonetti.", html: () => elenco("Minicassonetti: componenti", "Profili, guide, fianchi, inviti, manovre (motoriduttore, argano, avvolgitore), puleggie, supporti e cuscinetti.", (a) => a.sezione === "Minicassonetti") },
  { titolo: "Guide, terminali e tappi", intro: "Terminali, guide, inviti guida, rinforzi e tappi laterali.", html: () => elenco("Guide, terminali e tappi", "Terminali in alluminio e in PVC, guide in alluminio, inviti guida, rinforzo ad H e tappi laterali. I codici compatibili con ogni famiglia sono nella sua scheda.", (a) => a.sezione === "Accessori per tapparelle" && ["Terminali e guide", "Guide e inviti guida", "G85i - g75i - invito guida universale", "Guide e rinforzo ad h", "Tappi laterali"].includes(a.categoria)) },
  { titolo: "Accessori e manovre", intro: "Catenaccioli, serrature, cintini, molle, avvolgitori, puleggie, supporti, rulli, argani e apparecchi a sporgere.", html: () => elenco("Accessori e manovre", "Catenaccioli di sicurezza, serrature per terminale, cintini, molle, avvolgitori, ganci, puleggie, calotte, supporti, cuscinetti, rulli, guidacinghie, argani, snodi e apparecchi a sporgere.", (a) => a.sezione === "Accessori per tapparelle" && !["Terminali e guide", "Guide e inviti guida", "G85i - g75i - invito guida universale", "Guide e rinforzo ad h", "Tappi laterali"].includes(a.categoria)) },
  { titolo: "Serrande", intro: "Terminali, guide e accessori per serrande avvolgibili.", html: () => elenco("Serrande", "Serrande avvolgibili in alluminio (L19) e in acciaio (C19): terminali, guide e accessori. I dati tecnici si definiscono con l'ufficio tecnico.", (a) => a.sezione === "Serrande") },
];

// ---------- indice ----------
function indice(p: { riepilogo: number; flussi: { titolo: string; pagina: number }[]; minicass: number; totale: number }): string {
  const fam = SEZIONI_FAMIGLIE.map((s) => `<div class="isez">${esc(s.titolo)}</div>` + FAMIGLIE_CATALOGO.filter((f) => f.sezione === s.id).map((f) => `<div class="ir"><span>${esc(f.nome.replace(/^Tapparella (blindata |di sicurezza |frangisole |antizanzara |in acciaio |in PVC )?/, "Tapparella $1").replace(/^Tapparella $/, f.nome))}</span><i>${paginaFamiglia(f)}</i></div>`).join("")).join("");
  const riga = (t: string, n: number) => `<div class="ir"><span>${esc(t)}</span><i>${n}</i></div>`;
  const altro = `<div class="isez">In sintesi</div>${riga("Le famiglie a colpo d'occhio", p.riepilogo)}
<div class="isez">Colori</div>${riga("Colori e finiture", PAG_COLORI)}
<div class="isez">Motori</div>${riga("Motoriduttori per tapparelle", PAG_MOTORI)}${riga("Guida alla scelta del motore", PAG_GUIDA)}${riga(p.flussi[0].titolo, p.flussi[0].pagina)}
<div class="isez">Minicassonetti</div>${riga("Minicassonetti: profili, fianchi, compatibilità", p.minicass)}${riga(p.flussi[1].titolo, p.flussi[1].pagina)}
<div class="isez">Guide, terminali e accessori</div>${riga(p.flussi[2].titolo, p.flussi[2].pagina)}${riga(p.flussi[3].titolo, p.flussi[3].pagina)}
<div class="isez">Serrande</div>${riga("Serrande: componenti e accessori", p.flussi[4].pagina)}`;
  const extra = `.cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0 9mm; margin-top: 4mm } .isez { font-weight: 700; color: #c77f00; font-size: 11pt; border-bottom: 0.4mm solid ${ARANCIO}; margin: 4mm 0 1.2mm }
.ir { display: flex; justify-content: space-between; font-size: 9.6pt; padding: 0.9mm 0; border-bottom: 0.2mm solid #eee } .ir i { font-style: normal; color: #c77f00; font-weight: 700 }`;
  return doc(`<div class="pag">${testa("Indice")}<div class="band">INDICE</div><div class="cols2"><div>${fam}</div><div>${altro}</div></div>${PIEDE}</div>`, extra);
}

// ---------- assemblaggio ----------
async function main() {
  const { chromium } = require("playwright");
  const cartella = path.join(radice, "public/cataloghi", SLUG);
  mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const zero = { top: "0", right: "0", bottom: "0", left: "0" };
  const stampa = async (html: string, flusso = false) => {
    await page.setContent(html, { waitUntil: "load" });
    return flusso
      ? page.pdf({ format: "A4", printBackground: true, margin: { top: "13mm", right: "16mm", bottom: "17mm", left: "16mm" }, displayHeaderFooter: true, headerTemplate: "<span></span>",
          footerTemplate: `<div style="font-size:7.5px;color:#777;width:100%;padding:2mm 16mm 0 16mm;font-family:Helvetica,Arial,sans-serif"><div style="border-top:1px solid #ddd;padding-top:2mm">${PIEDE_PC}</div></div>` })
      : page.pdf({ format: "A4", printBackground: true, margin: zero });
  };
  const n = async (buf: Uint8Array) => (await PDFDocument.load(buf)).getPageCount();
  const pezzi: Uint8Array[] = [];
  const conta: number[] = [];
  const aggiungi = async (buf: Uint8Array) => { pezzi.push(buf); conta.push(await n(buf)); };

  await aggiungi(await stampa(copertina()));
  pezzi.push(new Uint8Array()); conta.push(1); // segnaposto dell'indice
  await aggiungi(await stampa(riepilogo()));
  for (const f of FAMIGLIE_CATALOGO) {
    const dati = [...f.dati];
    if (f.guidaMotore && GUIDA_MOTORI.some((g) => g.chiave === f.guidaMotore)) dati.splice(Math.max(dati.length - 1, 0), 0, ["Motore", `Guida alla scelta alla pagina ${paginaGuida(f.guidaMotore)}`]);
    await aggiungi(await stampa(htmlFamiglia({ ...f, dati, fotoIntera: !!f.foto.match(/\/(alea|l08|l8p|l09|l14|l15|c09|c12|secure\d+)\.jpg$/), compatta: true }, "")));
  }
  await aggiungi(await stampa(colori()));
  await aggiungi(await stampa(motori()));
  for (const h of guidaMotori()) await aggiungi(await stampa(h));
  const flussi: { titolo: string; pagina: number }[] = [];
  let pagMini = 0;
  for (const [i, fl] of FLUSSI.entries()) {
    if (i === 1) { pagMini = conta.reduce((s, c) => s + c, 0) + 1; await aggiungi(await stampa(minicassonetti())); }
    flussi.push({ titolo: fl.titolo, pagina: conta.reduce((s, c) => s + c, 0) + 1 });
    await aggiungi(await stampa(fl.html(), true));
  }
  const totale = conta.reduce((s, c) => s + c, 0);
  if (PRIMA_FAMIGLIA + N_FAM !== PAG_COLORI || conta[2] !== 1) throw new Error("la numerazione delle pagine fisse non torna");
  pezzi[1] = await stampa(indice({ riepilogo: 3, flussi: [flussi[0], flussi[1], flussi[2], flussi[3], flussi[4]], minicass: pagMini, totale }));
  await browser.close();

  const out = await PDFDocument.create();
  for (const buf of pezzi) { const src = await PDFDocument.load(buf); (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p)); }
  const font = await out.embedFont(StandardFonts.Helvetica);
  out.getPages().forEach((p, i) => { if (i > 0) { const t = `${i + 1}`; p.drawText(t, { x: p.getWidth() - 16 * 2.835 - font.widthOfTextAtSize(t, 8), y: 8 * 2.835 + 2, size: 8, font, color: rgb(0.47, 0.47, 0.47) }); } });
  out.setTitle("Catalogo tapparelle avvolgibili P&C"); out.setAuthor("P&C Gruppo");
  const file = path.join(radice, "public", FILE_CATALOGO_TAPPARELLE);
  writeFileSync(file, await out.save());
  rmSync(path.join(cartella, "pagine"), { recursive: true, force: true }); mkdirSync(path.join(cartella, "pagine"), { recursive: true });
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80", "-r", "60", "-f", "1", "-l", "1", file, path.join(cartella, "copertina")]);
  const prima = execFileSync("ls", [cartella]).toString().split("\n").find((x) => /^copertina-0*1\.jpg$/.test(x));
  renameSync(path.join(cartella, prima!), path.join(cartella, "copertina.jpg"));
  console.log("pagine:", out.getPageCount(), "| numerate:", totale);
}
main();
