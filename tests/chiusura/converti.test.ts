import { test } from "node:test";
import assert from "node:assert/strict";
import { movimento, dataIso, documento, fatturaAcquisto, fatturaVendita } from "../../src/lib/chiusura/converti";
import { soloPieni } from "../../src/lib/clienti/documenti-bconsole";

test("date di BConsole", () => {
  assert.equal(dataIso("30/12/26"), "2026-12-30");
  assert.equal(dataIso("28/02/2027"), "2027-02-28");
  assert.equal(dataIso(""), null);
});

test("fattura di vendita con rate", () => {
  const d = fatturaVendita({ id: "1", tipo: "FAC", num: "1/FE/2026", dat: "02/01/26", ragsoc: "ROSSI MARIO", imponibile: "100.0000", iva: "22", tot: "122", arr_sca: [{ idrat: "9", imp: "122", sta_dsc: "Saldata", dat_sca: "02/01/26", dat_pag: "" }] });
  assert.equal(d.numero, "1/FE/2026");
  assert.deepEqual(d.rate, [{ bcId: "9", descrizione: "", scadenza: "2026-01-02", importo: 122, stato: "Saldata", pagataIl: null }]);
});

test("spesa senza numero del fornitore: numero unico", () => {
  assert.equal(fatturaAcquisto({ id: "7", sigla: "FS", fatforn: "", dat: "01/03/26", rag: "Banca", tot: "2" }).numero, "s.n. BC 7");
});

test("DDT e ordine fornitore", () => {
  assert.equal(documento("ddt", { id: "3", num: "3/2026", ragsoc: "X" }).id, "DDT|3");
  const o = documento("ordiniFornitori", { id: "4", num: "4/2026", ragsoc: "Fornitore", importo: "10", ana_vendita: "ROSSI" });
  assert.equal(o.tipo, "ORDINE_FORNITORE");
  assert.equal(o.imponibile, 10);
});

test("ai rilanci un valore vuoto non cancella quello presente", () => {
  assert.deepEqual(soloPieni({ numero: "1", totale: 0, righe: [], clienteId: null, stato: "Aperto" }), { numero: "1", stato: "Aperto" });
});

test("movimento di prima nota: segno e fatture", () => {
  const m = movimento({ id: "1", dataPagamento: "2026-12-30", impinc: 0, imppag: 488, tipodocumento: "fatfrn", arrFatture: [["10", "5/2026"]] });
  assert.equal(m.importo, -488);
  assert.deepEqual(m.fatture, [{ bcId: "10", numero: "5/2026", tipo: "ACQUISTO" }]);
  assert.deepEqual(movimento({ id: "2", impinc: 10, tipodocumento: "orf", arrFatture: [["1", "x"]] }).fatture, []);
});
