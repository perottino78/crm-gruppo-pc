import { test } from "node:test";
import assert from "node:assert/strict";
import { MODELLO_PORTE_INTERNE, N_PORTE, COLONNE_PORTA, MANIGLIE_PORTE, COPRIFILI_PORTE } from "../../src/lib/ordini/porte-interne";
import { compilaScheda, descriviCampi, raggruppaCampi, MODELLI_PRONTI } from "../../src/lib/ordini/scheda-produzione";

test("il modello porte interne ha tutti i campi del modulo cartaceo", () => {
  const campi = descriviCampi(MODELLO_PORTE_INTERNE);
  const nomi = campi.map((c) => c.nome);
  for (const n of ["responsabile_ordine", "data_rilievo", "rilievo_eseguito_da", "colore_maniglia", "essenza_colore", "articolo", "stipite", "coprifilo", "note"]) assert.ok(nomi.includes(n), n);
  assert.deepEqual(campi.find((c) => c.nome === "colore_maniglia")?.opzioni, MANIGLIE_PORTE);
  assert.deepEqual(campi.find((c) => c.nome === "coprifilo")?.opzioni, COPRIFILI_PORTE);
  const { tabelle } = raggruppaCampi(nomi);
  const por = tabelle.find((t) => t.gruppo === "por")!;
  assert.equal(por.righe.length, N_PORTE);
  assert.deepEqual(por.colonne.slice().sort(), COLONNE_PORTA.map((c) => c.nome).sort());
  assert.ok(MODELLI_PRONTI.some((m) => m.chiave === "porte"));
});

test("la scheda compilata tiene solo le porte scritte (la prima resta sempre)", () => {
  const h = compilaScheda(MODELLO_PORTE_INTERNE, {
    colore_maniglia: "ARGENTO", coprifilo: "TONDO", essenza_colore: "Rovere",
    tab_por_1_stanza: "Soggiorno", tab_por_1_qta: "1", tab_por_1_base: "80", tab_por_1_altezza: "210", tab_por_1_battente: "DX",
    tab_por_4_stanza: "Bagno", tab_por_4_scorr_int: "SX",
  }, "");
  assert.equal((h.match(/class="r1"/g) ?? []).length, 2);
  assert.ok(h.includes("Soggiorno") && h.includes("Bagno") && h.includes("Rovere"));
  assert.ok(/&#9746; ARGENTO/.test(h) && /&#9744; OTTONE/.test(h) && /&#9746; TONDO/.test(h));
  assert.ok(!h.includes("data-vuoto") && !/\{\{/.test(h));
  assert.equal((compilaScheda(MODELLO_PORTE_INTERNE, {}, "").match(/class="r1"/g) ?? []).length, 1);
});
