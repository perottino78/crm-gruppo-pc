import test from "node:test";
import assert from "node:assert/strict";
import {
  avvisiPergola, campate, CAMPI_LIPARI, disegnoPianta, disegnoProspetto, htmlRiepilogoLipari, MODELLO_LIPARI, pendenzaConsigliata,
  pergoleCompilate, svgDa, TABELLA_PENDENZA,
} from "../../src/lib/ordini/lipari";
import { compilaScheda, descriviCampi, raggruppaCampi, MODELLI_PRONTI } from "../../src/lib/ordini/scheda-produzione";
import { pdfDaScheda, pdfLipari } from "../../src/lib/ordini/pdf-moduli";

test("pendenza: la formula A = 27 + S × pendenza rifà la tabella del fornitore", () => {
  for (const r of TABELLA_PENDENZA) {
    const p = pendenzaConsigliata(r.S)!;
    assert.equal(p.a10, r.a10, `10% con S=${r.S}`);
    assert.equal(p.a15, r.a15, `15% con S=${r.S}`);
    assert.equal(p.fuoriTabella, false);
  }
  assert.equal(pendenzaConsigliata(800)?.fuoriTabella, true);
  assert.equal(pendenzaConsigliata(null), null);
});

test("modello: campi a gruppi per 3 pergole, con i nomi di prima per L, S, H", () => {
  const g = raggruppaCampi(descriviCampi(MODELLO_LIPARI).map((d) => d.nome));
  assert.deepEqual(g.tabelle.map((t) => t.gruppo), Object.keys(CAMPI_LIPARI));
  assert.ok(g.tabelle.every((t) => t.righe.length === 3));
  assert.deepEqual(g.tabelle.find((t) => t.gruppo === "dimensioni")?.colonne, ["L", "S", "H", "H1", "L1", "L2", "L3"]);
  assert.ok(g.singoli.includes("note_produzione"));
  assert.equal(MODELLI_PRONTI.find((m) => m.chiave === "lipari")?.html, MODELLO_LIPARI);
});

test("avvisi: telo oltre 500 cm (+5%), oltre 700 cm, pendenza sotto il 10%, misure in mm", () => {
  assert.match(avvisiPergola({ tab_dimensioni_1_L: "600" }, 1)[0].testo, /\+5%/);
  assert.deepEqual(avvisiPergola({ tab_dimensioni_1_L: "600", tab_telo_1_assemblato: "NO" }, 1), []);
  assert.match(avvisiPergola({ tab_dimensioni_1_L: "750" }, 1)[0].testo, /non si può/);
  const basso = avvisiPergola({ tab_dimensioni_1_S: "400", tab_dimensioni_1_H: "300", tab_dimensioni_1_H1: "250" }, 1);
  assert.ok(basso.some((a) => /pendenza minima/.test(a.testo)));
  assert.equal(avvisiPergola({ tab_dimensioni_1_S: "400", tab_dimensioni_1_H: "320", tab_dimensioni_1_H1: "250" }, 1).length, 0);
  assert.ok(avvisiPergola({ tab_dimensioni_1_L: "6000" }, 1).some((a) => /millimetri/.test(a.testo)));
});

test("pergole compilate e campate", () => {
  assert.deepEqual(pergoleCompilate({ tab_qta_2_qta: "1", tab_dimensioni_3_L: "400" }), [3]);
  assert.equal(campate({}, 1), 1);
  assert.equal(campate({ tab_dimensioni_1_L1: "300", tab_dimensioni_1_L2: "300" }, 1), 2);
  assert.equal(campate({ tab_piantoni_1_A: "250", tab_piantoni_1_B: "250", tab_piantoni_1_C: "250", tab_piantoni_1_D: "250" }, 1), 3);
});

test("disegni quotati con i valori scritti; isola con piantoni dietro, parete con il muro", () => {
  const v = { tab_installazione_1_tipo: "Isola", tab_dimensioni_1_L: "600", tab_dimensioni_1_S: "400", tab_dimensioni_1_H: "320", tab_dimensioni_1_H1: "250", tab_traversi_1_T1: "SI" };
  const testi = disegnoPianta(v, 1).filter((p) => p.t === "testo").map((p) => (p as { s: string }).s);
  assert.ok(testi.includes("L = 600") && testi.includes("S = 400") && testi.includes("A1") && testi.includes("T1 +"));
  const pros = disegnoProspetto(v, 1).filter((p) => p.t === "testo").map((p) => (p as { s: string }).s);
  assert.ok(pros.includes("H = 320") && pros.includes("H1 = 250") && pros.includes("A = 70"));
  const parete = disegnoPianta({ tab_installazione_1_tipo: "Parete" }, 1).filter((p) => p.t === "testo").map((p) => (p as { s: string }).s);
  assert.ok(parete.includes("MURO DI CASA") && !parete.includes("A1"));
  assert.match(svgDa(disegnoPianta(v, 1)), /^<svg[\s\S]*<\/svg>$/);
});

test("scheda: una pagina per pergola compilata, niente pergole vuote, PDF orizzontale", () => {
  const v = { cliente: "Rossi", tab_installazione_1_tipo: "Parete", tab_dimensioni_1_L: "600", tab_dimensioni_1_S: "400", tab_optional_1_SV: "SI", tab_installazione_3_tipo: "Isola", tab_dimensioni_3_L: "300", note_produzione: "Consegna & posa" };
  const html = compilaScheda(MODELLO_LIPARI, v, "<table></table>");
  assert.equal((html.match(/<section class="perg/g) ?? []).length, 2);
  assert.ok(html.includes("Pergola 1 · installazione PARETE") && html.includes("Pergola 3 · installazione ISOLA") && !html.includes("Pergola 2"));
  assert.ok(html.includes("+5%") && html.includes("Sensore vento (SV)") && html.includes("Consegna &amp; posa") && !html.includes("{{"));
  assert.ok(html.includes("Cliente: <b>Rossi</b>"));
  assert.ok(htmlRiepilogoLipari({}).includes("Pergola 1")); // vuoto: resta la prima, da compilare a mano
  const pdf = pdfDaScheda("Scheda produzione.html", v, html)!;
  assert.equal(Buffer.from(pdf.slice(0, 5)).toString(), "%PDF-");
  const testo = Buffer.from(pdf).toString("latin1");
  assert.ok(testo.includes("/MediaBox [0 0 841.89 595.28]") && testo.includes("(Rossi)"));
  assert.equal((testo.match(/\/Type \/Page /g) ?? []).length, 3); // 2 pergole + note e tabella pendenza
  assert.ok(pdfLipari({}).length > 1000);
});
