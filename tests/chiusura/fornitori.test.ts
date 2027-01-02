import { test } from "node:test";
import assert from "node:assert/strict";
import { pianoFornitori } from "../../src/lib/fornitori/piano";

const scheda = (x: object) => ({ id: "1", ragioneSociale: "Alias srl", partitaIva: null, ruoli: ["FORNITORE"], attivo: true, email: null as string | null, emailOrdini: null, ...x });

test("presente: completa solo i campi vuoti", () => {
  const p = pianoFornitori([scheda({ email: "a@x.it" })], [{ id: "9", rag_soc: "ALIAS S.R.L.", eml: "altro@x.it", eml2: "due@x.it", pec: "p@pec.it" }]);
  assert.equal(p.creare.length, 0);
  assert.equal(p.aggiornare[0].dati.email, undefined);
  assert.equal(p.aggiornare[0].dati.emailOrdini, undefined);
  assert.equal(p.aggiornare[0].dati.pec, "p@pec.it");
});

test("fra due schede uguali si completa quella attiva", () => {
  const p = pianoFornitori([scheda({ id: "viva" }), scheda({ id: "spenta", attivo: false })], [{ id: "9", rag_soc: "Alias", eml: "a@x.it" }]);
  assert.equal(p.aggiornare[0].scheda.id, "viva");
});

test("assente ripetuto nel file: si crea una volta", () => {
  const p = pianoFornitori([], [{ id: "1", rag_soc: "Nuovo SRL" }, { id: "2", rag_soc: "NUOVO S.R.L." }]);
  assert.equal(p.creare.length, 1);
  assert.equal(p.doppioniUniti, 1);
});
