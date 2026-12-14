import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TIPOLOGIE_RETRA, prodottiRetra, optionalRetra, venditaRetra, costoRetra, SCONTO_MODELLO_RETRA, descrizioneRetra, DESCRIZIONE_CLIENTE_RETRA } from "../../src/lib/listini/retra";
import { unitaMisura, sottogruppoDiTipologia, assiSelezioneBioclimatica, listinoDiTipologia, labelBreveTipologia } from "../../src/lib/prodotti";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";

const prezzo = (t: string, l: number, s: number) => prodottiRetra().find((c) => c.tipologia === t && c.larghezzaMm === l && c.altezzaMm === s)?.prezzoBase;

test("listino − 55% poi × 3,2 (= listino × 1,44)", () => {
  assert.equal(venditaRetra(6336), 9123.84);
  assert.equal(costoRetra(6336), 2851.2);
  assert.equal(SCONTO_MODELLO_RETRA, 68.75);
  // il costo previsto dal modello (vendita × (1 − 68,75%)) ridà il costo del listino
  assert.ok(Math.abs(venditaRetra(10000) * (1 - SCONTO_MODELLO_RETRA / 100) - 4500) < 0.01);
});

test("griglie: celle e angoli del listino", () => {
  const n = (t: string) => prodottiRetra().filter((c) => c.tipologia === t).length;
  assert.equal(n("RETRA_SINGOLO"), 60);
  assert.equal(n("RETRA_DOPPIO"), 90);
  assert.equal(n("RETRA_DOPPIO_RUOTATO"), 66);
  assert.equal(n("RETRA_TRIPLO"), 90);
  assert.equal(prezzo("RETRA_SINGOLO", 150, 154), venditaRetra(6336));
  assert.equal(prezzo("RETRA_SINGOLO", 400, 616), venditaRetra(21810));
  assert.equal(prezzo("RETRA_DOPPIO", 800, 616), venditaRetra(41982));
  assert.equal(prezzo("RETRA_DOPPIO_RUOTATO", 601, 150), venditaRetra(17079));
  assert.equal(prezzo("RETRA_DOPPIO_RUOTATO", 1228, 400), venditaRetra(46170));
  assert.equal(prezzo("RETRA_TRIPLO", 800, 154), venditaRetra(19975));
  assert.equal(prezzo("RETRA_TRIPLO", 1200, 616), venditaRetra(62154));
});

test("prezzi crescenti con larghezza e sporgenza (controllo di trascrizione)", () => {
  for (const t of TIPOLOGIE_RETRA) {
    const c = prodottiRetra().filter((x) => x.tipologia === t);
    for (const x of c) {
      const dx = c.filter((y) => y.altezzaMm === x.altezzaMm && y.larghezzaMm > x.larghezzaMm).sort((a, b) => a.larghezzaMm - b.larghezzaMm)[0];
      if (dx) assert.ok(dx.prezzoBase >= x.prezzoBase, `${t} ${x.larghezzaMm}×${x.altezzaMm}`);
      const giu = c.filter((y) => y.larghezzaMm === x.larghezzaMm && y.altezzaMm > x.altezzaMm).sort((a, b) => a.altezzaMm - b.altezzaMm)[0];
      if (giu) assert.ok(giu.prezzoBase >= x.prezzoBase, `${t} ${x.larghezzaMm}×${x.altezzaMm}`);
    }
  }
});

test("optional «addossata»: come la pergola (− 55% × 3,2), in negativo, uno per configurazione", () => {
  const o = optionalRetra();
  assert.equal(o.length, 4);
  const per = (t: string) => o.find((x) => x.listino === t)!;
  assert.equal(per("RETRA_SINGOLO").valore, -901.44);
  assert.equal(per("RETRA_DOPPIO").valore, -1352.16);
  assert.equal(per("RETRA_DOPPIO_RUOTATO").valore, -1352.16);
  assert.equal(per("RETRA_TRIPLO").valore, -1802.88);
});

test("bioclimatiche: linea Cielo → configurazione, misure in cm, optional legati alla tipologia", () => {
  for (const t of TIPOLOGIE_RETRA) {
    assert.equal(sottogruppoDiTipologia(t), "Bioclimatiche");
    const a = assiSelezioneBioclimatica(t)!;
    assert.equal(a.linea.valore, "RETRA");
    assert.ok(a.installazione.label.startsWith("Autoportante"));
    assert.equal(unitaMisura(t), "cm");
    assert.equal(listinoDiTipologia(t), t);
    assert.ok(labelBreveTipologia(t).includes("Cielo"));
    assert.ok(descrizioneRetra(t)!.length > 100);
  }
});

test("scheda tecnica P&C, senza nominare il fornitore", () => {
  const s = schedaCliente("RETRA_SINGOLO")!;
  assert.equal(s.chiave, "RETRA");
  const root = new URL("../../public", import.meta.url).pathname;
  for (const f of [s.pdf, ...s.pagine, "/cataloghi/cielo/foto.jpg"]) assert.ok(fs.existsSync(root + f), f);
  for (const testo of [DESCRIZIONE_CLIENTE_RETRA, ...TIPOLOGIE_RETRA.map((t) => descrizioneRetra(t)!)]) assert.ok(!/adarte/i.test(testo));
});
