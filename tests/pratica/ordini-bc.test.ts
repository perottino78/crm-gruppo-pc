import { test } from "node:test";
import assert from "node:assert/strict";
import { righeDaOrdiniBC, totaliOrdiniBC } from "../../src/lib/commesse/ordini-bc";

const ordine = { numero: "338/2026", imponibile: 8000, totale: 8800, righe: [
  { dsc: "SCINTILLA VETRATA 2300x3000", qta: 6.9, imponibile: 4416 },
  { dsc: "SCINTILLA VETRATA 5300x2200", qta: 11.66, imponibile: 7462.4 },
  { dsc: "", qta: 1, imponibile: 0 },
  { dsc: "FISSO POLICARBONATO 4700x200", qta: 4.7, imponibile: 987 },
] };

test("righeDaOrdiniBC: porta tutte le righe vere e scarta quelle vuote", () => {
  const r = righeDaOrdiniBC([ordine]);
  assert.equal(r.length, 3);
  assert.equal(r[0].dsc, "SCINTILLA VETRATA 2300x3000");
});

test("righeDaOrdiniBC: più ordini dello stesso progetto, in ordine di numero", () => {
  const b = { numero: "12/2026", imponibile: 100, totale: 122, righe: [{ dsc: "Altro", qta: 1, imponibile: 100 }] };
  const r = righeDaOrdiniBC([ordine, b]);
  assert.equal(r[0].dsc, "Altro");
  assert.equal(r.length, 4);
});

test("righeDaOrdiniBC: righe non valide non rompono nulla", () => {
  assert.deepEqual(righeDaOrdiniBC([{ numero: "1/2026", imponibile: 0, totale: 0, righe: null }]), []);
});

test("totaliOrdiniBC: somma gli ordini", () => {
  assert.deepEqual(totaliOrdiniBC([ordine, { numero: "2", imponibile: 100, totale: 122, righe: [] }]), { imponibile: 8100, totale: 8922 });
});
