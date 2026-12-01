import { test } from "node:test";
import assert from "node:assert/strict";
import { superficieTelo, parametriCambiTeli, sviluppoTeli, vociCambiTeli, prodottiCambiTeli, optionalCambiTeli, assiSelezioneCambiTeli, partiCambiTeli, prezzoCambiTeli, RULLO_CAMBI_TELI } from "../../src/lib/listini/cambi-teli";
import { coloreLeggibile } from "../../src/lib/preventivi/riepilogo-stampa";

test("sviluppo dei teli: i valori del PDF (× 1,6) riportati alla misura vera", () => {
  assert.deepEqual(sviluppoTeli("A120", false).slice(0, 4), [113, 230, 348, 465]);
  assert.equal(sviluppoTeli("H300", false)[0], 293);
  // refuso corretto del Cristal 140 (3 teli)
  assert.equal(sviluppoTeli("CRISTAL140", false)[2], 408);
  // per ogni riga lo sviluppo cresce e un telo non supera mai l'altezza del tessuto
  for (const k of ["A120", "A118", "COVER155", "PREC180", "PREC178", "SOLTIS177", "H267", "CRISTAL140", "CRISTAL132", "VX200", "VX152", "VX204", "VX150", "H300", "SCREEN250", "SCREEN270", "SCREEN320", "STAM260"]) {
    for (const c of [true, false]) {
      const v = sviluppoTeli(k, c);
      assert.ok(v.length >= 6, k);
      v.forEach((x, i) => { if (i) assert.ok(x > v[i - 1], `${k} ${i}`); });
    }
  }
});

test("esempi del listino: 430×320 con tessuto da 120 = 4 teli, 15,36 m²; con volant di 30 cm 16,80 m²", () => {
  const p = parametriCambiTeli("CAMBIOTELO_TEMPOTEST_TSUN")!;
  assert.deepEqual(superficieTelo(p, 430, 320), { teli: 4, larghezzaCm: 480, altezzaCm: 320, m2: 15.36 });
  assert.equal(superficieTelo(p, 430, 350)!.m2, 16.8);
  // mantovana 430×30: 480 × 30 = 1,44 m² (nessun minimo, multipli di 5 cm)
  const v = parametriCambiTeli("CAMBIOTELO_TEMPOTEST_VSUN")!;
  assert.equal(superficieTelo(v, 430, 30)!.m2, 1.44);
  assert.equal(superficieTelo(v, 430, 27)!.altezzaCm, 30);
});

test("altezza minima fatturabile 150 cm e larghezza oltre la tabella", () => {
  const p = parametriCambiTeli("CAMBIOTELO_TEMPOTEST_TSAL")!;
  assert.equal(superficieTelo(p, 200, 90)!.altezzaCm, 150);
  assert.equal(superficieTelo(p, 200, 90)!.teli, 2);
  assert.equal(superficieTelo(p, 5000, 200), null);
  // tessuti larghi: Opatex 300 cm, 500 cm di tenda = 2 teli da 300 = 600 cm
  const o = parametriCambiTeli("CAMBIOTELO_OPATEX_TSAL")!;
  assert.equal(superficieTelo(o, 500, 250)!.larghezzaCm, 600);
  // Tempotest GH (grande altezza): un pezzo solo, altezza massima 315 cm
  const gh = parametriCambiTeli("CAMBIOTELO_TEMPOTESTGH_TSUN")!;
  assert.deepEqual(superficieTelo(gh, 432, 300), { teli: null, larghezzaCm: 435, altezzaCm: 300, m2: 13.05 });
  assert.equal(superficieTelo(gh, 432, 320), null);
});

test("voci, tariffe, tendine e optional", () => {
  const voci = vociCambiTeli();
  assert.ok(voci.length > 150);
  assert.equal(new Set(voci.map((v) => v.tipologia)).size, voci.length);
  assert.equal(prezzoCambiTeli("SWELA", "TSAL"), null);
  assert.equal(prezzoCambiTeli("PREC302R", "PEZZE"), 40.83);
  const taglio = prodottiCambiTeli().find((p) => p.tipologia === "CAMBIOTELO_TEMPOTEST_TAGLIO")!;
  assert.equal(taglio.larghezzaMm, 0);
  assert.equal(taglio.prezzoBase, 33.66);
  assert.equal(parametriCambiTeli("CAMBIOTELO_TEMPOTEST_TAGLIO"), null);
  const a = assiSelezioneCambiTeli("CAMBIOTELO_SOLTIS86H267_TSAL")!;
  assert.match(a.modello.label, /Soltis 86 .*h 267/);
  assert.equal(a.apertura.label, "Telo confezionato, saldato");
  assert.equal(partiCambiTeli("CAMBIOTELO_XXX_TSAL"), null);
  const opt = optionalCambiTeli();
  assert.equal(opt.filter((o) => o.categoria === "Telo montato su rullo").length, 24);
  assert.ok(RULLO_CAMBI_TELI[2].prezzi[2] > RULLO_CAMBI_TELI[2].prezzi[1]);
  assert.equal(coloreLeggibile("AL M²"), null);
});
