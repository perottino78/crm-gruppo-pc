import { test } from "node:test";
import assert from "node:assert/strict";
import { conNomeMittente, MITTENTE_AUTOMATICO } from "../../src/lib/mail/mittente";

test("un indirizzo nudo prende il nome «P&C ONE»", () => {
  assert.equal(conNomeMittente("info@gruppopec.com"), "P&C ONE <info@gruppopec.com>");
  assert.equal(conNomeMittente(" <info@gruppopec.com> "), "P&C ONE <info@gruppopec.com>");
});
test("chi ha già nome e indirizzo resta com'è", () => {
  assert.equal(conNomeMittente("Cristina (P&C ONE) <cristina@gruppopec.com>"), "Cristina (P&C ONE) <cristina@gruppopec.com>");
});
test("il mittente automatico ha un nome e l'indirizzo promozionale", () => {
  assert.match(MITTENTE_AUTOMATICO, /^.+ <promozionale@gruppopec\.com>$/);
});
