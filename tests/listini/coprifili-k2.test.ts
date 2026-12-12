import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ARTICOLI_COPRIFILI_K2, catalogoCoprifiliK2, prezzoClienteCoprifiloK2, costoCoprifiloK2, nomeColoreK2, SOTTOGRUPPI_COPRIFILI_K2,
  SCONTO_ACQUISTO_COPRIFILI_K2,
} from "../../src/lib/listini/coprifili-k2";
import { catalogoCoprifili, assiSelezioneCoprifili, sottogruppoCoprifilo, labelCoprifilo, SOTTOGRUPPO_COPRIFILI } from "../../src/lib/listini/coprifili";
import { sottogruppoDiTipologia, labelBreveTipologia } from "../../src/lib/prodotti";

const cat = catalogoCoprifiliK2();
const prezzo = (tip: string, colore: string) => cat.prodotti.find((p) => p.tipologia === tip && p.colore.startsWith(colore))?.prezzoBase;

test("prezzo cliente = listino − 45% (costo) × 2", () => {
  assert.equal(costoCoprifiloK2(25.25), 13.89);
  assert.equal(prezzoClienteCoprifiloK2(25.25), 27.78);
  assert.equal(SCONTO_ACQUISTO_COPRIFILI_K2, 50);
  // piatto PVC 30x2 bianco: listino 25,25 € a barra da 6 m
  assert.equal(prezzo("COPRIF_K_P_PRF0401T", "Bianco (PVC in massa)"), 27.78);
  // angolare alluminio 40x20 tinta standard: 82,99 € a barra da 6,5 m
  assert.equal(prezzo("COPRIF_K_A_A40x20", "9010 R TX Bianco Texture"), prezzoClienteCoprifiloK2(82.99));
  // piatto legno 60x8 al metro: 26,11 €/m
  assert.equal(prezzo("COPRIF_K_L_CL60", "Frassino tinto noce scuro"), prezzoClienteCoprifiloK2(26.11));
});

test("tre listini: PVC insieme ai coprifili EXTE, alluminio e legno a sé", () => {
  const per = (m: string) => ARTICOLI_COPRIFILI_K2.filter((a) => a.materiale === m).length;
  assert.equal(per("PVC"), 16);
  assert.equal(per("ALLUMINIO"), 8);
  assert.equal(per("LEGNO"), 3);
  for (const a of ARTICOLI_COPRIFILI_K2) {
    assert.equal(sottogruppoDiTipologia(a.tipologia), SOTTOGRUPPI_COPRIFILI_K2[a.materiale]);
    assert.equal(sottogruppoCoprifilo(a.tipologia), SOTTOGRUPPI_COPRIFILI_K2[a.materiale]);
    assert.ok(labelCoprifilo(a.tipologia) && labelBreveTipologia(a.tipologia) === labelCoprifilo(a.tipologia));
    const assi = assiSelezioneCoprifili(a.tipologia);
    assert.ok(assi, a.tipologia);
    assert.ok(a.listino.length >= 10, a.tipologia);
  }
  assert.equal(SOTTOGRUPPI_COPRIFILI_K2.PVC, SOTTOGRUPPO_COPRIFILI);
  // i piatti PVC finiscono nella stessa tendina «Coprifili piatti» degli EXTE
  assert.equal(assiSelezioneCoprifili("COPRIF_K_P_PRF0401T")!.modello.valore, "PIATTI");
  // nessuna tipologia in comune con gli EXTE
  const exte = new Set(catalogoCoprifili().modelli.map((m) => m.tipologia));
  assert.ok(cat.modelli.every((m) => !exte.has(m.tipologia)));
  assert.equal(new Set(cat.prodotti.map((p) => `${p.tipologia}|${p.colore}`)).size, cat.prodotti.length);
});

test("varianti: barra intera per PVC e alluminio, al metro per il legno", () => {
  assert.ok(cat.prodotti.filter((p) => p.tipologia.startsWith("COPRIF_K_P_")).every((p) => /barra da 6(,5)? m$/.test(p.colore)));
  assert.ok(cat.prodotti.filter((p) => p.tipologia.startsWith("COPRIF_K_A_")).every((p) => p.colore.endsWith("barra da 6,5 m")));
  assert.ok(cat.prodotti.filter((p) => p.tipologia.startsWith("COPRIF_K_L_")).every((p) => p.colore.endsWith("al metro")));
});

test("nessun nome del fornitore nei testi per il cliente", () => {
  assert.equal(nomeColoreK2("P46", "Pellicola Bianco Korus"), "Pellicola Bianco (P46)");
  assert.equal(nomeColoreK2("WD27", "C_WD27"), null);
  const testi = [...cat.prodotti.map((p) => p.colore), ...cat.modelli.map((m) => m.descrizioneTecnica), ...ARTICOLI_COPRIFILI_K2.map((a) => labelCoprifilo(a.tipologia))].join(" ");
  assert.ok(!/korus|kompany|woodec|winbox|win box|thermo-k|termo-k|biancok/i.test(testi));
});
