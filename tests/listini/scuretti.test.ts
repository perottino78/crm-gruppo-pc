import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/scuretti_prodotti.json";
import { TIPOLOGIA_SCURETTO, SOTTOGRUPPO_SCURETTI, LISTINO_SCURETTI, optionalScuretti, eScuretto } from "../../src/lib/listini/scuretti";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia } from "../../src/lib/prodotti";

type P = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (L: number, H: number) => righe.find((p) => p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;

test("griglia scuretti = listino del fornitore × 50% × 3,2", () => {
  assert.equal(righe.length, 155);
  assert.ok(righe.every((p) => p.tipologia === TIPOLOGIA_SCURETTO && p.prezzoBase > 0));
  assert.equal(prezzo(200, 200), Math.round(136.42 * 1.6 * 100) / 100);
  assert.equal(prezzo(500, 1200), Math.round(375.52 * 1.6 * 100) / 100);
  assert.equal(prezzo(500, 2100), Math.round(861.41 * 1.6 * 100) / 100);
  assert.equal(prezzo(600, 1700), undefined); // oltre 1600 mm di altezza solo fino a 500 mm di larghezza
});

test("sezione, etichetta, listino e optional", () => {
  assert.ok(eScuretto(TIPOLOGIA_SCURETTO));
  assert.equal(sottogruppoDiTipologia(TIPOLOGIA_SCURETTO), SOTTOGRUPPO_SCURETTI);
  assert.equal(labelBreveTipologia(TIPOLOGIA_SCURETTO), "Scuretto interno in PVC pellicolato");
  assert.equal(listinoDiTipologia(TIPOLOGIA_SCURETTO), LISTINO_SCURETTI);
  assert.ok(optionalScuretti().some((o) => o.tipoPrezzo === "PERCENTUALE" && o.valore === 30));
});
