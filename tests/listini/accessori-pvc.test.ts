import { test } from "node:test";
import assert from "node:assert/strict";
import {
  accessoriPvc, prezzoAccessorioPvc, prezzoVetroPvcMq, areaVetroPvc, prezzoCambioVetroPvc, minimoProducibile, VETRI_STIMATI_VECCHI,
} from "../../src/lib/listini/accessori-pvc";
import { optionalFenix, listiniFenix } from "../../src/lib/listini/fenix";
import { optionalZenith, listiniZenith } from "../../src/lib/listini/zenith";
import { optionalLumen, listiniLumen } from "../../src/lib/listini/lumen";
import { optionalOptima } from "../../src/lib/listini/optima";
import { UNITA_VETRO_ALZANTE } from "../../src/lib/listini/alzanti";

test("accessori: listino − 50% × 3,2", () => {
  assert.equal(prezzoAccessorioPvc(24.27), 38.83);
  const v = accessoriPvc({ tutti: "X", f: "X_F", pf: "X_PF", was: null });
  assert.ok(v.every((o) => o.categoria === "Accessori" && o.listino !== null));
  assert.ok(!v.some((o) => o.nome.startsWith("Wasistas")), "senza listino wasistas niente voce wasistas");
});

test("Fenix, Zenith e Lumen K hanno gli accessori; Optima no", () => {
  const ha = (voci: { nome: string }[]) => voci.some((o) => o.nome === "Cerniere a scomparsa");
  assert.ok(ha(optionalFenix()) && ha(optionalZenith()) && ha(optionalLumen()));
  assert.ok(!ha(optionalOptima()));
});

test("vetri al m² su Fenix e Zenith, niente più vetri stimati", () => {
  for (const voci of [optionalFenix(), optionalZenith()]) {
    assert.ok(!voci.some((o) => o.categoria === "Vetri" && VETRI_STIMATI_VECCHI.includes(o.nome)));
    assert.ok(voci.filter((o) => o.unita === UNITA_VETRO_ALZANTE).length > 20);
  }
  // listini: il Fenix doppio vetro finestra prende i vetri «FENIX_K_F», il triplo quelli in FENIX_TV
  assert.ok(listiniFenix("FENIX_F1A").includes("FENIX_K_F"));
  assert.ok(listiniFenix("FENIX_PF2A").includes("FENIX_K_PF"));
  assert.ok(!listiniFenix("FENIXTV_F1A").some((l) => l.startsWith("FENIX_K_")));
  assert.ok(listiniZenith("ZENITH_F1A_UKW10").includes("ZENITH_TRIPLO"));
  assert.ok(listiniLumen("LUMENK_W").includes("LUMENK_WAS"));
  // acustico 33.1/18/33.1 (343,44) su finestra doppio vetro (serie 249,31): (343,44 − 249,31) × 1,03 × 1,6
  assert.equal(prezzoVetroPvcMq(343.44, "DOPPIO_F"), 155.13);
  assert.equal(prezzoVetroPvcMq(200, "TRIPLO"), 0);
});

test("superficie del vetro e prezzo del cambio vetro", () => {
  // 1 anta 1000 × 1400: (1000 − 158) × (1400 − 186) = 1,022 m²
  assert.equal(areaVetroPvc("FENIX_F1A", 1000, 1400), 1.022);
  assert.equal(areaVetroPvc("ZENITH_F1A_UKW13", 1000, 1400), 1.022);
  // lastra piccola: minimo 0,5 m² per anta
  assert.equal(areaVetroPvc("FENIX_F2A", 900, 600), 1);
  assert.equal(areaVetroPvc("OPTIMA_F1A", 1000, 1400), null);
  assert.deepEqual(prezzoCambioVetroPvc(100, "FENIX_F1A", 1000, 1400), { prezzo: 102.2, area: 1.022 });
});

test("minimo producibile solo su Fenix, Zenith e Lumen K", () => {
  assert.deepEqual(minimoProducibile("FENIX_F1A"), { larghezza: 400, altezza: 400 });
  assert.deepEqual(minimoProducibile("ZENITH_PF2A_UKW13"), { larghezza: 400, altezza: 1200 });
  assert.deepEqual(minimoProducibile("LUMENK_PF1A"), { larghezza: 400, altezza: 1200 });
  assert.equal(minimoProducibile("OPTIMA_F1A"), null);
});

test("maniglia passante 500 € e antifurto 45 €: niente voci doppie del fornitore", () => {
  for (const voci of [optionalFenix(), optionalZenith(), optionalLumen()]) {
    assert.ok(voci.some((o) => o.nome === "Maniglia passante con cilindro europeo" && o.valore === 500));
    assert.ok(voci.some((o) => o.nome === "Antifurto con cavo da 3 m (non scontabile)" && o.valore === 45));
    assert.ok(!voci.some((o) => o.nome.startsWith("Contatto antifurto") || o.nome === "Maniglia passante interna + esterna"));
  }
});

test("Optima: colore esterno e interno come lo Zenith, stesse percentuali", () => {
  const o = optionalOptima();
  assert.ok(!o.some((x) => x.categoria === "Colore"));
  const est = o.filter((x) => x.categoria === "Colore esterno");
  const int = o.filter((x) => x.categoria === "Colore interno");
  assert.equal(est.find((x) => x.nome === "Bianco massa")?.valore, 0);
  assert.ok(est.filter((x) => x.nome.endsWith("— pellicola")).every((x) => x.valore === 20 && x.tipoPrezzo === "PERCENTUALE"));
  assert.equal(int.find((x) => x.nome === "Uguale all'esterno")?.valore, 0);
  assert.ok(int.some((x) => x.nome.endsWith("pellicola con esterno bianco massa") && x.valore === 20));
  assert.ok(int.some((x) => x.nome.endsWith("pellicola diversa da quella esterna") && x.valore === 5));
  // stessi nomi dello Zenith
  const z = new Set(optionalZenith().filter((x) => x.categoria.startsWith("Colore")).map((x) => `${x.categoria}|${x.nome}`));
  assert.ok([...est, ...int].filter((x) => !x.nome.startsWith("Pellicola fuori standard")).every((x) => z.has(`${x.categoria}|${x.nome}`)));
});
