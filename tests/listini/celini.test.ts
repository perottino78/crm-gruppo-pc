import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TIPOLOGIE_CELINI, prodottiCelini, DESCRIZIONE_CLIENTE_CELINI, descrizioneCelino } from "../../src/lib/listini/celini";
import { unitaMisura, sottogruppoDiTipologia, assiSelezioneIsomax, labelBreveTipologia, etichetteDimensioni } from "../../src/lib/prodotti";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";

const prezzo = (t: string, l: number, p: number) => prodottiCelini().find((c) => c.tipologia === t && c.larghezzaMm === l && c.altezzaMm === p)?.prezzoBase;

test("griglia del listino in bianco, mm, P 300 solo da 1500", () => {
  assert.equal(prodottiCelini().filter((c) => c.tipologia === "CELINOPVC_BIANCO").length, 69);
  assert.equal(prezzo("CELINOPVC_BIANCO", 1500, 300), 200);
  assert.equal(prezzo("CELINOPVC_BIANCO", 1200, 350), 172);
  assert.equal(prezzo("CELINOPVC_BIANCO", 2900, 500), 509);
  assert.equal(prezzo("CELINOPVC_BIANCO", 1400, 300), undefined);
  assert.equal(unitaMisura("CELINOPVC_BIANCO"), "mm");
});

test("colori: noce e ciliegio +20%, non standard +40%", () => {
  assert.equal(prezzo("CELINOPVC_NOCE", 1200, 350), 206.4);
  assert.equal(prezzo("CELINOPVC_CILIEGIO", 2900, 500), 610.8);
  assert.equal(prezzo("CELINOPVC_NONSTANDARD", 1500, 300), 280);
});

test("SERRAMENTI · PVC › Celini, tendine celino → colore, misure L × P", () => {
  for (const t of TIPOLOGIE_CELINI) {
    assert.equal(sottogruppoDiTipologia(t), "PVC — Celini");
    const a = assiSelezioneIsomax(t)!;
    assert.equal(a.modello.label, "Celino in PVC");
    assert.ok(labelBreveTipologia(t).includes(a.apertura.label));
    assert.deepEqual(etichetteDimensioni(t), { larghezza: "Lunghezza (L)", altezza: "Profondità (P)" });
    assert.ok(descrizioneCelino(t).length > 50);
  }
});

test("scheda tecnica P&C", () => {
  const s = schedaCliente("CELINOPVC_NOCE")!;
  assert.equal(s.chiave, "CELINI");
  const root = new URL("../../public", import.meta.url).pathname;
  for (const f of [s.pdf, ...s.pagine, "/immagini/celini/celino.svg"]) assert.ok(fs.existsSync(root + f), f);
  assert.ok(DESCRIZIONE_CLIENTE_CELINI.includes("PVC"));
});
