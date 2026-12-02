import { test } from "node:test";
import assert from "node:assert/strict";
import { ordina, leggiOrdine, corrisponde } from "../../src/lib/ricerca/ordinamento";

const d = (s: string) => new Date(s);
const lista = [
  { n: "Zeta srl", d: d("2026-03-01") },
  { n: "àlfa", d: d("2026-01-01") },
  { n: "", d: null },
  { n: "Beta", d: d("2026-02-01") },
];

test("ordina per data e per nome", () => {
  const nomi = (o: Parameters<typeof ordina>[1]) => ordina(lista, o, (x) => x.d, (x) => x.n).map((x) => x.n);
  assert.deepEqual(nomi("recenti"), ["Zeta srl", "Beta", "àlfa", ""]);
  assert.deepEqual(nomi("vecchi"), ["àlfa", "Beta", "Zeta srl", ""]);
  assert.deepEqual(nomi("az"), ["àlfa", "Beta", "Zeta srl", ""]);
  assert.deepEqual(nomi("za"), ["Zeta srl", "Beta", "àlfa", ""]);
});

test("ordine dall'indirizzo e ricerca a parole", () => {
  assert.equal(leggiOrdine("desc"), "recenti");
  assert.equal(leggiOrdine("asc"), "vecchi");
  assert.equal(leggiOrdine("boh", "vecchi"), "vecchi");
  assert.equal(leggiOrdine("az"), "az");
  assert.ok(corrisponde("rossi 12", ["Ordine 12/2026", "Mario Rossi"]));
  assert.ok(corrisponde("perché", ["PERCHE"]));
  assert.ok(!corrisponde("verdi", ["Mario Rossi"]));
  assert.ok(corrisponde("", []));
});
