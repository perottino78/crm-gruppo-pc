import { test } from "node:test";
import assert from "node:assert/strict";
import { FAMIGLIE_CATALOGO, MOTORI, GUIDA_MOTORI, ALTEZZE_GUIDA, LARGHEZZE_GUIDA, coppiaConsigliata } from "../../src/lib/listini/catalogo-tapparelle";

test("tutte le famiglie del catalogo tapparelle sono coperte", () => {
  assert.equal(FAMIGLIE_CATALOGO.length, 20);
  const slug = FAMIGLIE_CATALOGO.map((f) => f.slug);
  for (const s of ["tapparelle-ariel", "tapparelle-zaza", "alea", "l08", "l14", "l15", "c09", "c12", "tapparelle-obliqua", "tapparelle-lupin", "secure-e09", "tapparelle-vega", "tapparelle-soleil"]) assert.ok(slug.includes(s), s);
  assert.equal(new Set(slug).size, slug.length);
});

test("nei testi del catalogo il fornitore non è mai nominato", () => {
  const tutto = JSON.stringify([FAMIGLIE_CATALOGO.map(({ foto, ...resto }) => resto), MOTORI, GUIDA_MOTORI]).toLowerCase();
  for (const parola of ["pracal", "irosh", "movitec"]) assert.ok(!tutto.includes(parola), parola);
});

test("la guida alla scelta del motore è una griglia 21 × 24 per ogni profilo", () => {
  assert.equal(GUIDA_MOTORI.length, 19);
  for (const g of GUIDA_MOTORI) {
    assert.equal(g.righe.length, ALTEZZE_GUIDA.length);
    for (const r of g.righe) assert.equal(r.length, LARGHEZZE_GUIDA.length);
  }
});

test("la coppia consigliata cresce con la misura", () => {
  const piccola = coppiaConsigliata("L14", 100, 120);
  const grande = coppiaConsigliata("L14", 280, 280);
  assert.ok(piccola !== null && grande !== null && grande >= piccola);
  assert.equal(MOTORI.length, 20);
});
