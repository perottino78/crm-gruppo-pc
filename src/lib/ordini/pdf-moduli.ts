// Moduli compilati in PDF, in verticale come il modulo cartaceo (richiesta di Ugo 30/11/2026: «porte interne come da modulo caricato in verticale,
// in anteprima e nell'email non si vedeva»). La scheda compilata è un HTML dentro ai Documenti: per l'email, l'anteprima e il «PDF con gli allegati»
// serve un PDF vero. Porte interne (verticale) e pergola NEW LIPARI (orizzontale, 2/12/2026); altri moduli si aggiungono in `pdfDaScheda`.
import { DocumentoPdf, aCapo, larghezzaTesto } from "./pdf";
import { LOGO_PC } from "./logo-pc";
import { COLONNE_PORTA, N_PORTE } from "./porte-interne";
import { DIS_H, disegnoPianta, disegnoProspetto, pergoleCompilate, righePergola, TABELLA_PENDENZA, type Primitiva } from "./lipari";

type Valori = Record<string, string>;
const v = (d: Valori, k: string) => (d[k] ?? "").toString().trim();
const spunta = (d: Valori, k: string, opz: string[]) => opz.map((o) => `${v(d, k).split("|").includes(o) ? "[X]" : "[  ]"} ${o}`).join("   ");

/** Cerca nel testo HTML della scheda un campo fisso scritto in grassetto dopo l'etichetta (cliente, indirizzo): non sta nei valori salvati. */
export function campoFisso(html: string, etichetta: string): string {
  const m = new RegExp(`${etichetta}:?\\s*<b>([\\s\\S]*?)</b>`, "i").exec(html);
  return m ? m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim() : "";
}

/** Modulo porte interne: una pagina verticale con le porte scritte (almeno 8 righe, più pagine se servono). */
export function pdfPorteInterne(d: Valori, fissi: { cliente?: string; indirizzo?: string; ordine?: string } = {}): Uint8Array {
  const pdf = new DocumentoPdf();
  const M = 30, LARG = 595.28 - 2 * M;
  const box = (x: number, y: number, w: number, h: number) => { pdf.linea(x, y, x + w, y, 0.8); pdf.linea(x, y + h, x + w, y + h, 0.8); pdf.linea(x, y, x, y + h, 0.8); pdf.linea(x + w, y, x + w, y + h, 0.8); };
  const cella = (x: number, y: number, w: number, h: number, etichetta: string, valore: string, size = 8.5) => {
    box(x, y, w, h);
    pdf.testo(x + 4, y + h - 11, etichetta, 7, false);
    const righe = aCapo(valore, w - 8, size, true).slice(0, Math.max(1, Math.floor((h - 12) / (size + 2))));
    righe.forEach((r, i) => pdf.testo(x + 4, y + h - 22 - i * (size + 2), r, size, true));
  };
  const intestazione = () => {
    pdf.y = 842 - M;
    pdf.immagine(LOGO_PC, M, 842 - M - 56, 76);
    pdf.testo(M + 100, 842 - M - 24, "MODULO PORTE INTERNE", 18, true);
    pdf.testoDx(M + LARG, 842 - M - 12, "RESPONSABILE ORDINE", 7);
    pdf.testoDx(M + LARG, 842 - M - 24, v(d, "responsabile_ordine"), 9, true);
    const top = 842 - M - 64, mezzo = LARG / 2 - 6;
    const rif = `${fissi.cliente ?? ""}${fissi.ordine ? ` (ordine ${fissi.ordine})` : ""}`.trim();
    cella(M, top - 22, mezzo, 22, "RIFERIMENTO CLIENTE", rif);
    cella(M, top - 44, mezzo, 22, "DATA RILIEVO", v(d, "data_rilievo"));
    cella(M, top - 66, mezzo, 22, "DESTINAZIONE MERCE", fissi.indirizzo ?? "");
    cella(M + mezzo + 12, top - 22, mezzo, 22, "RILIEVO ESEGUITO DA", v(d, "rilievo_eseguito_da"));
    box(M + mezzo + 12, top - 66, mezzo, 44);
    pdf.testo(M + mezzo + 16, top - 33, "MANIGLIA COLORE", 7);
    pdf.testo(M + mezzo + 16, top - 46, spunta(d, "colore_maniglia", ["OTTONE", "ARGENTO"]), 9, true);
    pdf.testo(M + mezzo + 16, top - 60, "* SERRATURA SU SCORREVOLE SEMPRE", 7.5, true);
    pdf.y = top - 66;
  };
  intestazione();
  // avviso luce netta
  let y = pdf.y - 20;
  box(M, y - 4, LARG, 18);
  pdf.testo(M + 8, y + 2, "Le quote sottoindicate riferite alla base e all'altezza si intendono MISURA LUCE NETTA DI PASSAGGIO", 9, true);
  // essenza / articolo / stipite / coprifilo
  y -= 46;
  const w4 = [LARG * 0.26, LARG * 0.24, LARG * 0.2, LARG * 0.3];
  const tit = ["ESSENZA O COLORE", "ARTICOLO", "STIPITE", "COPRIFILO (segnare il tipo desiderato)"];
  const val = [v(d, "essenza_colore"), v(d, "articolo"), v(d, "stipite"), spunta(d, "coprifilo", ["PIATTO", "TONDO", "INGROSSATO"])];
  let x = M;
  w4.forEach((w, i) => { box(x, y, w, 40); pdf.rett(x + 0.5, y + 28, w - 1, 11.5, 0.9); pdf.testo(x + 4, y + 31, tit[i], 7.5, true); aCapo(val[i], w - 8, i === 3 ? 7.5 : 9, true).slice(0, 2).forEach((r, k) => pdf.testo(x + 4, y + 17 - k * 11, r, i === 3 ? 7.5 : 9, true)); x += w; });
  // tabella porte
  const colW = [0.2, 0.05, 0.09, 0.09, 0.1, 0.1, 0.11, 0.11, 0.1, 0.15].map((p) => p * LARG);
  const intest = ["STANZA", "QT", "BASE", "ALTEZZA", "CASSAPORTA", "BATTENTE", "*SCORREV. INT. MURO", "*SCORREV. EXT. MURO", "LIBRO", "CODICE VETRO"];
  const chiavi = COLONNE_PORTA.map((c) => c.nome);
  const piene: number[] = [];
  for (let n = 1; n <= N_PORTE; n++) if (chiavi.some((c) => v(d, `tab_por_${n}_${c}`))) piene.push(n);
  const righe = Math.max(8, piene.length);
  const hRiga = 26;
  y -= 14;
  const testaTabella = (yy: number) => {
    let xx = M;
    colW.forEach((w, i) => { box(xx, yy - 22, w, 22); pdf.rett(xx + 0.5, yy - 21.5, w - 1, 21, 0.9); aCapo(intest[i], w - 4, 6.5, true).slice(0, 2).forEach((r, k) => pdf.testo(xx + 3, yy - 9 - k * 8, r, 6.5, true)); xx += w; });
    return yy - 22;
  };
  pdf.testo(M, y + 2, "TIPOLOGIE APERTURE - senso inteso a spingere (scrivere DX o SX sotto il tipo di apertura)", 7.5, true);
  y = testaTabella(y - 4);
  for (let r = 0; r < righe; r++) {
    if (y - hRiga < 150 && r < righe) { // lascia posto a note e legenda sull'ultima pagina; altrimenti nuova pagina
      if (righe - r > 4 || y - hRiga < 60) { pdf.nuovaPagina(); intestazione(); y = testaTabella(842 - M - 160); }
    }
    const n = piene[r];
    let xx = M;
    colW.forEach((w, i) => { box(xx, y - hRiga, w, hRiga); if (n) { const t = v(d, `tab_por_${n}_${chiavi[i]}`); aCapo(t, w - 6, 9, true).slice(0, 2).forEach((rr, k) => pdf.testo(xx + 3, y - 11 - k * 10, rr, 9, true)); } xx += w; });
    y -= hRiga;
  }
  // note
  y -= 14;
  const hNote = Math.max(70, Math.min(150, y - 60));
  box(M, y - hNote, LARG, hNote);
  pdf.testo(M + LARG / 2 - 10, y - 11, "NOTE", 9);
  aCapo(v(d, "note"), LARG - 12, 9).slice(0, Math.floor((hNote - 24) / 11)).forEach((r, k) => pdf.testo(M + 6, y - 26 - k * 11, r, 9));
  pdf.testo(M, 38, "Sensi di apertura visti dall'interno della stanza: DX = cerniere a destra, SX = cerniere a sinistra. Coprifilo: ringrossato, piatto o tondo.", 7);
  return pdf.toBytes((n, tot) => `Modulo porte interne - pagina ${n} di ${tot}`);
}

type Rgb = [number, number, number];
const ARANCIO: Rgb = [0.92, 0.35, 0.05], ARANCIO_SCURO: Rgb = [0.76, 0.25, 0.05], GRIGIO: Rgb = [0.42, 0.45, 0.5];
/** Toglie i caratteri che l'Helvetica del PDF non sa scrivere. */
const pulito = (t: string) => t.replace(/[^\x20-\x7E\u00A0-\u00FF€’‘“”–—…•]/g, "").trim();

/** Disegna le primitive dei disegni NEW LIPARI nel PDF: (ox, oy) = angolo in basso a sinistra, k = scala. */
function disegna(pdf: DocumentoPdf, prim: Primitiva[], ox: number, oy: number, k: number) {
  const X = (x: number) => ox + x * k, Y = (y: number) => oy + (DIS_H - y) * k;
  const col = (c?: string): Rgb | undefined => (c === "acc" ? ARANCIO_SCURO : c === "grigio" ? GRIGIO : undefined);
  for (const q of prim) {
    if (q.t === "rett") {
      const grigio = q.riempi === "muro" ? 0.8 : q.riempi === "piantone" ? 0.25 : q.riempi === "chiaro" ? 0.985 : 0;
      pdf.rett(X(q.x), Y(q.y + q.h), q.w * k, q.h * k, grigio, q.riempi === "acc" ? ARANCIO : q.riempi === "chiaro" ? [1, 0.97, 0.93] : undefined);
    } else if (q.t === "linea") pdf.linea(X(q.x1), Y(q.y1), X(q.x2), Y(q.y2), (q.w ?? 1) * k, { rgb: col(q.colore), tratteggio: q.tratteggio });
    else {
      const size = (q.size ?? 10) * k, s = pulito(q.s), w = larghezzaTesto(s, size, q.bold);
      const x = q.ancora === "middle" ? X(q.x) - w / 2 : q.ancora === "end" ? X(q.x) - w : X(q.x);
      pdf.testo(x, Y(q.y), s, size, !!q.bold, false, col(q.colore));
    }
  }
}

/** Modulo pergola NEW LIPARI: una pagina A4 orizzontale per pergola (dati a sinistra, pianta e prospetto quotati a destra), poi note e tabella pendenza. */
export function pdfLipari(d: Valori, fissi: { cliente?: string; ordine?: string; data?: string; fornitore?: string } = {}): Uint8Array {
  const pdf = new DocumentoPdf({ orizzontale: true });
  const W = pdf.W, H = pdf.H, M = 28;
  const intestazione = () => {
    pdf.immagine(LOGO_PC, M, H - M - 48, 64);
    pdf.testo(M + 82, H - M - 20, "MODULO D'ORDINE - PERGOLA NEW LIPARI", 17, true);
    pdf.testo(M + 82, H - M - 36, "Tutte le misure sono in centimetri. Pianta e prospetto riportano i valori scritti.", 9, false, false, GRIGIO);
    const righe: [string, string][] = [["Cliente", fissi.cliente ?? ""], ["Rif. ordine", fissi.ordine ?? ""], ["Data", fissi.data ?? ""], ["Fornitore", fissi.fornitore ?? ""]];
    righe.filter(([, x]) => x).forEach(([a, b], i) => { pdf.testoDx(W - M - 170, H - M - 12 - i * 12, `${a}:`, 8, false); pdf.testo(W - M - 166, H - M - 12 - i * 12, pulito(b).slice(0, 40), 8.5, true); });
    pdf.rett(M, H - M - 58, W - 2 * M, 2.5, 0, ARANCIO);
  };
  const pergole = pergoleCompilate(d);
  for (const [i, n] of (pergole.length ? pergole : [1]).entries()) {
    if (i) pdf.nuovaPagina();
    intestazione();
    const r = righePergola(d, n);
    let y = H - M - 84;
    pdf.rett(M, y - 5, W - 2 * M, 20, 0, [0.12, 0.16, 0.22]);
    pdf.testo(M + 8, y + 1, pulito(r.titolo), 12, true, false, [1, 1, 1]);
    y -= 20;
    for (const a of r.avvisi.filter((x) => x.livello === "attenzione")) { aCapo("ATTENZIONE: " + pulito(a.testo), W - 2 * M - 10, 8.5, true).forEach((t) => { pdf.testo(M + 4, y, t, 8.5, true, false, ARANCIO_SCURO); y -= 11; }); }
    // dati a sinistra
    const xS = M, wS = 400, hR = 10.6;
    let yS = y - 4;
    for (const sez of r.sezioni) {
      pdf.rett(xS, yS - hR + 3, wS, hR, 0.92);
      pdf.testo(xS + 4, yS - 5.5, pulito(sez.nome).toUpperCase(), 7, true);
      yS -= hR;
      for (const [a, b] of sez.voci) {
        pdf.testo(xS + 4, yS - 5.5, pulito(a), 8);
        pdf.testo(xS + 260, yS - 5.5, pulito(b).slice(0, 34), 8, true);
        pdf.linea(xS, yS - hR + 3, xS + wS, yS - hR + 3, 0.3, { rgb: [0.85, 0.85, 0.85] });
        yS -= hR;
      }
      yS -= 2;
    }
    // disegni a destra
    const k = 0.78, xD = W - M - 440 * k;
    const hDis = DIS_H * k;
    const yPianta = y - 6 - hDis;
    disegna(pdf, disegnoPianta(d, n), xD, yPianta, k);
    pdf.testo(xD + 4, yPianta - 4, "Pianta vista dall'alto - misure in cm", 8, false, false, GRIGIO);
    const yPros = yPianta - 14 - hDis;
    disegna(pdf, disegnoProspetto(d, n), xD, yPros, k);
    pdf.testo(xD + 4, yPros - 4, "Prospetto laterale - H escluso tettuccio", 8, false, false, GRIGIO);
  }
  // ultima pagina: note, legenda, tabella pendenza
  pdf.nuovaPagina();
  intestazione();
  let y = H - M - 84;
  pdf.testo(M, y, "NOTE", 10, true); y -= 6;
  const note = aCapo(pulito(v(d, "note_produzione")) || "-", W - 2 * M - 12, 9.5).slice(0, 14);
  const hNote = Math.max(60, note.length * 12 + 14);
  pdf.linea(M, y, W - M, y, 0.6); pdf.linea(M, y - hNote, W - M, y - hNote, 0.6); pdf.linea(M, y, M, y - hNote, 0.6); pdf.linea(W - M, y, W - M, y - hNote, 0.6);
  note.forEach((t, i) => pdf.testo(M + 6, y - 14 - i * 12, t, 9.5));
  y -= hNote + 22;
  for (const t of ["Legenda optional: SV = sensore vento - SP = sensore pioggia - TT = tettuccio.", "Telo assemblato: fornito assemblato solo fino a 500 cm di larghezza; oltre (massimo 700 cm) maggiorazione del +5%.", "L1, L2, L3: indicate solo se le campate hanno larghezze diverse tra loro."]) { pdf.testo(M, y, t, 9); y -= 13; }
  y -= 12;
  pdf.testo(M, y, "TABELLA PENDENZA - dislivello A (cm) in base alla sporgenza S (cm)", 10, true); y -= 8;
  const cw = (W - 2 * M - 70) / TABELLA_PENDENZA.length;
  const riga = (et: string, celle: string[], grassetto: boolean) => {
    pdf.rett(M, y - 14, 70, 14, 0.92); pdf.testo(M + 4, y - 10, et, 8.5, true);
    celle.forEach((c, i) => { const x = M + 70 + i * cw; pdf.testo(x + cw / 2 - larghezzaTesto(c, 8.5, grassetto) / 2, y - 10, c, 8.5, grassetto); pdf.linea(x, y, x, y - 14, 0.4); });
    pdf.linea(M, y, W - M, y, 0.4); y -= 14; pdf.linea(M, y, W - M, y, 0.4);
  };
  const n1 = (x: number) => x.toLocaleString("it-IT", { maximumFractionDigits: 1 });
  riga("S", TABELLA_PENDENZA.map((t) => String(t.S)), true);
  riga("A al 10%", TABELLA_PENDENZA.map((t) => n1(t.a10)), false);
  riga("A al 15%", TABELLA_PENDENZA.map((t) => n1(t.a15)), false);
  pdf.testo(M, 40, "P&C S.r.l. - Corso Moncenisio 28, Rosta (TO) - info@gruppopec.com - 011 19887497", 8, false, false, GRIGIO);
  return pdf.toBytes((n, tot) => `Modulo pergola NEW LIPARI - pagina ${n} di ${tot}`);
}

/** Se la scheda compilata (HTML + valori) ha un PDF in verticale lo restituisce, altrimenti null. */
export function pdfDaScheda(nome: string, dati: unknown, html: string): Uint8Array | null {
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) return null;
  const d = dati as Valori;
  const eInterne = /<title>Modulo porte interne/i.test(html) || Object.keys(d).some((k) => k.startsWith("tab_por_")) || (/porte interne/i.test(nome) && "coprifilo" in d);
  if (eInterne) return pdfPorteInterne(d, { cliente: campoFisso(html, "RIFERIMENTO CLIENTE"), indirizzo: campoFisso(html, "DESTINAZIONE MERCE") });
  const eLipari = /<title>Modulo d'ordine pergola NEW LIPARI/i.test(html) || "tab_installazione_1_tipo" in d;
  if (eLipari) return pdfLipari(d, { cliente: campoFisso(html, "Cliente"), ordine: campoFisso(html, "Rif\\. ordine"), data: campoFisso(html, "Data"), fornitore: campoFisso(html, "Fornitore") });
  return null;
}
