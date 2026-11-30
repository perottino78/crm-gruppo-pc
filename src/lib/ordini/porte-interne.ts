// Modulo d'ordine «Porte interne» (richiesta di Ugo 30/11/2026, dal modulo cartaceo di P&C): intestazione, essenza o colore, articolo,
// stipite, coprifilo (piatto, tondo, ingrossato), colore maniglia, una riga per ogni porta (stanza, quantità, base e altezza di luce netta,
// cassaporta, apertura e senso, codice vetro), note e disegni dei sensi di apertura e dei coprifili. Logica pura, test in tests/ordini/porte-interne.test.ts.

/** Numero di porte che il modulo può contenere (righe `tab_por_<n>_…`). */
export const N_PORTE = 20;

export const MANIGLIE_PORTE = ["OTTONE", "ARGENTO"];
export const COPRIFILI_PORTE = ["PIATTO", "TONDO", "INGROSSATO"];

/** Colonne di ogni porta: DX/SX sotto il tipo di apertura scelto (come nel modulo cartaceo: si scrive DX o SX nella colonna giusta). */
export const COLONNE_PORTA: { nome: string; etichetta: string }[] = [
  { nome: "stanza", etichetta: "Stanza" }, { nome: "qta", etichetta: "Q.tà" }, { nome: "base", etichetta: "Base (luce netta)" },
  { nome: "altezza", etichetta: "Altezza (luce netta)" }, { nome: "cassaporta", etichetta: "Cassaporta" },
  { nome: "battente", etichetta: "Battente DX/SX" }, { nome: "scorr_int", etichetta: "Scorrevole int. muro DX/SX" },
  { nome: "scorr_ext", etichetta: "Scorrevole est. muro DX/SX" }, { nome: "libro", etichetta: "Libro DX/SX" }, { nome: "vetro", etichetta: "Codice vetro" },
];

const SITO = (typeof process !== "undefined" && process.env?.APP_URL) || "https://crm-gruppo-pc.vercel.app";
export const IMG_APERTURE_COPRIFILI = `${SITO}/immagini/porte-interne/aperture-coprifili.png`;
export const IMG_LOGO_PORTE = `${SITO}/immagini/brand/pc_logo.png`;

const c = (n: number, x: string) => `{{tab_por_${n}_${x}}}`;

function rigaPorta(n: number): string {
  const x = (k: string) => c(n, k);
  return `<tbody data-vuoto="auto"><tr class="r1"><td class="s">${x("stanza")}</td><td>${x("qta")}</td><td>${x("base")}</td><td>${x("altezza")}</td><td>${x("cassaporta")}</td><td>${x("battente")}</td><td>${x("scorr_int")}</td><td>${x("scorr_ext")}</td><td>${x("libro")}</td><td class="s">${x("vetro")}</td></tr></tbody>`;
}

/** Il modello HTML completo (si modifica dall'editor dei moduli: Ordini fornitori › Moduli di rilievo). */
export function modelloPorteInterne(): string {
  const porte = Array.from({ length: N_PORTE }, (_, i) => rigaPorta(i + 1)).join("\n");
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Modulo porte interne — ordine {{ordine}}</title>
<style>
 @page{size:A4;margin:10mm}
 body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#111;margin:14px}
 table{border-collapse:collapse;width:100%}
 th,td{border:1px solid #888;padding:4px 5px;text-align:center;vertical-align:middle}
 th{background:#eee;font-size:10px}
 .testa td{text-align:left;font-size:12px}
 .testa .titolo{font-size:20px;font-weight:bold;text-align:center;border:none}
 .logo img{height:60px}
 .r1 td{height:24px} .r1 .s{text-align:left}
 tbody{page-break-inside:avoid}
 .avviso{border:1px solid #888;padding:3px 6px;margin:6px 0;font-size:11px;text-align:center}
 .note{border:1px solid #888;min-height:80px;padding:6px;white-space:pre-wrap}
 h3{margin:10px 0 3px;font-size:12px;border-bottom:2px solid #e5642a}
 img.leg{width:100%;max-width:700px}
 .firma{margin-top:10px;font-size:10px;color:#555}
</style></head><body>
<table class="testa"><tr>
<td rowspan="4" class="logo" style="width:90px;text-align:center"><img src="${IMG_LOGO_PORTE}" alt="P&amp;C"></td>
<td colspan="2" class="titolo">MODULO PORTE INTERNE</td><td style="text-align:center;border:none">RESPONSABILE ORDINE<br><b>{{responsabile_ordine}}</b></td></tr>
<tr><td>RIFERIMENTO CLIENTE: <b>{{cliente}}</b> — ordine {{ordine}}, pratica {{commessa}}</td><td colspan="2">RILIEVO ESEGUITO DA: <b>{{rilievo_eseguito_da}}</b></td></tr>
<tr><td>DATA RILIEVO: <b>{{data_rilievo}}</b></td><td colspan="2">MANIGLIA COLORE: {{sc:colore_maniglia|${MANIGLIE_PORTE.join("|")}}}<br><small>* SERRATURA SU SCORREVOLE SEMPRE</small></td></tr>
<tr><td colspan="3">DESTINAZIONE MERCE: <b>{{indirizzo}}</b></td></tr>
</table>
<p class="avviso">Le quote sottoindicate riferite alla base e all'altezza si intendono <b>MISURA LUCE NETTA DI PASSAGGIO</b></p>
<table>
<tr><th style="width:30%">ESSENZA O COLORE</th><th>ARTICOLO</th><th>STIPITE</th><th>COPRIFILO (segnare il tipo desiderato)</th></tr>
<tr><td>{{essenza_colore}}</td><td>{{articolo}}</td><td>{{stipite}}</td><td>{{sc:coprifilo|${COPRIFILI_PORTE.join("|")}}}</td></tr>
</table>
<div style="height:8px"></div>
<table>
<thead><tr><th rowspan="2">STANZA</th><th rowspan="2">QT</th><th rowspan="2">BASE</th><th rowspan="2">ALTEZZA</th><th rowspan="2">CASSAPORTA</th><th colspan="4">TIPOLOGIE APERTURE — senso inteso a spingere (DX / SX)</th><th rowspan="2">CODICE VETRO</th></tr>
<tr><th>BATTENTE</th><th>*SCORREV. INT. MURO</th><th>*SCORREV. EXT. MURO</th><th>LIBRO</th></tr></thead>
${porte}
</table>
<div style="height:8px"></div>
<h3>NOTE</h3><div class="note">{{note}}</div>
<h3>TIPOLOGIE E SENSI DI APERTURA · COPRIFILI (ringrossato, piatto, tondo)</h3><img class="leg" src="${IMG_APERTURE_COPRIFILI}" alt="Sensi di apertura e coprifili">
<p class="firma">P&amp;C S.r.l. — Corso Moncenisio 28, Rosta (TO) — info@gruppopec.com — 011 19887497</p>
</body></html>
`;
}

export const MODELLO_PORTE_INTERNE = modelloPorteInterne();
