import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GRUPPO_ALZANTI, TIPOLOGIE_ALZANTI, descrizioneAlzante, eAlzante, labelAlzante, notaAlzante, sottogruppoAlzante } from "../../src/lib/listini/alzanti";
import { labelBreveTipologia, notaInArrivo, sottogruppoDiTipologia } from "../../src/lib/prodotti";

test("alzanti scorrevoli: 6 voci, PVC e PVC Alluminio con scorrevole, scorrevole + fisso e slide", () => {
  const t = Object.keys(TIPOLOGIE_ALZANTI);
  assert.equal(t.length, 6);
  assert.equal(GRUPPO_ALZANTI, "ALZANTI SCORREVOLI");
  assert.deepEqual([...new Set(t.map((x) => sottogruppoAlzante(x)))].sort(), ["PVC", "PVC Alluminio"]);
  assert.deepEqual(t.filter((x) => sottogruppoAlzante(x) === "PVC").map((x) => labelAlzante(x)), ["Scorrevole", "Scorrevole + fisso", "Slide"]);
  assert.equal(eAlzante("FENIX_F1A"), false);
});

test("alzanti: sottogruppo, etichetta e «in arrivo» passano dal listino; render 3D presenti", () => {
  for (const x of Object.keys(TIPOLOGIE_ALZANTI)) {
    assert.equal(sottogruppoDiTipologia(x), sottogruppoAlzante(x));
    assert.equal(labelBreveTipologia(x), labelAlzante(x));
    assert.match(notaInArrivo(x) ?? "", /in arrivo/);
    assert.equal(notaInArrivo(x), notaAlzante(x));
    assert.match(descrizioneAlzante(x), /Alzante scorrevole/);
    assert.ok(existsSync(`public/immagini/serramenti/${TIPOLOGIE_ALZANTI[x].foto}`), x);
  }
});
