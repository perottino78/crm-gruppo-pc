// Moduli compilati in PDF, in verticale come il modulo cartaceo (richiesta di Ugo 30/11/2026: «porte interne come da modulo caricato in verticale,
// in anteprima e nell'email non si vedeva»). La scheda compilata è un HTML dentro ai Documenti: per l'email, l'anteprima e il «PDF con gli allegati»
// serve un PDF vero. Per ora le porte interne; altri moduli si aggiungono in `pdfDaScheda`.
import { DocumentoPdf, aCapo } from "./pdf";
import { LOGO_PC } from "./logo-pc";
import { COLONNE_PORTA, N_PORTE } from "./porte-interne";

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

/** Se la scheda compilata (HTML + valori) ha un PDF in verticale lo restituisce, altrimenti null. */
export function pdfDaScheda(nome: string, dati: unknown, html: string): Uint8Array | null {
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) return null;
  const d = dati as Valori;
  const eInterne = /<title>Modulo porte interne/i.test(html) || Object.keys(d).some((k) => k.startsWith("tab_por_")) || (/porte interne/i.test(nome) && "coprifilo" in d);
  if (eInterne) return pdfPorteInterne(d, { cliente: campoFisso(html, "RIFERIMENTO CLIENTE"), indirizzo: campoFisso(html, "DESTINAZIONE MERCE") });
  return null;
}
