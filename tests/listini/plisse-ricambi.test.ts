import { test } from "node:test";
import assert from "node:assert/strict";
import { RICAMBI_PLISSE, CARTELLE_PLISSE, prodottiCambioRete, OPTIONAL_CAMBIO_RETE, COSTO_INTERVENTO, TIPOLOGIA_CAMBIO_RETE } from "../../src/lib/listini/plisse-ricambi";
import { listinoDiTipologia, sottogruppoDiTipologia, unitaMisura, labelBreveTipologia, finituraDiTipologia } from "../../src/lib/prodotti";

const per = (c: string) => RICAMBI_PLISSE.find((r) => r.codice === c)!;

test("kit rete: 50 celle a misure (10 altezze × 5 larghezze, cm) come nel PDF", () => {
  const g = prodottiCambioRete();
  assert.equal(g.length, 50);
  const p = (h: number, l: number) => g.find((c) => c.altezzaMm === h && c.larghezzaMm === l)?.prezzoBase;
  assert.equal(p(85, 70), 56.81);
  assert.equal(p(145, 130), 74.28);
  assert.equal(p(175, 250), 102.69);
  assert.equal(p(235, 250), 130);
  assert.equal(p(330, 250), 179.16);
});

test("kit rete: tipologia in cm, tendina e listino propri, ", () => {
  const t = TIPOLOGIA_CAMBIO_RETE;
  assert.equal(unitaMisura(t), "cm");
  assert.equal(listinoDiTipologia(t), "PLISSE_CAMBIORETE");
  assert.equal(sottogruppoDiTipologia(t), "Cambio rete (kit)");
  assert.equal(labelBreveTipologia(t), "Cambio rete (kit)");
  assert.equal(finituraDiTipologia(t), null);
});

test("optional del kit rete: +10%, +3%, taglio 12,50 e costo intervento 80 €", () => {
  const o = (n: string) => OPTIONAL_CAMBIO_RETE.find((x) => x.nome.includes(n))!;
  assert.equal(o("colorata").valore, 10);
  assert.equal(o("colorata").tipoPrezzo, "PERCENTUALE");
  assert.equal(o("bilaterale").valore, 3);
  assert.equal(o("Taglio").valore, 12.5);
  assert.equal(o("Costo intervento").valore, 80);
  assert.equal(COSTO_INTERVENTO, 80);
});

test("profili: 7 profili × 5 finiture, al metro", () => {
  const p = RICAMBI_PLISSE.filter((r) => r.cartella === "Profili in alluminio");
  assert.equal(p.length, 35);
  assert.ok(p.every((r) => r.um === "m"));
  assert.equal(p.find((r) => r.descrizione === "Guida superiore (barra 6 mt) — Finto legno")!.vendita, 15.24);
  assert.equal(p.find((r) => r.descrizione === "Profilo 60×30 — Michelangelo")!.vendita, 16.08);
});

test("kit accessori, sfusi, frangivento e costo intervento 80 € come articolo modificabile", () => {
  assert.equal(per("PLI-KA-APCENT").vendita, 41.19);
  assert.equal(per("PLI-KA-BILAT").vendita, 36.05);
  assert.equal(per("PLI-PORTACAL").vendita, 3.61);
  assert.equal(per("PLI-ASTINA").vendita, 10.4);
  assert.equal(per("PLI-FRANGI-PROF").um, "m");
  assert.equal(per("PLI-FRANGI-TAPPO").vendita, 0.54);
  assert.equal(per("PLI-INTERVENTO").vendita, 80);
  assert.equal(RICAMBI_PLISSE.length, 35 + 5 + 7 + 3 + 1);
});

test("codici unici, cartelle note, il testo del cliente non cita il costo dell'intervento", () => {
  assert.equal(new Set(RICAMBI_PLISSE.map((r) => r.codice)).size, RICAMBI_PLISSE.length);
  for (const r of RICAMBI_PLISSE) {
    assert.ok(CARTELLE_PLISSE.includes(r.cartella), r.codice);
    assert.ok(!/€ ?(30|80)/.test(r.descrizioneEstesa), `il cliente non vede la postilla: ${r.codice}`);
  }
  assert.ok(per("PLI-Q2525-GRZ").note.includes("solo bianco"));
});
