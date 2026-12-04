// Modulo d'ordine della pergola NEW LIPARI (pergola Lucilla) — rifatto il 2/12/2026 su richiesta di Ugo («il modulo di prima non è bellissimo
// e non si capisce nulla: fallo meglio, intuitivo, con immagini esplicative»), dal PDF del fornitore «4. TENDE A PERGOLA NEW LIPARI».
// Una scheda per pergola (fino a 3): installazione (parete, isola, patio), misure in CENTIMETRI, altezza dei piantoni, colori, motore,
// telo, optional, traversi aggiuntivi e illuminazione. Disegni quotati con i valori scritti (pianta e prospetto) per il modulo,
// per la scheda HTML e per il PDF. Logica pura: test in tests/ordini/lipari.test.ts.

/** Quante pergole può contenere un modulo (come il modulo del fornitore). */
export const N_PERGOLE = 3;
/** Unità di misura di tutto il modulo (quella della tabella pendenza del fornitore). */
export const UNITA = "cm";

export type Installazione = "Parete" | "Isola" | "Patio";
export const INSTALLAZIONI: { valore: Installazione; titolo: string; spiega: string; img: string }[] = [
  { valore: "Parete", titolo: "A parete", spiega: "Addossata al muro di casa: i piantoni sono solo davanti.", img: "/immagini/lipari/inst-parete.png" },
  { valore: "Isola", titolo: "A isola", spiega: "Autoportante, lontana dal muro: piantoni davanti e dietro.", img: "/immagini/lipari/inst-isola.png" },
  { valore: "Patio", titolo: "Patio", spiega: "Solo il telaio, appoggiato su una struttura o su muri già esistenti: niente piantoni.", img: "/immagini/lipari/inst-patio.png" },
];

/** Gruppi dei campi del modulo: `tab_<gruppo>_<n>_<campo>` con n = pergola. */
export const CAMPI_LIPARI: Record<string, string[]> = {
  qta: ["qta"],
  installazione: ["tipo"],
  dimensioni: ["L", "S", "H", "H1", "L1", "L2", "L3"],
  piantoni: ["A", "B", "C", "D", "A1", "B1", "C1", "D1"],
  colore: ["struttura", "tessuto", "ovaline"],
  motore: ["lato"],
  telo: ["assemblato"],
  optional: ["SV", "SP", "TT"],
  traversi: ["S1", "S2", "S3", "S4", "T1", "T2", "T3"],
  illuminazione: ["faretti", "strip", "ovaline", "ovalineled"],
};
export const GRUPPI_LIPARI = Object.keys(CAMPI_LIPARI);
export const nomeCampoLipari = (gruppo: string, n: number, campo: string) => `tab_${gruppo}_${n}_${campo}`;

export const OPTIONAL_LIPARI: { campo: "SV" | "SP" | "TT"; nome: string; spiega: string }[] = [
  { campo: "SV", nome: "Sensore vento", spiega: "chiude il telo da solo quando c'è vento forte" },
  { campo: "SP", nome: "Sensore pioggia", spiega: "chiude il telo da solo quando inizia a piovere" },
  { campo: "TT", nome: "Tettuccio", spiega: "copertura sopra il cassonetto del telo (H si misura senza)" },
];

/** Telo assemblato: fino a 500 cm di larghezza compreso; oltre (massimo 700 cm) +5%. */
export const TELO_ASSEMBLATO_MAX = 500;
export const TELO_ASSEMBLATO_LIMITE = 700;

/** Tabella pendenza del fornitore: per ogni sporgenza S (cm) il dislivello A (cm) con pendenza 10% e 15%. */
export const TABELLA_PENDENZA: { S: number; a10: number; a15: number }[] = [
  { S: 200, a10: 47, a15: 57 }, { S: 250, a10: 52, a15: 64.5 }, { S: 300, a10: 57, a15: 72 }, { S: 350, a10: 62, a15: 79.5 },
  { S: 400, a10: 67, a15: 87 }, { S: 450, a10: 72, a15: 94.5 }, { S: 500, a10: 77, a15: 102 }, { S: 550, a10: 82, a15: 109.5 },
  { S: 600, a10: 87, a15: 117 }, { S: 650, a10: 92, a15: 124.5 }, { S: 700, a10: 97, a15: 132 },
];

/** Numero scritto a mano («4,5», « 300 ») → numero, oppure null. */
export function numero(t: string | undefined | null): number | null {
  const s = (t ?? "").toString().trim().replace(/\s/g, "").replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString("it-IT", { maximumFractionDigits: 1 });

/**
 * Dislivello A consigliato per la sporgenza S (cm): la tabella del fornitore segue A = 27 + S × pendenza
 * (27 cm fissi della gronda e della staffa). Fuori dai 200–700 cm della tabella si calcola lo stesso e si segnala.
 */
export function pendenzaConsigliata(S: number | null): { a10: number; a15: number; fuoriTabella: boolean } | null {
  if (S == null || S <= 0) return null;
  const a10 = Math.round((27 + S * 0.1) * 10) / 10, a15 = Math.round((27 + S * 0.15) * 10) / 10;
  return { a10, a15, fuoriTabella: S < 200 || S > 700 };
}

export type Avviso = { livello: "info" | "attenzione"; testo: string };

/** Avvisi che si accendono da soli mentre si scrive (non bloccano). */
export function avvisiPergola(v: Record<string, string>, n: number): Avviso[] {
  const g = (gr: string, c: string) => v[nomeCampoLipari(gr, n, c)] ?? "";
  const L = numero(g("dimensioni", "L")), S = numero(g("dimensioni", "S")), H = numero(g("dimensioni", "H")), H1 = numero(g("dimensioni", "H1"));
  const out: Avviso[] = [];
  if (L != null && L > 1500) out.push({ livello: "attenzione", testo: `L = ${fmt(L)}: le misure vanno in centimetri (sembrano millimetri).` });
  if (L != null && L > TELO_ASSEMBLATO_MAX && g("telo", "assemblato") !== "NO") {
    out.push({ livello: "attenzione", testo: L > TELO_ASSEMBLATO_LIMITE
      ? `Telo assemblato: oltre ${TELO_ASSEMBLATO_LIMITE} cm di larghezza non si può fornire assemblato.`
      : `Telo assemblato oltre ${TELO_ASSEMBLATO_MAX} cm di larghezza: maggiorazione del +5% (fino a ${TELO_ASSEMBLATO_LIMITE} cm).` });
  }
  const p = pendenzaConsigliata(S);
  if (p?.fuoriTabella) out.push({ livello: "info", testo: `S = ${fmt(S!)} cm è fuori dalla tabella pendenza del fornitore (200–700 cm): il dislivello è solo indicativo.` });
  if (p && H != null && H1 != null) {
    const A = H - H1;
    if (A < p.a10 - 0.5) out.push({ livello: "attenzione", testo: `Dislivello H − H1 = ${fmt(A)} cm: meno della pendenza minima del 10% (${fmt(p.a10)} cm). L'acqua può ristagnare sul telo.` });
    if (H1 > H) out.push({ livello: "attenzione", testo: "H1 (davanti) è più alta di H (dietro): controlla le misure." });
  }
  const somma = ["L1", "L2", "L3"].map((c) => numero(g("dimensioni", c))).filter((x): x is number => x != null);
  if (L != null && somma.length >= 2) {
    const tot = somma.reduce((a, b) => a + b, 0);
    if (Math.abs(tot - L) > 2) out.push({ livello: "info", testo: `L1 + L2 + L3 = ${fmt(tot)} cm, diverso da L = ${fmt(L)} cm (va bene solo se L comprende i piantoni).` });
  }
  return out;
}

/** Le pergole scritte (almeno un campo compilato, la sola quantità non basta). */
export function pergoleCompilate(v: Record<string, string>): number[] {
  const out: number[] = [];
  for (let n = 1; n <= N_PERGOLE; n++) {
    const piena = GRUPPI_LIPARI.filter((g) => g !== "qta").some((g) => CAMPI_LIPARI[g].some((c) => (v[nomeCampoLipari(g, n, c)] ?? "").trim() !== ""));
    if (piena) out.push(n);
  }
  return out;
}

/** Quanti moduli (campate) disegnare: dalle misure L1/L2/L3 o dai piantoni davanti scritti; almeno 1. */
export function campate(v: Record<string, string>, n: number): number {
  const parti = ["L1", "L2", "L3"].filter((c) => (v[nomeCampoLipari("dimensioni", n, c)] ?? "").trim()).length;
  const piantoni = ["A", "B", "C", "D"].filter((c) => (v[nomeCampoLipari("piantoni", n, c)] ?? "").trim()).length;
  const daTraversi = (v[nomeCampoLipari("traversi", n, "S4")] ?? "").trim() ? 3 : (v[nomeCampoLipari("traversi", n, "S3")] ?? "").trim() ? 2 : 0;
  return Math.max(1, Math.min(3, Math.max(parti, piantoni - 1, daTraversi)));
}

export const installazioneDi = (v: Record<string, string>, n: number): Installazione | "" => {
  const t = (v[nomeCampoLipari("installazione", n, "tipo")] ?? "").trim().toLowerCase();
  return t === "parete" ? "Parete" : t === "isola" ? "Isola" : t === "patio" ? "Patio" : "";
};

// ---------------------------------------------------------------- disegni quotati (stessa geometria per SVG e PDF)

/** Primitive di disegno in coordinate «schermo» (y verso il basso) dentro un riquadro di DIS_W × DIS_H. */
export type Primitiva =
  | { t: "linea"; x1: number; y1: number; x2: number; y2: number; w?: number; colore?: "nero" | "grigio" | "acc"; tratteggio?: boolean }
  | { t: "rett"; x: number; y: number; w: number; h: number; riempi: "muro" | "chiaro" | "piantone" | "acc" }
  | { t: "testo"; x: number; y: number; s: string; size?: number; bold?: boolean; ancora?: "start" | "middle" | "end"; colore?: "nero" | "grigio" | "acc" };
export const DIS_W = 440, DIS_H = 270;

const val = (v: Record<string, string>, g: string, n: number, c: string) => (v[nomeCampoLipari(g, n, c)] ?? "").trim();
const etichetta = (nome: string, valore: string) => (valore ? `${nome} = ${valore}` : nome);

/** Quota orizzontale con frecce e testo sopra (o sotto). */
function quotaO(x1: number, x2: number, y: number, testo: string, acc = false): Primitiva[] {
  const c = acc ? "acc" : "nero";
  return [
    { t: "linea", x1, y1: y, x2, y2: y, w: 0.8, colore: c },
    { t: "linea", x1, y1: y - 5, x2: x1, y2: y + 5, w: 0.8, colore: c }, { t: "linea", x1: x2, y1: y - 5, x2, y2: y + 5, w: 0.8, colore: c },
    { t: "linea", x1, y1: y, x2: x1 + 6, y2: y - 3, w: 0.8, colore: c }, { t: "linea", x1, y1: y, x2: x1 + 6, y2: y + 3, w: 0.8, colore: c },
    { t: "linea", x1: x2, y1: y, x2: x2 - 6, y2: y - 3, w: 0.8, colore: c }, { t: "linea", x1: x2, y1: y, x2: x2 - 6, y2: y + 3, w: 0.8, colore: c },
    { t: "testo", x: (x1 + x2) / 2, y: y - 4, s: testo, size: 10, bold: true, ancora: "middle", colore: c },
  ];
}
/** Quota verticale con frecce e testo a sinistra (ancora end) o a destra (start). */
function quotaV(x: number, y1: number, y2: number, testo: string, lato: "sx" | "dx", acc = false): Primitiva[] {
  const c = acc ? "acc" : "nero";
  return [
    { t: "linea", x1: x, y1, x2: x, y2, w: 0.8, colore: c },
    { t: "linea", x1: x - 5, y1, x2: x + 5, y2: y1, w: 0.8, colore: c }, { t: "linea", x1: x - 5, y1: y2, x2: x + 5, y2, w: 0.8, colore: c },
    { t: "linea", x1: x, y1, x2: x - 3, y2: y1 + 6, w: 0.8, colore: c }, { t: "linea", x1: x, y1, x2: x + 3, y2: y1 + 6, w: 0.8, colore: c },
    { t: "linea", x1: x, y1: y2, x2: x - 3, y2: y2 - 6, w: 0.8, colore: c }, { t: "linea", x1: x, y1: y2, x2: x + 3, y2: y2 - 6, w: 0.8, colore: c },
    { t: "testo", x: lato === "sx" ? x - 6 : x + 6, y: (y1 + y2) / 2 + 4, s: testo, size: 10, bold: true, ancora: lato === "sx" ? "end" : "start", colore: c },
  ];
}

/** Pianta vista dall'alto: muro (parete/patio) o piantoni dietro (isola), campate, piantoni A–D, traversi S1–S4 e T1–T3, quote L, L1–L3, S. */
export function disegnoPianta(v: Record<string, string>, n: number): Primitiva[] {
  const tipo = installazioneDi(v, n) || "Parete";
  const k = campate(v, n);
  const x0 = 95, x1 = 400, yR = 48, yF = 182; // yR = lato muro (dietro), yF = lato giardino (davanti)
  const p: Primitiva[] = [];
  const xs = Array.from({ length: k + 1 }, (_, i) => x0 + ((x1 - x0) * i) / k);
  const lettere = ["A", "B", "C", "D"];
  if (tipo !== "Isola") {
    p.push({ t: "rett", x: x0 - 20, y: yR - 16, w: x1 - x0 + 40, h: 14, riempi: "muro" });
    p.push({ t: "testo", x: (x0 + x1) / 2, y: yR - 20, s: tipo === "Patio" ? "MURO / STRUTTURA ESISTENTE" : "MURO DI CASA", size: 9, ancora: "middle", colore: "grigio" });
  }
  // telaio
  p.push({ t: "rett", x: x0, y: yR, w: x1 - x0, h: yF - yR, riempi: "chiaro" });
  p.push({ t: "linea", x1: x0, y1: yR, x2: x1, y2: yR, w: 2 }, { t: "linea", x1: x0, y1: yF, x2: x1, y2: yF, w: 2.4 });
  xs.forEach((x, i) => {
    const trav = val(v, "traversi", n, `S${i + 1}`);
    p.push({ t: "linea", x1: x, y1: yR, x2: x, y2: yF, w: trav ? 2.6 : 1.6, colore: trav ? "acc" : "nero" });
    p.push({ t: "testo", x: x + (i === k ? -5 : 5), y: (yR + yF) / 2 + 4, s: `S${i + 1}${trav ? " +" : ""}`, size: 9, bold: !!trav, ancora: i === k ? "end" : "start", colore: trav ? "acc" : "grigio" });
    if (tipo !== "Patio") {
      p.push({ t: "rett", x: x - 6, y: yF - 6, w: 12, h: 12, riempi: "piantone" });
      const h = val(v, "piantoni", n, lettere[i]);
      p.push({ t: "testo", x, y: yF + 19, s: lettere[i] + (h ? ` ${h}` : ""), size: 9, bold: true, ancora: "middle" });
      if (tipo === "Isola") {
        p.push({ t: "rett", x: x - 6, y: yR - 6, w: 12, h: 12, riempi: "piantone" });
        const h1 = val(v, "piantoni", n, `${lettere[i]}1`);
        p.push({ t: "testo", x, y: yR - 11, s: `${lettere[i]}1${h1 ? ` ${h1}` : ""}`, size: 9, bold: true, ancora: "middle" });
      }
    }
  });
  if (tipo === "Isola") {
    for (let i = 0; i < k; i++) {
      const t = val(v, "traversi", n, `T${i + 1}`);
      const ym = yR + 9;
      if (t) p.push({ t: "linea", x1: xs[i] + 6, y1: ym, x2: xs[i + 1] - 6, y2: ym, w: 2.4, colore: "acc" });
      p.push({ t: "testo", x: (xs[i] + xs[i + 1]) / 2, y: ym + 13, s: `T${i + 1}${t ? " +" : ""}`, size: 9, bold: !!t, ancora: "middle", colore: t ? "acc" : "grigio" });
    }
  }
  // quote
  if (k > 1) for (let i = 0; i < k; i++) p.push(...quotaO(xs[i], xs[i + 1], 220, etichetta(`L${i + 1}`, val(v, "dimensioni", n, `L${i + 1}`))));
  p.push(...quotaO(x0, x1, 252, etichetta("L", val(v, "dimensioni", n, "L")), true));
  p.push(...quotaV(52, yR, yF, etichetta("S", val(v, "dimensioni", n, "S")), "sx", true));
  p.push({ t: "testo", x: 4, y: yF + 4, s: "davanti", size: 8, colore: "grigio" });
  if (tipo === "Isola") p.push({ t: "testo", x: 4, y: yR + 4, s: "dietro", size: 8, colore: "grigio" });
  return p;
}

/** Prospetto laterale: muro o piantone dietro, telo in pendenza, piantone davanti, quote H, H1, A e S. */
export function disegnoProspetto(v: Record<string, string>, n: number): Primitiva[] {
  const tipo = installazioneDi(v, n) || "Parete";
  const xR = 120, xF = 350, yTerra = 228, yTop = 30, yFr = 80;
  const p: Primitiva[] = [];
  p.push({ t: "rett", x: 70, y: yTerra, w: 340, h: 7, riempi: "muro" });
  if (tipo === "Isola") p.push({ t: "rett", x: xR - 7, y: yTop, w: 14, h: yTerra - yTop, riempi: "piantone" });
  else p.push({ t: "rett", x: xR - 22, y: 14, w: 16, h: yTerra - 14, riempi: "muro" });
  // telo in pendenza e gronda
  p.push({ t: "linea", x1: xR, y1: yTop, x2: xF + 6, y2: yFr - 4, w: 2.6 });
  for (let i = 1; i < 8; i++) { const x = xR + ((xF - xR) * i) / 8; const y = yTop + ((yFr - yTop) * i) / 8; p.push({ t: "linea", x1: x, y1: y + 1, x2: x, y2: y + 6, w: 1 }); }
  if (tipo !== "Patio") p.push({ t: "rett", x: xF - 7, y: yFr, w: 14, h: yTerra - yFr, riempi: "piantone" });
  const trav = ["S1", "S2", "S3", "S4"].some((c) => val(v, "traversi", n, c));
  p.push({ t: "linea", x1: xR, y1: yFr + 6, x2: xF, y2: yFr + 6, w: 1, colore: trav ? "acc" : "grigio", tratteggio: true });
  p.push({ t: "testo", x: (xR + xF) / 2, y: yFr + 20, s: trav ? "traverso aggiuntivo (scelto)" : "traverso aggiuntivo (se richiesto)", size: 8, ancora: "middle", colore: trav ? "acc" : "grigio" });
  if (val(v, "optional", n, "TT")) p.push({ t: "rett", x: xR + 2, y: yTop - 9, w: 26, h: 7, riempi: "acc" }, { t: "testo", x: xR + 32, y: yTop - 3, s: "tettuccio", size: 8, colore: "acc" });
  // quote
  const H = val(v, "dimensioni", n, "H"), H1 = val(v, "dimensioni", n, "H1"), S = val(v, "dimensioni", n, "S");
  const Hn = numero(H), H1n = numero(H1);
  const A = Hn != null && H1n != null ? fmt(Hn - H1n) : "";
  p.push(...quotaV(60, yTop, yTerra, etichetta("H", H), "sx", true));
  p.push(...quotaV(374, yFr, yTerra, etichetta("H1", H1), "dx", true));
  p.push(...quotaV(xR + 18, yTop, yFr, etichetta("A", A), "dx"));
  p.push({ t: "linea", x1: xR, y1: yFr, x2: xF - 8, y2: yFr, w: 0.5, colore: "grigio", tratteggio: true });
  p.push(...quotaO(xR, xF, 258, etichetta("S", S), true));
  p.push({ t: "testo", x: 74, y: yTerra - 6, s: tipo === "Isola" ? "dietro" : "muro", size: 8, ancora: "start", colore: "grigio" });
  p.push({ t: "testo", x: xF - 10, y: yTerra - 6, s: "davanti", size: 8, ancora: "end", colore: "grigio" });
  return p;
}

const COLORI_SVG = { nero: "#111827", grigio: "#6b7280", acc: "#c2410c" };
const RIEMPI_SVG = { muro: "#d1d5db", chiaro: "#fff7ed", piantone: "#374151", acc: "#ea580c" };
const escSvg = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Disegno in SVG (per il modulo da compilare e per la scheda HTML). */
export function svgDa(prim: Primitiva[], titolo = ""): string {
  const corpo = prim.map((q) => {
    if (q.t === "linea") return `<line x1="${q.x1}" y1="${q.y1}" x2="${q.x2}" y2="${q.y2}" stroke="${COLORI_SVG[q.colore ?? "nero"]}" stroke-width="${q.w ?? 1}"${q.tratteggio ? ' stroke-dasharray="6 4"' : ""}/>`;
    if (q.t === "rett") return `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${RIEMPI_SVG[q.riempi]}"${q.riempi === "chiaro" ? ' stroke="#111827" stroke-width="0"' : ""}/>`;
    return `<text x="${q.x}" y="${q.y}" font-size="${q.size ?? 10}"${q.bold ? ' font-weight="bold"' : ""} text-anchor="${q.ancora ?? "start"}" fill="${COLORI_SVG[q.colore ?? "nero"]}">${escSvg(q.s)}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DIS_W} ${DIS_H}" width="100%" font-family="Arial,Helvetica,sans-serif" role="img" aria-label="${escSvg(titolo)}">${corpo}</svg>`;
}

// ---------------------------------------------------------------- scheda HTML per il fornitore

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const siNo = (s: string) => (s ? "Sì" : "—");

/** Testi leggibili di una pergola (usati dalla scheda HTML e dal PDF). */
export function righePergola(v: Record<string, string>, n: number): { titolo: string; sezioni: { nome: string; voci: [string, string][] }[]; avvisi: Avviso[] } {
  const g = (gr: string, c: string) => val(v, gr, n, c);
  const tipo = installazioneDi(v, n);
  const S = numero(g("dimensioni", "S"));
  const p = pendenzaConsigliata(S);
  const piantoni = (tipo === "Isola" ? ["A", "B", "C", "D", "A1", "B1", "C1", "D1"] : ["A", "B", "C", "D"]).filter((c) => g("piantoni", c));
  const traversi = [...["S1", "S2", "S3", "S4"], ...(tipo === "Isola" ? ["T1", "T2", "T3"] : [])].filter((c) => g("traversi", c));
  const misure: [string, string][] = [
    ["L = larghezza (lato lungo il muro)", g("dimensioni", "L")],
    ["S = sporgenza (dal muro verso il giardino)", g("dimensioni", "S")],
    ["H = altezza dietro, escluso tettuccio", g("dimensioni", "H")],
    ["H1 = altezza dei piantoni davanti", g("dimensioni", "H1")],
    ...(["L1", "L2", "L3"].filter((c) => g("dimensioni", c)).map((c) => [`${c} = larghezza campata ${c.slice(1)}`, g("dimensioni", c)] as [string, string])),
  ];
  return {
    titolo: `Pergola ${n}${tipo ? ` · installazione ${tipo.toUpperCase()}` : ""} · quantità ${g("qta", "qta") || "1"}`,
    sezioni: [
      { nome: "Misure (cm)", voci: misure.map(([a, b]) => [a, b ? `${b} cm` : "—"]) },
      ...(p ? [{ nome: "Pendenza (tabella del fornitore, riferimento)", voci: [["Dislivello A al 10%", `${fmt(p.a10)} cm`], ["Dislivello A al 15%", `${fmt(p.a15)} cm`]] as [string, string][] }] : []),
      ...(piantoni.length ? [{ nome: "Altezza dei singoli piantoni (cm)", voci: piantoni.map((c) => [`Piantone ${c}`, `${g("piantoni", c)} cm`] as [string, string]) }] : []),
      { nome: "Colori", voci: [["Struttura", g("colore", "struttura") || "—"], ["Tessuto", g("colore", "tessuto") || "—"], ["Ovaline", g("colore", "ovaline") || "—"]] },
      { nome: "Motore, telo e optional", voci: [
        ["Motore (vista frontale)", g("motore", "lato") || "—"],
        ["Telo assemblato", g("telo", "assemblato") || "—"],
        ...OPTIONAL_LIPARI.map((o) => [`${o.nome} (${o.campo})`, siNo(g("optional", o.campo))] as [string, string]),
      ] },
      { nome: "Traversi aggiuntivi", voci: [["Posizioni (vedi pianta)", traversi.length ? traversi.join(", ") : "nessuno"]] },
      { nome: "Illuminazione SIRIO", voci: [
        ["N° faretti", g("illuminazione", "faretti") || "—"], ["Stripe LED", siNo(g("illuminazione", "strip"))],
        ["N° ovaline", g("illuminazione", "ovaline") || "—"], ["Ovaline LED", siNo(g("illuminazione", "ovalineled"))],
      ] },
    ],
    avvisi: avvisiPergola(v, n),
  };
}

/** Riepilogo per il fornitore (segnaposto `{{riepilogo_lipari}}`): una pagina per pergola, dati a sinistra e disegni quotati a destra. */
export function htmlRiepilogoLipari(v: Record<string, string>): string {
  const pergole = pergoleCompilate(v);
  const elenco = pergole.length ? pergole : [1];
  return elenco.map((n, i) => {
    const r = righePergola(v, n);
    const tab = r.sezioni.map((s) => `<table class="voci"><tr><th colspan="2">${esc(s.nome)}</th></tr>${s.voci.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="v">${esc(b)}</td></tr>`).join("")}</table>`).join("");
    const avv = r.avvisi.filter((a) => a.livello === "attenzione").map((a) => `<p class="avv">Attenzione: ${esc(a.testo)}</p>`).join("");
    return `<section class="perg${i ? " nuova" : ""}"><h2>${esc(r.titolo)}</h2>${avv}<div class="griglia"><div class="dati">${tab}</div><div class="disegni"><figure>${svgDa(disegnoPianta(v, n), "Pianta")}<figcaption>Pianta vista dall'alto — misure in cm</figcaption></figure><figure>${svgDa(disegnoProspetto(v, n), "Prospetto laterale")}<figcaption>Prospetto laterale — H escluso tettuccio</figcaption></figure></div></div></section>`;
  }).join("");
}

const SITO = (typeof process !== "undefined" && process.env?.APP_URL) || "https://crm-gruppo-pc.vercel.app";
export const IMG_PROFILI_LIPARI = `${SITO}/immagini/lipari/profili.png`;
const IMG_LOGO = `${SITO}/immagini/brand/pc_logo.png`;

const campiNascosti = Array.from({ length: N_PERGOLE }, (_, i) => i + 1)
  .map((n) => `<tr>${GRUPPI_LIPARI.flatMap((g) => CAMPI_LIPARI[g].map((c) => `<td>{{${nomeCampoLipari(g, n, c)}}}</td>`)).join("")}</tr>`).join("");

const righePendenza = `<tr><th>S (cm)</th>${TABELLA_PENDENZA.map((r) => `<td>${r.S}</td>`).join("")}</tr><tr><th>A al 10%</th>${TABELLA_PENDENZA.map((r) => `<td>${fmt(r.a10)}</td>`).join("")}</tr><tr><th>A al 15%</th>${TABELLA_PENDENZA.map((r) => `<td>${fmt(r.a15)}</td>`).join("")}</tr>`;

/** Il modello salvato: la tabella nascosta tiene i nomi dei campi (servono al modulo); nella scheda va il riepilogo leggibile. */
export const MODELLO_LIPARI = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Modulo d'ordine pergola NEW LIPARI {{ordine}}</title>
<style>
 @page{size:A4 landscape;margin:9mm}
 body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#111;margin:14px}
 .testa{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #ea580c;padding-bottom:6px;margin-bottom:8px}
 .testa img{height:54px}.testa h1{font-size:21px;margin:0}.testa .sotto{margin:2px 0 0;color:#6b7280;font-size:12px}
 .dati-ordine td{padding:1px 10px 1px 0;font-size:11px;border:none}
 h2{font-size:14px;margin:6px 0;background:#1f2937;color:#fff;padding:5px 8px;border-radius:4px}
 .perg.nuova{break-before:page;page-break-before:always}
 .griglia{display:flex;gap:12px;align-items:flex-start}.dati{flex:0 0 44%}.disegni{flex:1}
 table.voci{border-collapse:collapse;width:100%;margin-bottom:3px}table.voci th{background:#f3f4f6;text-align:left;font-size:10px;text-transform:uppercase;padding:3px 6px;border:1px solid #d1d5db}
 table.voci td{border:1px solid #e5e7eb;padding:1px 6px;font-size:10px}table.voci td.v{font-weight:bold;width:38%}
 figure{margin:0 0 6px;border:1px solid #e5e7eb;border-radius:6px;padding:4px}figure svg{display:block;width:100%;max-height:68mm}figcaption{font-size:10px;color:#6b7280;text-align:center}
 .avv{background:#fff7ed;border:1px solid #fdba74;color:#9a3412;padding:4px 8px;margin:4px 0;font-weight:bold}
 .fine{break-before:page;page-break-before:always}h3{font-size:12px;margin:10px 0 4px;text-transform:uppercase;color:#374151}
 table.pend{border-collapse:collapse}table.pend th,table.pend td{border:1px solid #d1d5db;padding:2px 6px;text-align:center}table.pend th{background:#f3f4f6}
 table.righe{border-collapse:collapse;width:100%}table.righe th,table.righe td{border:1px solid #d1d5db;padding:3px 6px;text-align:left}table.righe th{background:#f3f4f6}
 .box{border:1px solid #d1d5db;padding:8px;min-height:50px;white-space:normal}.leg{font-size:10px;color:#374151;margin:4px 0}
 .profili{width:100%;max-height:330px;object-fit:contain;border:1px solid #e5e7eb}.nascosta{display:none}
</style></head><body>
<div class="testa"><div><h1>Modulo d'ordine — pergola NEW LIPARI</h1><p class="sotto">Tutte le misure sono in centimetri. Pianta e prospetto riportano i valori scritti.</p></div>
<table class="dati-ordine"><tr><td>Cliente: <b>{{cliente}}</b></td><td>Data: <b>{{data}}</b></td></tr><tr><td>Rif. ordine: <b>{{ordine}}</b> — pratica <b>{{commessa}}</b></td><td>Fornitore: <b>{{fornitore}}</b></td></tr><tr><td colspan="2">Consegna richiesta: <b>{{consegna}}</b></td></tr></table>
<img src="${IMG_LOGO}" alt="P&amp;C"></div>
{{riepilogo_lipari}}
<table class="nascosta"><tbody>${campiNascosti}</tbody></table>
<div class="fine">
<h3>Materiale ordinato</h3>
{{righe}}
<h3>Note</h3><div class="box">{{note_produzione}}</div>
<p class="leg"><b>Legenda optional:</b> SV = sensore vento · SP = sensore pioggia · TT = tettuccio. <b>Telo assemblato:</b> fornito assemblato solo fino a 500 cm di larghezza; oltre (massimo 700 cm) maggiorazione del +5%. <b>L1, L2, L3</b> sono indicate solo se le campate hanno larghezze diverse tra loro.</p>
<h3>Tabella pendenza (dislivello A in cm in base alla sporgenza S)</h3>
<table class="pend">${righePendenza}</table>
<h3>Profili (riferimento, misure in mm)</h3>
<img class="profili" src="${IMG_PROFILI_LIPARI}" alt="Profili NEW LIPARI">
<p class="leg">P&amp;C S.r.l. — Corso Moncenisio 28, Rosta (TO) — info@gruppopec.com — 011 19887497</p>
</div>
</body></html>
`;
