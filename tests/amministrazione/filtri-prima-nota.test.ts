import { test } from "node:test";
import assert from "node:assert/strict";
import { whereMovimenti } from "../../src/lib/amministrazione/filtri";

test("prima nota come BConsole: periodo dal/al vince sul mese, «al» comprende tutto il giorno", () => {
  const w = whereMovimenti({ mese: "2026-11", dal: "2026-12-01", al: "2026-12-02" });
  assert.deepEqual(w.data, { gte: new Date("2026-12-01T00:00:00Z"), lt: new Date("2026-12-03T00:00:00Z") });
  assert.deepEqual(whereMovimenti({ mese: "2026-11" }).data, { gte: new Date("2026-11-01T00:00:00Z"), lt: new Date("2026-12-01T00:00:00Z") });
  assert.deepEqual(whereMovimenti({ dal: "2026-12-01" }).data, { gte: new Date("2026-12-01T00:00:00Z") });
});

test("importo all'italiana, entrata o uscita, al centesimo", () => {
  const w = whereMovimenti({ importo: "2.013,67 €" });
  const fasce = ((w.AND as { OR: { importo: { gte: number; lte: number } }[] }[])[0].OR).map((x) => x.importo);
  const dentro = (n: number) => fasce.some((f) => n >= f.gte && n <= f.lte);
  assert.ok(dentro(2013.67) && dentro(-2013.67), "trova l'entrata e l'uscita");
  assert.ok(!dentro(2013.66) && !dentro(-2013.68) && !dentro(201367), "non i centesimi vicini");
  assert.equal(whereMovimenti({ importo: "abc" }).AND, undefined);
});

test("movimenti senza documenti, anagrafica e ricerca si sommano (AND)", () => {
  const w = whereMovimenti({ doc: "senza", ana: "Meza", q: "saldo", conto: "c1", verso: "uscite" });
  assert.equal(w.contoId, "c1");
  assert.deepEqual(w.importo, { lt: 0 });
  const e = w.AND as object[];
  assert.equal(e.length, 3);
  assert.deepEqual(e[0], { abbinamenti: { none: {} } });
  assert.ok(JSON.stringify(e[1]).includes('"controparte":{"contains":"Meza"'));
  assert.ok(JSON.stringify(e[2]).includes('"descrizione":{"contains":"saldo"'));
  assert.deepEqual(whereMovimenti({ doc: "con" }).AND, [{ abbinamenti: { some: {} } }]);
});
