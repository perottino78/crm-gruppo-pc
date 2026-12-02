import { test } from "node:test";
import assert from "node:assert/strict";
import { importiRate, totaleConIva, dataProposta, statoPagamentoOrdine, pagamentiSbloccati, ordineDaPagare } from "../../src/lib/ordini/pagamenti-fornitori";

test("rate dei modelli: la somma torna al centesimo", () => {
  const r = importiRate("ACCONTO_30_70", 1000.01);
  assert.deepEqual(r.map((x) => x.momento), ["ORDINE", "PRIMA_SPEDIZIONE"]);
  assert.equal(r[0].importo, 300);
  assert.equal(r[1].importo, 700.01);
  assert.equal(importiRate("TUTTO_FATTURA", 500)[0].momento, "DOPO_CONSEGNA");
  assert.equal(totaleConIva(1000, 22), 1220);
});

test("date proposte", () => {
  const oggi = new Date("2026-12-02T12:00:00Z");
  assert.equal(dataProposta("ORDINE", oggi, null).toISOString().slice(0, 10), "2026-12-02");
  assert.equal(dataProposta("PRIMA_SPEDIZIONE", oggi, new Date("2026-12-30T12:00:00Z")).toISOString().slice(0, 10), "2026-12-23");
  assert.equal(dataProposta("PRIMA_SPEDIZIONE", oggi, new Date("2026-12-05T12:00:00Z")).toISOString().slice(0, 10), "2026-12-02");
  assert.equal(dataProposta("DOPO_CONSEGNA", oggi, new Date("2026-12-30T12:00:00Z")).toISOString().slice(0, 10), "2027-01-29");
});

test("stato dei pagamenti di un ordine", () => {
  const conf = { stato: "CONFERMATO", saltato: false };
  assert.equal(statoPagamentoOrdine({ stato: "INVIATO", saltato: false }, []).stato, "DA_CONFERMARE");
  assert.equal(statoPagamentoOrdine(conf, []).stato, "DA_IMPOSTARE");
  const rate = [{ momento: "ORDINE", importo: 300, residuo: 0, stato: "PAGATA" }, { momento: "PRIMA_SPEDIZIONE", importo: 700, residuo: 700, stato: "APERTA" }];
  const s = statoPagamentoOrdine(conf, rate);
  assert.equal(s.stato, "DA_PAGARE");
  assert.equal(s.daPagarePrima, 700);
  assert.equal(s.pagato, 300);
  assert.equal(statoPagamentoOrdine(conf, [{ momento: "DOPO_CONSEGNA", importo: 1000, residuo: 1000, stato: "APERTA" }]).stato, "PAGATO");
  assert.equal(statoPagamentoOrdine({ stato: "CONFERMATO", saltato: true }, rate).stato, "SALTATO");
  assert.equal(statoPagamentoOrdine(conf, [{ momento: "ORDINE", importo: 300, residuo: 300, stato: "ANNULLATA" }]).stato, "DA_IMPOSTARE");
  assert.equal(pagamentiSbloccati(["PAGATO", "SALTATO"]), true);
  assert.equal(pagamentiSbloccati(["PAGATO", "DA_CONFERMARE"]), false);
  assert.equal(pagamentiSbloccati([]), true);
  assert.equal(ordineDaPagare("BOZZA"), false);
  assert.equal(ordineDaPagare("EVASO"), true);
});

import { ivaFornitore } from "../../src/lib/ordini/pagamenti-fornitori";
test("IVA del fornitore: estero senza IVA in automatico, scelta a mano vince", () => {
  assert.equal(ivaFornitore({ ragioneSociale: "C3 SYSTEMS, S.L." }).iva, 0);
  assert.equal(ivaFornitore({ ragioneSociale: "Muster GmbH" }).estero, true);
  assert.equal(ivaFornitore({ partitaIva: "ESB12345678", ragioneSociale: "C3" }).iva, 0);
  assert.equal(ivaFornitore({ partitaIva: "IT01234567890", ragioneSociale: "Rossi srl" }).iva, 22);
  assert.equal(ivaFornitore({ partitaIva: "01234567890", ragioneSociale: "C3 SYSTEMS, S.L." }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "VALSUSA LEGNAMI SAS" }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "ISOMAX S.R.L." }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "IL MASTRO SRLs" }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "MV LIVING S.R.L." }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "C3 SYSTEMS, S.L.", ivaAcquisti: 22 }).iva, 22);
  assert.equal(ivaFornitore({ ragioneSociale: "Rossi srl", ivaAcquisti: 0 }).estero, true);
});
