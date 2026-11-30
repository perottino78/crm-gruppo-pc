import { test } from "node:test";
import assert from "node:assert/strict";
import { MODELLO_BLINDATO, MODELLI_BLINDATO, SENSI_APERTURA, ACCESSORI } from "../../src/lib/ordini/blindato";
import { compilaScheda, descriviCampi, MODELLI_PRONTI } from "../../src/lib/ordini/scheda-produzione";

test("il modello blindato ha tutti i campi del modulo cartaceo", () => {
  const campi = descriviCampi(MODELLO_BLINDATO);
  const nomi = campi.map((c) => c.nome);
  for (const n of ["responsabile_ordine", "data_rilievo", "rilievo_eseguito_da", "colore_lato_interno", "colore_lato_esterno", "modello", "larghezza", "altezza", "senso_apertura",
    "rivestimento_int_modello", "rivestimento_int_colore", "rivestimento_est_modello", "rivestimento_est_colore", "tipo_maniglia", "note"]) assert.ok(nomi.includes(n), n);
  for (const a of ACCESSORI) assert.deepEqual(campi.find((c) => c.nome === `acc_${a.chiave}`)?.opzioni, ["SI", "NO"], a.chiave);
  assert.deepEqual(campi.find((c) => c.nome === "modello")?.opzioni, MODELLI_BLINDATO);
  assert.equal(campi.find((c) => c.nome === "senso_apertura")?.opzioni.length, SENSI_APERTURA.length);
  assert.ok(MODELLI_PRONTI.some((m) => m.chiave === "blindato"));
});

test("la scheda compilata mostra le scelte con ☒ ☐ e nessun segnaposto", () => {
  const h = compilaScheda(MODELLO_BLINDATO, { modello: MODELLI_BLINDATO[1], senso_apertura: "Tira verso DX", acc_controtelaio: "SI", acc_soglia: "NO", larghezza: "90", altezza: "210", colore_lato_interno: "CROMO" }, "");
  assert.ok(/&#9746; Blindato &quot;Classe 4&quot;|&#9746; Blindato "Classe 4"/.test(h));
  assert.ok(/&#9746; Tira verso DX/.test(h) && /&#9744; Spinge verso SX/.test(h));
  assert.ok(/&#9746; CROMO/.test(h) && h.includes("90") && h.includes("210"));
  assert.ok(!/\{\{/.test(h));
});
