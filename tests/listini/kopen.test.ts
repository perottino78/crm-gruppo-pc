import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { schedaCliente, schedeDelleTipologie } from "../../src/lib/preventivi/scheda-cliente";
import modelli from "../../prisma/seed-data/kopen_modelli.json";

test("la porta Fortis 90 ha la loro scheda tecnica, una sola per tutte le linee", () => {
  assert.ok(modelli.length > 20);
  for (const m of modelli) {
    const s = schedaCliente(m.tipologia);
    assert.ok(s && s.chiave === "KOPEN", m.tipologia);
  }
  const s = schedaCliente("KOPEN_LISCIO_ALU_ALU")!;
  assert.equal(s.pagine.length, 2);
  assert.ok(/fortis 90/i.test(s.nome) && !/blindat/i.test(s.nome + s.descrizione));
  assert.ok(s.descrizione.includes("RC2") && !/kopen/i.test(s.descrizione) && !/kopen/i.test(s.nome));
  assert.equal(schedeDelleTipologie(["KOPEN_LISCIO_ALU_ALU", "KOPEN_EFFECT_ALU_EST_INT"]).length, 1);
  const root = new URL("../../public", import.meta.url).pathname;
  for (const f of [s.pdf, ...s.pagine]) assert.ok(fs.existsSync(root + f), f);
});

test("la scheda non nomina il fornitore", () => {
  const pdf = fs.readFileSync(new URL("../../public/cataloghi/kopen/Fortis90-scheda-tecnica.pdf", import.meta.url));
  assert.ok(!/kopen/i.test(pdf.toString("latin1")));
});

test("non si confonde con le altre schede", () => {
  assert.equal(schedaCliente("NUVOLA_PARETE")?.chiave, "NUVOLA");
  assert.equal(schedaCliente("OPTIMA_F1A")?.chiave === "KOPEN", false);
});
