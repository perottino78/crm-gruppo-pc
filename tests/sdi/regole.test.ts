import { test } from "node:test";
import assert from "node:assert/strict";
import { ambienteDaChiave, chiaveNascosta, chiaveValida, infoStato, motivoNoInvio, statoSimulato, xmlPerProva } from "../../src/lib/sdi/regole";

test("ambiente dalla chiave", () => {
  assert.equal(ambienteDaChiave(null), "SIMULATO");
  assert.equal(ambienteDaChiave(""), "SIMULATO");
  assert.equal(ambienteDaChiave("ik_test_abcdefghij"), "PROVA");
  assert.equal(ambienteDaChiave("ik_live_abcdefghij"), "REALE");
  assert.ok(chiaveValida("ik_test_AbC123xyz_99"));
  assert.ok(!chiaveValida("sk_test_123456789"));
  assert.ok(!chiaveValida("ik_live_corta"));
  assert.equal(chiaveNascosta("ik_live_abcdefghijklmnop"), "ik_live_…mnop");
});

test("xml per la prova: codice destinatario riservato della sandbox, niente PEC", () => {
  const xml = "<a><CodiceDestinatario>0000000</CodiceDestinatario><PECDestinatario>x@pec.it</PECDestinatario></a>";
  assert.equal(xmlPerProva(xml, "CONSEGNATA"), "<a><CodiceDestinatario>SBXRC00</CodiceDestinatario></a>");
  assert.match(xmlPerProva(xml, "SCARTATA"), /SBXNS00/);
  assert.match(xmlPerProva(xml, "NON_RECAPITABILE"), /SBXMC00/);
  assert.equal(xmlPerProva(xml, "CASUALE"), xml);
});

test("stati dello SDI", () => {
  assert.ok(infoStato("Scartato").scartata);
  assert.ok(infoStato("Consegnato").consegnata && infoStato("Consegnato").finale);
  assert.ok(infoStato("ImpossibilitaDiRecapito").consegnata, "la MC vale come emessa");
  assert.ok(!infoStato("Inviato").finale);
  assert.equal(infoStato(null).etichetta, "In attesa dello SDI");
  assert.equal(infoStato("Sconosciuto").etichetta, "Sconosciuto");
});

test("simulatore: un minuto poi l'esito scelto", () => {
  assert.equal(statoSimulato("SCARTATA", 10, "x").stato, "Inviato");
  assert.equal(statoSimulato("SCARTATA", 61, "x").stato, "Scartato");
  assert.equal(statoSimulato("CONSEGNATA", 61, "x").stato, "Consegnato");
  assert.equal(statoSimulato("NON_RECAPITABILE", 61, "x").stato, "ImpossibilitaDiRecapito");
  assert.equal(statoSimulato("CASUALE", 61, "abc").stato, statoSimulato("CASUALE", 999, "abc").stato, "a caso ma sempre uguale");
});

test("quando si può mandare", () => {
  const base = { stato: "EMESSA", xml: "<x/>", sdiAmbiente: null, sdiStato: null, sdiInvioId: null, inviataSdiIl: null };
  assert.equal(motivoNoInvio(base, "REALE"), null);
  assert.match(motivoNoInvio({ ...base, stato: "PROVA" }, "REALE")!, /prova/);
  assert.equal(motivoNoInvio({ ...base, stato: "PROVA" }, "PROVA"), null);
  assert.equal(motivoNoInvio({ ...base, stato: "PROVA" }, "SIMULATO"), null);
  assert.match(motivoNoInvio({ ...base, xml: null }, "SIMULATO")!, /XML/);
  // già mandata davvero: no; dopo uno scarto: sì
  assert.match(motivoNoInvio({ ...base, sdiAmbiente: "REALE", sdiInvioId: "1", sdiStato: "Consegnato", inviataSdiIl: new Date() }, "REALE")!, /già/);
  assert.equal(motivoNoInvio({ ...base, sdiAmbiente: "REALE", sdiInvioId: "1", sdiStato: "Scartato" }, "REALE"), null);
  // segnata inviata a mano (es. da BConsole): non si rimanda in automatico
  assert.match(motivoNoInvio({ ...base, inviataSdiIl: new Date() }, "REALE")!, /a mano/);
  // in prova si ripete quanto si vuole
  assert.equal(motivoNoInvio({ ...base, sdiAmbiente: "PROVA", sdiInvioId: "1", sdiStato: "Consegnato" }, "PROVA"), null);
});

import { bufferRicevuta, esitiRecenti } from "../../src/lib/sdi/regole";

test("contenuto delle fatture ricevute: XML in chiaro o Base64", () => {
  assert.equal(bufferRicevuta("<a/>", "Xml").toString(), "<a/>");
  assert.equal(bufferRicevuta(Buffer.from("<a/>").toString("base64"), "Base64").toString(), "<a/>");
  assert.equal(bufferRicevuta(JSON.stringify("<a/>"), "Xml").toString(), "<a/>", "stringa JSON tra virgolette");
});

test("esiti delle ricevute: più recenti prima, niente doppioni dello stesso id", () => {
  const e = (id: number, stato: "NUOVA" | "ERRORE") => ({ id, quando: "", ambiente: "REALE" as const, stato, titolo: String(id) });
  const r = esitiRecenti([e(1, "NUOVA"), e(2, "ERRORE")], [e(2, "NUOVA"), e(3, "NUOVA")]);
  assert.deepEqual(r.map((x) => `${x.id}${x.stato}`), ["3NUOVA", "2NUOVA", "1NUOVA"]);
});
