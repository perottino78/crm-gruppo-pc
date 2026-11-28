import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { schedaCliente, schedeDelleTipologie } from "../../src/lib/preventivi/scheda-cliente";
import prodotti from "../../prisma/seed-data/veranda_prodotti.json";

test("le tende veranda hanno la loro scheda tecnica, una sola per tutte le versioni", () => {
  const tipologie = [...new Set(prodotti.map((p) => p.tipologia))].sort();
  assert.deepEqual(tipologie, [
    "TENDAVERANDA_WINTERBALKON",
    "TENDAVERANDA_WINTERBALKON_FRANGIVENTO",
    "TENDAVERANDA_WINTERBALKON_TOP",
    "TENDAVERANDA_WINTERBALKON_TOP_FRANGIVENTO",
  ]);
  for (const t of tipologie) {
    const s = schedaCliente(t);
    assert.ok(s && s.chiave === "VERANDA", t);
  }
  const s = schedaCliente("TENDAVERANDA_WINTERBALKON")!;
  assert.equal(s.pagine.length, 2);
  assert.ok(s.descrizione.includes("EN 13561") && !/mv ?line|winter|balkon/i.test(s.descrizione));
  assert.equal(schedeDelleTipologie(tipologie).length, 1);
  const root = new URL("../../public", import.meta.url).pathname;
  for (const f of [s.pdf, ...s.pagine]) assert.ok(fs.existsSync(root + f), f);
});

test("la scheda non nomina il fornitore né il nome commerciale del sistema", () => {
  const pdf = fs.readFileSync(new URL("../../public/cataloghi/tende-veranda/Tende-veranda-scheda-tecnica.pdf", import.meta.url));
  assert.ok(!/mv ?line|mv ?living|winter ?balkon/i.test(pdf.toString("latin1")));
});

test("non si confonde con le altre tende e pergole", () => {
  assert.equal(schedaCliente("LUCILLA_PARETE_SINGOLA")?.chiave, "LUCILLA");
  assert.notEqual(schedaCliente("NUVOLA_ISOLA")?.chiave, "VERANDA");
  assert.equal(schedaCliente("TENDA_BRACCI_MADRID"), null);
});
