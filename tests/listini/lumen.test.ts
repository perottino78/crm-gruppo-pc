import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/lumen_prodotti.json";
import {
  TIPOLOGIE_LUMEN, listiniLumen, optionalLumen, labelLumen, eLumen, descrizioneLumen, areaVetroLumen, prezzoCambioVetroLumen, prezzoVetroLumenMq,
} from "../../src/lib/listini/lumen";
import { UNITA_VETRO_ALZANTE } from "../../src/lib/listini/alzanti";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia, unitaMisura, assiSelezioneZenith } from "../../src/lib/prodotti";

type P = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (t: string, L: number, H: number) => righe.find((p) => p.tipologia === t && p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;
// prezzo cliente = (tipologia del configurator + 10% cover + ferramenta) × 0,5 × 3,2
const daConfigurator = (tipologia: number, ferramenta: number) => Math.round((tipologia * 1.1 + ferramenta) * 1.6 * 100) / 100;

test("griglie al prezzo cliente come il configurator del fornitore (scarto sotto 0,5 €)", () => {
  const casi: [string, number, number, number, number][] = [
    ["LUMENK_F2A", 1000, 1600, 1205.77, 17.28],
    ["LUMENK_F2A", 1000, 1500, 1149.43, 17.28],
    ["LUMENK_F2A", 1100, 1500, 1186.46, 17.28],
    ["LUMENK_F1A", 800, 1400, 755.79, 16.17],
    ["LUMENK_PF1A", 800, 2200, 1079.14, 16.17],
    ["LUMENK_PF1A_SOGLIA", 800, 2200, 1220.86, 16.17],
    ["LUMENK_FF", 800, 1400, 502.69, 0],
    ["LUMENK_W", 800, 600, 558.25, 17.28],
    ["LUMENK_PFF", 800, 2200, 759.1, 0],
    ["LUMENK_PF2A", 1400, 2200, 1880.95, 17.28],
    ["LUMENK_PF2A_SOGLIA", 1400, 2200, 2153.45, 17.28],
    ["LUMENK_F2A", 1200, 1400, 1188.09, 17.28],
  ];
  for (const [t, L, H, conf, ferr] of casi) {
    const p = prezzo(t, L, H);
    assert.ok(p !== undefined, `${t} ${L}×${H}`);
    assert.ok(Math.abs(p! - daConfigurator(conf, ferr)) < 0.5, `${t} ${L}×${H}: ${p} invece di ${daConfigurator(conf, ferr)}`);
  }
});

test("9 tipologie con griglia, etichetta, sottogruppo PVC-Alluminio e due tendine", () => {
  assert.equal(Object.keys(TIPOLOGIE_LUMEN).length, 9);
  for (const t of Object.keys(TIPOLOGIE_LUMEN)) {
    assert.ok(righe.filter((p) => p.tipologia === t).length >= 56, t);
    assert.equal(sottogruppoDiTipologia(t), "PVC-Alluminio — Lumen K");
    assert.equal(labelBreveTipologia(t), labelLumen(t));
    assert.equal(listinoDiTipologia(t), "LUMENK");
    assert.equal(unitaMisura(t), "mm");
    const assi = assiSelezioneZenith(t);
    assert.ok(assi, t);
    assert.equal(assi!.categoria.valore, TIPOLOGIE_LUMEN[t].portafinestra ? "PORTEFINESTRE" : "FINESTRE");
    assert.ok(descrizioneLumen(t).includes("PVC-alluminio"));
  }
  assert.equal(labelLumen("LUMENK_PF2A_SOGLIA"), "Lumen K — Portafinestra 2 ante — soglia ribassata");
  assert.ok(eLumen("LUMENK_F1A") && !eLumen("FENIX_F1A"));
  assert.equal(new Set(righe.map((p) => `${p.tipologia}|${p.larghezzaMm}|${p.altezzaMm}`)).size, righe.length);
  // prezzo che cresce con la misura (stessa altezza, più larga)
  assert.ok(prezzo("LUMENK_F2A", 1200, 1400)! > prezzo("LUMENK_F2A", 1000, 1400)!);
});

test("colori a percentuale e vetri al m² di vetro, separati per finestre e portefinestre", () => {
  const opt = optionalLumen();
  const visibili = (t: string) => opt.filter((o) => listiniLumen(t).includes(o.listino));
  const f = visibili("LUMENK_F2A"), pf = visibili("LUMENK_PF2A");
  assert.equal(f.find((o) => o.categoria === "Colore interno" && o.nome === "Bianco in massa")?.valore, 0);
  assert.equal(f.find((o) => o.categoria === "Colore interno" && o.nome === "Avorio in massa")?.valore, 3);
  assert.equal(f.find((o) => o.categoria === "Colore interno" && o.nome === "Grigio antracite RAL 7016")?.valore, 25);
  assert.equal(f.find((o) => o.categoria === "Colore esterno" && o.nome === "Effetto legno rovere gold")?.valore, 5);
  assert.equal(f.find((o) => o.categoria === "Colore esterno" && o.nome === "Nero texture RAL 9005")?.valore, 10);
  assert.ok(f.filter((o) => o.categoria.startsWith("Colore") && o.valore > 0).every((o) => o.tipoPrezzo === "PERCENTUALE"));
  // vetri: al m² di vetro (stessa unità degli alzanti, prezzo sulla misura della riga)
  const acusticoF = f.find((o) => o.nome === "Acustico 4/18/44.2 basso emissivo")!;
  assert.equal(acusticoF.unita, UNITA_VETRO_ALZANTE);
  assert.equal(acusticoF.valore, prezzoVetroLumenMq(328.76, false));
  assert.equal(acusticoF.valore, Math.round((328.76 - 249.31) * 1.03 * 1.6 * 100) / 100);
  // la portafinestra ha già il 33.1/16/33.1: niente voce a zero o in negativo, prezzo dalla sua base
  assert.ok(!pf.some((o) => o.nome.startsWith("Doppio stratificato 33.1/16/33.1")));
  assert.equal(pf.find((o) => o.nome === "Acustico 4/18/44.2 basso emissivo")?.valore, Math.round((328.76 - 286.35) * 1.03 * 1.6 * 100) / 100);
  assert.ok(f.some((o) => o.nome.startsWith("Vetro di serie 4/18/33.1")) && pf.some((o) => o.nome.startsWith("Vetro di serie 33.1/16/33.1")));
  assert.ok(opt.filter((o) => o.categoria === "Vetri" && o.unita).every((o) => o.valore > 0));
  assert.equal(new Set(opt.map((o) => `${o.listino}|${o.categoria}|${o.nome}`)).size, opt.length);
});

test("m² di vetro dalle lastre del configurator (minimo 0,5 m² a lastra)", () => {
  assert.equal(areaVetroLumen("LUMENK_F2A", 1000, 1550), 1); // 2 lastre 366 × 1364 = 0,499 → 0,5 ciascuna
  assert.equal(areaVetroLumen("LUMENK_F2A", 1000, 1700), 1.108); // 2 × 366 × 1514
  assert.equal(areaVetroLumen("LUMENK_F1A", 800, 1400), 0.779); // 642 × 1214
  assert.equal(areaVetroLumen("LUMENK_PF1A_SOGLIA", 800, 2200), 1.312); // 642 × 2044
  assert.equal(areaVetroLumen("FENIX_F1A", 800, 1400), null);
  assert.deepEqual(prezzoCambioVetroLumen(100, "LUMENK_F2A", 1000, 1700), { prezzo: 110.8, area: 1.108 });
});

test("scheda tecnica P&C Lumen K: PDF e pagina presenti, allegabile", async () => {
  const { schedaCliente, schedeDaAllegare } = await import("../../src/lib/preventivi/scheda-cliente");
  const fs = await import("node:fs");
  const s = schedaCliente("LUMENK_PF2A");
  assert.ok(s);
  assert.equal(s!.chiave, "LUMENK");
  assert.equal(s!.pagine.length, 1);
  for (const f of [s!.pdf, ...s!.pagine]) assert.ok(fs.existsSync(`public${f}`), f);
  assert.equal(schedeDaAllegare([{ tipologia: "LUMENK_F1A", allegaScheda: true }, { tipologia: "LUMENK_PF2A", allegaScheda: true }]).length, 1);
  for (const t of Object.values(TIPOLOGIE_LUMEN)) assert.ok(fs.existsSync(`public/immagini/serramenti/${t.foto}`), t.foto);
});
