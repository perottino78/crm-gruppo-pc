import test from "node:test";
import assert from "node:assert/strict";
import { pdfDaScheda, pdfPorteInterne, campoFisso } from "../../src/lib/ordini/pdf-moduli";

test("modulo porte interne: PDF verticale con le porte scritte", () => {
  const d = { colore_maniglia: "OTTONE", tab_por_1_stanza: "Cucina", tab_por_1_base: "80" };
  const b = pdfPorteInterne(d, { cliente: "Rossi" });
  assert.equal(Buffer.from(b.slice(0, 5)).toString(), "%PDF-");
  assert.ok(pdfDaScheda("Modulo porte interne", d, "<html></html>"));
});
test("altre schede: nessun PDF", () => {
  assert.equal(pdfDaScheda("Modulo legno", { tab_legno_1_pezzi: "3" }, ""), null);
  assert.equal(pdfDaScheda("x", null, ""), null);
});
test("campoFisso legge il grassetto dopo l'etichetta", () => {
  assert.equal(campoFisso("DESTINAZIONE MERCE: <b>Via Roma 1</b>", "DESTINAZIONE MERCE"), "Via Roma 1");
});
