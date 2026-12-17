import { test } from "node:test";
import assert from "node:assert/strict";
import { cosaFareDelLead } from "../../src/lib/lead/doppione";

test("senza lead non si fa nulla", () => {
  assert.deepEqual(cosaFareDelLead(null, "a1", []), { azione: "NIENTE" });
});
test("lead solo per il doppione: nel cestino", () => {
  assert.deepEqual(cosaFareDelLead({ id: "l", appuntamentoId: "a1" }, "a1", [{ id: "a2", stato: "ANNULLATO" }]), { azione: "CESTINO" });
});
test("il cliente ha un altro appuntamento valido: il lead resta e passa a quello", () => {
  assert.deepEqual(cosaFareDelLead({ id: "l", appuntamentoId: "a1" }, "a1", [{ id: "a2", stato: "PROGRAMMATO" }]), { azione: "TIENI", riaggancia: "a2" });
});
test("il lead era già agganciato all'altro appuntamento: resta su quello", () => {
  assert.deepEqual(cosaFareDelLead({ id: "l", appuntamentoId: "a3" }, "a1", [{ id: "a2", stato: "CONFERMATO" }, { id: "a3", stato: "PROGRAMMATO" }]), { azione: "TIENI", riaggancia: "a3" });
});
