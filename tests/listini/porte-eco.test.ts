import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TIPOLOGIE_PORTE_ECO, prodottiPorteEco, optionalPorteEco, assiSelezionePortaEco, labelPortaEco, descrizionePortaEco, DESCRIZIONE_CLIENTE_PORTE_ECO, fotoPortaEco, listinoPortaEco } from "../../src/lib/listini/porte-eco";
import { sottogruppoDiTipologia, assiSelezioneIsomax, labelBreveTipologia, listinoDiTipologia } from "../../src/lib/prodotti";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";
import { elencoCataloghi } from "../../src/lib/cataloghi/elenco";
import { vociRiepilogo } from "../../src/lib/preventivi/riepilogo-stampa";

const prezzo = (t: string, luce: number) => prodottiPorteEco().find((p) => p.tipologia === t && p.colore === `Luce netta ${luce} cm`)?.prezzoBase;

test("prezzi del listino: battente 350 / 390, scorrevole 460 / 530", () => {
  for (const f of ["OLMOBIANCO", "OLMONOCCIOLA", "PALISSANDROBIANCO", "BIANCO"]) {
    assert.equal(prezzo(`PORTEECO_${f}_BATT`, 70), 350);
    assert.equal(prezzo(`PORTEECO_${f}_BATT`, 80), 350);
    assert.equal(prezzo(`PORTEECO_${f}_BATT`, 90), 390);
    assert.equal(prezzo(`PORTEECO_${f}_SCORR`, 70), 460);
    assert.equal(prezzo(`PORTEECO_${f}_SCORR`, 80), 460);
    assert.equal(prezzo(`PORTEECO_${f}_SCORR`, 90), 530);
  }
});

test("60 cm solo nel bianco liscio, allo stesso prezzo del 90", () => {
  assert.equal(prezzo("PORTEECO_BIANCO_BATT", 60), 390);
  assert.equal(prezzo("PORTEECO_BIANCO_SCORR", 60), 530);
  for (const f of ["OLMOBIANCO", "OLMONOCCIOLA", "PALISSANDROBIANCO"]) assert.equal(prezzo(`PORTEECO_${f}_BATT`, 60), undefined);
});

test("8 tipologie senza misure (prezzo fisso), 26 varianti", () => {
  assert.equal(TIPOLOGIE_PORTE_ECO.length, 8);
  assert.equal(prodottiPorteEco().length, 3 * 3 * 2 + 4 * 2);
  assert.ok(prodottiPorteEco().every((p) => p.larghezzaMm === 0 && p.altezzaMm === 0));
});

test("in Porte interne › Porte ECO con le 2 tendine finitura → apertura", () => {
  for (const t of TIPOLOGIE_PORTE_ECO) {
    assert.equal(sottogruppoDiTipologia(t), "Porte ECO");
    const a = assiSelezioneIsomax(t)!;
    assert.deepEqual(a, assiSelezionePortaEco(t));
    assert.ok(labelBreveTipologia(t).includes(a.modello.label) && labelBreveTipologia(t).includes(a.apertura.label));
    assert.equal(labelBreveTipologia(t), labelPortaEco(t));
    assert.ok(descrizionePortaEco(t).includes("Prezzo al cliente"));
    assert.ok(fs.existsSync(new URL("../../public" + fotoPortaEco(t), import.meta.url).pathname));
  }
  assert.equal(assiSelezionePortaEco("PORTEECO_OLMOBIANCO_SCORR")!.apertura.label, "Scorrevole interno muro");
});

test("optional: la maniglia ha il suo listino per apertura e il listino della tipologia coincide", () => {
  const listini = optionalPorteEco().map((o) => o.listino);
  assert.deepEqual([...new Set(listini)].sort(), ["PORTEECO_BATT", "PORTEECO_SCORR"]);
  const prezzi = optionalPorteEco().filter((o) => o.listino === "PORTEECO_BATT").map((o) => [o.nome.split(" ").pop(), o.valore]);
  assert.deepEqual(prezzi, [["argento", 20], ["bronzo", 20], ["oro", 25]]);
  for (const t of TIPOLOGIE_PORTE_ECO) { assert.equal(listinoDiTipologia(t), listinoPortaEco(t)); assert.ok(listini.includes(listinoDiTipologia(t)!)); }
});

test("il fornitore non è mai nominato", () => {
  const testo = [DESCRIZIONE_CLIENTE_PORTE_ECO, ...TIPOLOGIE_PORTE_ECO.map(descrizionePortaEco), ...optionalPorteEco().map((o) => o.nome + o.note)].join(" ");
  assert.ok(!/isomax/i.test(testo));
});

test("scheda tecnica P&C: PDF di 2 pagine e pagine JPG, nel gruppo Porte dei cataloghi", () => {
  const s = schedaCliente("PORTEECO_BIANCO_BATT")!;
  assert.equal(s.chiave, "PORTEECO");
  assert.equal(s.pagine.length, 2);
  const root = new URL("../../public", import.meta.url).pathname;
  for (const f of [s.pdf, ...s.pagine]) assert.ok(fs.existsSync(root + f), f);
  // dal 17/12/2026 la scheda ECO è dentro il catalogo unico delle porte interne
  const porte = elencoCataloghi().find((g) => g.gruppo === "Porte");
  assert.ok(porte?.voci.some((v) => v.chiave === "CATALOGO_PORTE") && !porte?.voci.some((v) => v.chiave === "PORTEECO"));
});

test("in stampa la luce netta non è un colore", () => {
  const v = vociRiepilogo({ gruppo: "PORTE INTERNE", sottogruppo: "Porte ECO", colore: "Luce netta 80 cm" });
  assert.deepEqual(v.map((x) => x.etichetta), ["Tipo", "Luce netta"]);
  assert.equal(v[1].valore, "80 cm");
});
