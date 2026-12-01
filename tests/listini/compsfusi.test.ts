import test from "node:test";
import assert from "node:assert/strict";
import { COLORI_COMPSFUSI, COLORI_TELAIFISSI, COLORI_POLICARBONATO, righeColoriMancanti } from "../../src/lib/listini/compsfusi";

const riga = (tipologia: string, colore: string, larghezzaMm: number, prezzoBase: number) => ({ tipologia, colore, altezzaMm: 0, larghezzaMm, prezzoBase, coefficienteRicarico: 1 });

test("i colori MV Living sono quelli della scheda del profilo", () => {
  assert.equal(COLORI_COMPSFUSI.length, 7);
  assert.ok(COLORI_COMPSFUSI.some((c) => c.includes("7016")) && COLORI_COMPSFUSI.includes("Corten"));
});

test("per ogni misura STANDARD nasce una riga per colore, con lo stesso prezzo", () => {
  const nuove = righeColoriMancanti([riga("COMPSFUSI_PROFILO_M", "STANDARD", 4000, 100), riga("COMPSFUSI_PROFILO_M", "STANDARD", 5000, 125)]);
  assert.equal(nuove.length, 14);
  assert.ok(nuove.every((n) => n.prezzoBase === (n.larghezzaMm === 4000 ? 100 : 125) && n.colore !== "STANDARD"));
});

test("rilanciando non si duplica e le altre tipologie non si toccano", () => {
  const base = [riga("COMPSFUSI_PIANTONE", "STANDARD", 5000, 300), riga("LATT_X", "STANDARD", 10, 5)];
  const prima = righeColoriMancanti(base);
  assert.equal(prima.length, 7);
  assert.equal(righeColoriMancanti([...base, ...prima]).length, 0);
});

test("telai fissi: colori standard e fuori standard, stesso prezzo della misura", () => {
  const nuove = righeColoriMancanti([riga("TELAIFISSI_ACRILICO_VERT", "STANDARD", 1400, 900)]);
  assert.equal(nuove.length, COLORI_TELAIFISSI.length);
  assert.ok(nuove.some((n) => n.colore.includes("7016") && n.colore.includes("standard")));
  assert.ok(nuove.some((n) => n.colore.includes("fuori standard")));
  assert.ok(nuove.every((n) => n.prezzoBase === 900));
});

test("policarbonato: colore della struttura × lastra trasparente, fumé o satinata", () => {
  const nuove = righeColoriMancanti([riga("TELAIFISSI_POLICARBONATO", "STANDARD", 1400, 900)]);
  assert.equal(nuove.length, COLORI_TELAIFISSI.length * 3);
  for (const l of ["trasparente", "fumé", "satinato"]) assert.ok(COLORI_POLICARBONATO.includes(`Antracite 7016 soft (standard) · policarbonato ${l}`));
});
