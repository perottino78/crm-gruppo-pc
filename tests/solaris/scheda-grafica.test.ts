import { test } from "node:test";
import assert from "node:assert/strict";
import { DATI_SOLARIS, dividiVoci, fotoScheda, tipoScheda } from "../../src/lib/solaris/scheda-grafica";

test("schede Solaris: tipo e nome dal titolo dello Studio", () => {
  assert.deepEqual(tipoScheda("Inverter Stealth ST-INV-S6.0 6 kW (ibrido)"), { tipo: "INVERTER", etichetta: "Inverter", nome: "Stealth ST-INV-S6.0 6 kW (ibrido)" });
  assert.equal(tipoScheda("Batteria Stealth SP-HE10250 5,12 kWh").tipo, "BATTERIA");
  assert.equal(tipoScheda("Modulo fotovoltaico VDS 460 W").tipo, "PANNELLO");
  assert.equal(tipoScheda("Qualcos'altro").tipo, "ALTRO");
});

test("schede Solaris: foto dal listino per codice e voci in evidenza", () => {
  assert.match(String(fotoScheda("Stealth ST-INV-SL10.0 10 kW (ibrido, batteria 48 V)")), /^\/immagini\/solaris-bc\//);
  assert.equal(fotoScheda("Pannello sconosciuto XYZ"), null);
  const sc = { titolo: "Inverter X", voci: [["Tipo", "Ibrido"], ["Potenza nominale AC", "6 kW"], ["Peso", "20 kg"]] as [string, string][] };
  assert.deepEqual(dividiVoci(sc, "INVERTER").evidenza.map(([l]) => l), ["Potenza nominale AC", "Tipo"]);
  assert.equal(DATI_SOLARIS.piva, "10741080013");
});
