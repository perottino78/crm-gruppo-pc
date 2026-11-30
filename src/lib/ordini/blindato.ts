// Modulo d'ordine «Porte blindate» (richiesta di Ugo 30/11/2026, dal modulo cartaceo «Modulo rilievo blindato CL 3»): una porta per modulo.
// Modello (classe 3 a 1 anta, classe 4 a 2 ante), luce netta, senso di apertura, rivestimento interno ed esterno, colore maniglie e accessori,
// tipo di maniglia/pomolo, accessori richiesti sì/no, note. Logica pura, test in tests/ordini/blindato.test.ts.

export const MODELLI_BLINDATO = ['Blindato "Classe 3" ad 1 anta', 'Blindato "Classe 4" ad 2 ante'];
export const COLORI_MANIGLIE = ["OTTONE", "CROMO", "BRONZO"];
export const SENSI_APERTURA = ["Spinge verso SX", "Spinge verso DX", "Tira verso SX", "Tira verso DX"];
export const TIPI_MANIGLIA = ["Maniglia int. – pomolo fisso", "Maniglia int. – pomolo girevole", "Maniglia int. – maniglia ext"];
/** Accessori richiesti: ogni voce ha la scelta Sì / No (campo `acc_<chiave>`). */
export const ACCESSORI: { chiave: string; etichetta: string }[] = [
  { chiave: "controtelaio", etichetta: "Controtelaio" }, { chiave: "limitatore", etichetta: "Limitatore di apertura" },
  { chiave: "occhiolino", etichetta: "Occhiolino" }, { chiave: "soglia", etichetta: "Soglia a pavimento" },
  { chiave: "cilindro", etichetta: "Serratura cilindro europeo" }, { chiave: "doppia", etichetta: "Doppia serratura (servizio)" },
  { chiave: "riscontro", etichetta: "Riscontro elettrico" },
];

const SITO = (typeof process !== "undefined" && process.env?.APP_URL) || "https://crm-gruppo-pc.vercel.app";
export const IMG_APERTURA_BLINDATO = `${SITO}/immagini/porte-interne/apertura-blindato.png`;
export const IMG_LOGO_BLINDATO = `${SITO}/immagini/brand/pc_logo.png`;

/** Il modello HTML completo (si modifica dall'editor dei moduli: Ordini fornitori › Moduli di rilievo). */
export function modelloBlindato(): string {
  const righeAcc = ACCESSORI.map((a) => `<tr><td style="text-align:left">${a.etichetta}</td><td>{{sc:acc_${a.chiave}|SI|NO}}</td></tr>`).join("");
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Modulo porte blindate — ordine {{ordine}}</title>
<style>
 @page{size:A4;margin:10mm}
 body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;margin:14px}
 table{border-collapse:collapse;width:100%}
 th,td{border:1px solid #888;padding:5px 6px;text-align:center;vertical-align:middle}
 th{background:#eee;font-size:11px}
 .testa td{text-align:left}
 .testa .titolo{font-size:20px;font-weight:bold;text-align:center;border:none}
 .logo img{height:62px}
 h3{margin:12px 0 4px;font-size:12px;border-bottom:2px solid #e5642a}
 .note{border:1px solid #888;min-height:110px;padding:6px;white-space:pre-wrap}
 .due{display:flex;gap:12px} .due > div{flex:1}
 img.leg{width:100%;max-width:520px}
 .firma{margin-top:10px;font-size:10px;color:#555}
</style></head><body>
<table class="testa"><tr>
<td rowspan="5" class="logo" style="width:90px;text-align:center"><img src="${IMG_LOGO_BLINDATO}" alt="P&amp;C"></td>
<td colspan="2" class="titolo">MODULO PORTE BLINDATE</td><td style="border:none;text-align:center">RESPONSABILE ORDINE<br><b>{{responsabile_ordine}}</b></td></tr>
<tr><td>RIFERIMENTO CLIENTE: <b>{{cliente}}</b> — ordine {{ordine}}, pratica {{commessa}}</td><td colspan="2">RILIEVO ESEGUITO DA: <b>{{rilievo_eseguito_da}}</b></td></tr>
<tr><td>DATA RILIEVO: <b>{{data_rilievo}}</b></td><td colspan="2"><b>COLORE MANIGLIE E ACCESSORI</b></td></tr>
<tr><td rowspan="2">DESTINAZIONE MERCE: <b>{{indirizzo}}</b></td><td>LATO INTERNO</td><td>{{sc:colore_lato_interno|${COLORI_MANIGLIE.join("|")}}}</td></tr>
<tr><td>LATO ESTERNO</td><td>{{sc:colore_lato_esterno|${COLORI_MANIGLIE.join("|")}}}</td></tr>
</table>
<h3>MODELLO</h3>
<table><tr><td>{{sc:modello|${MODELLI_BLINDATO.join("|")}}}</td></tr></table>
<div class="due">
<div><h3>MISURE LUCE NETTA DI PASSAGGIO</h3>
<table><tr><th>LARGHEZZA</th><th></th><th>ALTEZZA</th></tr><tr><td>{{larghezza}}</td><td>x</td><td>{{altezza}}</td></tr></table>
<p style="font-size:11px;margin:4px 0 0">Misure standard: larghezza 80 / 85 / 90 cm — altezza 210 / 220 cm</p></div>
<div><h3>SENSO DI APERTURA (vista dall'esterno)</h3>
<table><tr><td style="text-align:left">{{sc:senso_apertura|${SENSI_APERTURA.join("|")}}}</td></tr></table></div>
</div>
<div class="due">
<div><h3>RIVESTIMENTO INTERNO</h3><table><tr><td style="width:30%">MODELLO</td><td>{{rivestimento_int_modello}}</td></tr><tr><td>COLORE</td><td>{{rivestimento_int_colore}}</td></tr></table></div>
<div><h3>RIVESTIMENTO ESTERNO</h3><table><tr><td style="width:30%">MODELLO</td><td>{{rivestimento_est_modello}}</td></tr><tr><td>COLORE</td><td>{{rivestimento_est_colore}}</td></tr></table></div>
</div>
<div class="due">
<div><h3>MANIGLIA</h3><table><tr><td style="text-align:left">{{sc:tipo_maniglia|${TIPI_MANIGLIA.join("|")}}}</td></tr></table></div>
<div><h3>ACCESSORI RICHIESTI</h3><table><tr><th>Accessorio</th><th>SI / NO</th></tr>${righeAcc}</table></div>
</div>
<h3>APERTURA DELLA PORTA</h3><img class="leg" src="${IMG_APERTURA_BLINDATO}" alt="Apertura della porta">
<h3>NOTE</h3><div class="note">{{note}}</div>
<p class="firma">P&amp;C S.r.l. — Corso Moncenisio 28, Rosta (TO) — info@gruppopec.com — 011 19887497</p>
</body></html>
`;
}

export const MODELLO_BLINDATO = modelloBlindato();
