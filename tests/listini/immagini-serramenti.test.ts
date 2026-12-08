import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { APERTURE_IMMAGINI, immagineApertura, nuovaImmagineSerramento } from "../../src/lib/listini/immagini-serramenti";
import { TIPOLOGIE_FENIX } from "../../src/lib/listini/fenix";
import { TIPOLOGIE_OPTIMA } from "../../src/lib/listini/optima";
import { TIPOLOGIE_FIDRA } from "../../src/lib/listini/fidra";
import { TIPOLOGIE_PLASMA30 } from "../../src/lib/listini/plasma30";

test("il set unico ha tutte le 14 aperture come file", () => {
  assert.equal(APERTURE_IMMAGINI.length, 14);
  for (const a of APERTURE_IMMAGINI) assert.ok(fs.existsSync(`public${immagineApertura(a)}`), a);
});

test("ogni tipologia dei listini serramenti punta a un'immagine del set", () => {
  for (const lista of [TIPOLOGIE_FENIX, TIPOLOGIE_OPTIMA, TIPOLOGIE_FIDRA, TIPOLOGIE_PLASMA30]) {
    for (const [t, v] of Object.entries(lista)) {
      assert.ok(fs.existsSync(`public/immagini/serramenti/${v.foto}`), `${t}: ${v.foto}`);
      assert.ok(v.foto.endsWith(".webp"), t);
    }
  }
  assert.equal(TIPOLOGIE_FENIX.FENIX_BILICO.foto, "bilico.webp");
  assert.equal(TIPOLOGIE_FENIX.FENIXTV_TRASLANTE_RIP.foto, "traslante-rip.webp");
});

test("i vecchi disegni di serie diventano quelli nuovi, le immagini messe a mano no", () => {
  assert.equal(nuovaImmagineSerramento("/immagini/fidra/f1a.png", "OPTIMA_F1A"), "/immagini/serramenti/f1a.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/fidra/pf2a-soglia.png", "FIDRA_PF2A_SOGLIA"), "/immagini/serramenti/pf2a-soglia.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/fidra/w.png", "FENIX_BILICO"), "/immagini/serramenti/bilico.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/fidra/w.png", "FENIX_W"), "/immagini/serramenti/w.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/fidra/traslante.png", "FENIXTV_TRASLANTE_RIP"), "/immagini/serramenti/traslante-rip.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/zenith/wasistas.svg", "ZENITH_WASISTAS_UKW13"), "/immagini/serramenti/w.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/zenith/pf3a_soglia.svg", "ZENITH_PF3A_SOGLIA_UKW10"), "/immagini/serramenti/pf3a-soglia.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/illumia/PF2A2.jpg", "PF2A2"), "/immagini/serramenti/pf2a-soglia.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/illumia/STFA1.jpg", "STFA1"), "/immagini/serramenti/traslante-rip.webp");
  assert.equal(nuovaImmagineSerramento("/immagini/taglio-freddo/finestre.jpg", "TAGLIOFREDDO_BATT_33"), null);
  assert.equal(nuovaImmagineSerramento("/api/documenti/abc", "OPTIMA_F1A"), null);
  assert.equal(nuovaImmagineSerramento("/immagini/serramenti/f1a.webp", "OPTIMA_F1A"), null);
  assert.equal(nuovaImmagineSerramento(null, "OPTIMA_F1A"), null);
});
