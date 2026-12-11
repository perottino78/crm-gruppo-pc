import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/plasma30wood_prodotti.json";
import {
  TIPOLOGIE_PLASMA30WOOD, listiniPlasma30Wood, optionalPlasma30Wood, labelPlasma30Wood, ePlasma30Wood, descrizionePlasma30Wood,
  areaVetroPlasma30Wood, prezzoCambioVetroPlasma30Wood, prezzoVetroPlasma30WoodMq, DESCRIZIONE_CLIENTE_PLASMA30WOOD,
} from "../../src/lib/listini/plasma30wood";
import { ePlasma30 } from "../../src/lib/listini/plasma30";
import { UNITA_VETRO_ALZANTE } from "../../src/lib/listini/alzanti";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia, unitaMisura, assiSelezioneZenith } from "../../src/lib/prodotti";

type P = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (t: string, L: number, H: number) => righe.find((p) => p.tipologia === t && p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;
// prezzo cliente = (valore di tipologia del configurator + maniglia di serie 5,02 € sulle apribili) × 0,5 × 3,2
const daConfigurator = (tipologia: number, apribile = true) => Math.round((tipologia + (apribile ? 5.02 : 0)) * 1.6 * 100) / 100;

test("griglie al prezzo cliente come il configurator del fornitore (scarto sotto 0,1 €)", () => {
  const casi: [string, number, number, number, boolean][] = [
    ["PLASMAWOOD_F1A", 800, 1400, 1484.23, true],
    ["PLASMAWOOD_F1A", 1100, 1500, 1764.67, true],
    ["PLASMAWOOD_F2A", 1200, 1400, 2434.82, true],
    ["PLASMAWOOD_F2A", 1000, 800, 1719.17, true],
    ["PLASMAWOOD_F2A", 1200, 1900, 2936.68, true],
    ["PLASMAWOOD_FF", 800, 1400, 996.93, false],
    ["PLASMAWOOD_W", 800, 600, 1057.49, true],
    ["PLASMAWOOD_PF1A", 800, 2100, 1951.16, true],
    ["PLASMAWOOD_PF1A_SOGLIA", 800, 2200, 1993.97, true],
    ["PLASMAWOOD_PFF", 800, 2200, 1397.6, false],
    ["PLASMAWOOD_PF2A", 1400, 2200, 3544.4, true],
    ["PLASMAWOOD_PF2A_SOGLIA", 1400, 2200, 3521.6, true],
  ];
  for (const [t, L, H, conf, apribile] of casi) {
    const p = prezzo(t, L, H);
    assert.ok(p !== undefined, `${t} ${L}×${H}`);
    assert.ok(Math.abs(p! - daConfigurator(conf, apribile)) < 0.1, `${t} ${L}×${H}: ${p} invece di ${daConfigurator(conf, apribile)}`);
  }
});

test("9 tipologie con griglia, etichetta, sottogruppo Legno-Alluminio e due tendine", () => {
  assert.equal(Object.keys(TIPOLOGIE_PLASMA30WOOD).length, 9);
  assert.equal(righe.length, 1142);
  for (const t of Object.keys(TIPOLOGIE_PLASMA30WOOD)) {
    assert.ok(righe.filter((p) => p.tipologia === t).length >= 90, t);
    assert.equal(sottogruppoDiTipologia(t), "Legno-Alluminio — Plasma 30 Wood");
    assert.equal(labelBreveTipologia(t), labelPlasma30Wood(t));
    assert.equal(listinoDiTipologia(t), "PLASMAWOOD");
    assert.equal(unitaMisura(t), "mm");
    const assi = assiSelezioneZenith(t);
    assert.ok(assi, t);
    assert.equal(assi!.categoria.valore, TIPOLOGIE_PLASMA30WOOD[t].portafinestra ? "PORTEFINESTRE" : "FINESTRE");
    assert.equal(assi!.modello.valore, t.replace("PLASMAWOOD_", ""));
    assert.ok(descrizionePlasma30Wood(t).includes("legno-alluminio"));
    // non si confonde con il Plasma 30 in PVC
    assert.ok(!ePlasma30(t));
  }
  assert.equal(labelPlasma30Wood("PLASMAWOOD_PF2A_SOGLIA"), "Plasma 30 Wood — Portafinestra 2 ante — soglia ribassata");
  assert.ok(ePlasma30Wood("PLASMAWOOD_F1A") && !ePlasma30Wood("PLASMA30_F1A"));
  assert.equal(new Set(righe.map((p) => `${p.tipologia}|${p.larghezzaMm}|${p.altezzaMm}`)).size, righe.length);
  assert.ok(prezzo("PLASMAWOOD_F2A", 1200, 1400)! > prezzo("PLASMAWOOD_F2A", 1000, 1400)!);
});

test("colori a percentuale e vetri al m² di vetro, separati per finestre e portefinestre", () => {
  const opt = optionalPlasma30Wood();
  const visibili = (t: string) => opt.filter((o) => listiniPlasma30Wood(t).includes(o.listino));
  const fin = visibili("PLASMAWOOD_F2A"), pf = visibili("PLASMAWOOD_PF2A");
  for (const v of [fin, pf]) {
    assert.ok(v.some((o) => o.categoria === "Colore interno" && o.valore === 0));
    assert.ok(v.some((o) => o.categoria === "Colore interno" && o.tipoPrezzo === "PERCENTUALE" && o.valore === 10));
    assert.ok(v.some((o) => o.categoria === "Colore esterno" && o.tipoPrezzo === "PERCENTUALE" && o.valore === 5));
    assert.ok(v.some((o) => o.categoria === "Servizi al contratto" && o.valore === 350));
  }
  const vetriF = fin.filter((o) => o.categoria === "Vetri" && o.valore > 0), vetriPF = pf.filter((o) => o.categoria === "Vetri" && o.valore > 0);
  assert.ok(vetriF.length > 5 && vetriPF.length > 3);
  assert.ok([...vetriF, ...vetriPF].every((o) => o.unita === UNITA_VETRO_ALZANTE));
  assert.ok(!fin.some((o) => o.listino === "PLASMAWOOD_PF") && !pf.some((o) => o.listino === "PLASMAWOOD_F"));
  assert.equal(prezzoVetroPlasma30WoodMq(249.31, false), 0);
  assert.equal(prezzoVetroPlasma30WoodMq(300, false), Math.round((300 - 249.31) * 1.6 * 100) / 100);
  assert.equal(new Set(opt.map((o) => `${o.listino}|${o.categoria}|${o.nome}`)).size, opt.length);
});

test("m² di vetro e cambio vetro sulla misura della riga", () => {
  assert.equal(areaVetroPlasma30Wood("PLASMAWOOD_F1A", 800, 1400), 1.12);
  assert.equal(areaVetroPlasma30Wood("PLASMAWOOD_F2A", 1206, 1000), 1.2);
  assert.equal(areaVetroPlasma30Wood("PLASMAWOOD_PF1A", 800, 2206), 1.76);
  assert.equal(areaVetroPlasma30Wood("PLASMAWOOD_F1A", 500, 500), 0.5); // minimo 0,5 m² a lastra
  assert.equal(areaVetroPlasma30Wood("LUMENK_F1A", 800, 1400), null);
  assert.deepEqual(prezzoCambioVetroPlasma30Wood(100, "PLASMAWOOD_F1A", 800, 1400), { prezzo: 112, area: 1.12 });
});

test("nessun nome del fornitore nei testi per il cliente", () => {
  const testi = [DESCRIZIONE_CLIENTE_PLASMA30WOOD, ...Object.keys(TIPOLOGIE_PLASMA30WOOD).map(descrizionePlasma30Wood), ...optionalPlasma30Wood().map((o) => o.nome)].join(" ");
  assert.ok(!/skywood|kompany|korus|k2/i.test(testi));
});
