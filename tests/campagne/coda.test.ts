import { test } from "node:test";
import assert from "node:assert/strict";
import { puoPartire, faCiclo } from "../../src/lib/campagne/coda";

test("puoPartire: aspetta chi sta ancora spedendo, in programma o in coda", () => {
  assert.equal(puoPartire({ stato: "IN_INVIO" }), false);
  assert.equal(puoPartire({ stato: "PROGRAMMATA" }), false);
  assert.equal(puoPartire({ stato: "IN_CODA" }), false);
  assert.equal(puoPartire({ stato: "INVIATA" }), true);
  assert.equal(puoPartire({ stato: "BOZZA" }), true);
  assert.equal(puoPartire(null), true); // campagna davanti eliminata
});

test("faCiclo: A dopo B e B dopo A è un giro chiuso, una catena no", () => {
  const davanti = new Map<string, string | null>([["B", "A"], ["C", "B"]]);
  assert.equal(faCiclo("A", "B", davanti), true); // B aspetta A: A non può aspettare B
  assert.equal(faCiclo("A", "C", davanti), true); // C → B → A
  assert.equal(faCiclo("D", "C", davanti), false);
  assert.equal(faCiclo("A", "A", new Map()), true);
});
