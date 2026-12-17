import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/plasma30slim_prodotti.json";
import alzanti from "../../prisma/seed-data/alzanti_prodotti.json";
import {
  TIPOLOGIE_PLASMA30SLIM, listiniPlasma30Slim, optionalPlasma30Slim, labelPlasma30Slim, ePlasma30Slim, serieSlim, descrizionePlasma30Slim,
  areaVetroPlasma30Slim, DESCRIZIONE_CLIENTE_PLASMA30SLIM, GUIDA_PLASMA30SLIM,
} from "../../src/lib/listini/plasma30slim";
import { areaVetroAlzante, labelAlzante, materialeAlzante, optionalAlzanti, listiniAlzanti, descrizioneAlzante, DESCRIZIONE_SCHEDA_ALZANTI } from "../../src/lib/listini/alzanti";
import { eLumen } from "../../src/lib/listini/lumen";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";
import { elencoCataloghi } from "../../src/lib/cataloghi/elenco";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia, assiSelezioneZenith } from "../../src/lib/prodotti";

type P = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (t: string, L: number, H: number) => righe.find((p) => p.tipologia === t && p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;
// prezzo cliente = (valore «Tipologia» del configurator [+ 10% cover] + ferramenta) × 0,5 × 3,2
const cliente = (tipologia: number, ferramenta: number, cover: boolean) => Math.round((tipologia * (cover ? 1.1 : 1) + ferramenta) * 1.6 * 100) / 100;

test("griglie al prezzo cliente come il configurator del fornitore (letto il 17/12/2026, scarto sotto 0,1 €)", () => {
  // [apertura, L, H, «Tipologia» del configurator, ferramenta di serie]
  const casi: [string, number, number, number, number][] = [
    ["F2A", 1200, 1400, 1234.76, 17.28], ["F2A", 1200, 1700, 1405.69, 17.28], ["F2A", 1500, 1100, 1219.3, 17.28],
    ["PF2A", 1200, 2200, 1806.5, 17.28], ["PF2A", 1600, 2200, 2108.96, 17.28], ["PF2A_SOGLIA", 1200, 2200, 2055.29, 17.28],
    ["PF1A", 1200, 2200, 1446.73, 16.17], ["PFF", 1200, 2200, 1094.08, 0], ["PF1A_SOGLIA", 1200, 2200, 1610.72, 16.17],
    ["F1A", 800, 1400, 792.02, 16.17], ["FF", 800, 1400, 538.92, 0], ["W", 800, 1400, 777.32, 17.28],
  ];
  for (const [ap, L, H, conf, ferr] of casi) {
    for (const [pref, cover] of [["PLASMASLIM_", false], ["PLASMASLIMK_", true]] as const) {
      const p = prezzo(`${pref}${ap}`, L, H);
      assert.ok(p !== undefined, `${pref}${ap} ${L}×${H}`);
      assert.ok(Math.abs(p! - cliente(conf, ferr, cover)) < 0.1, `${pref}${ap} ${L}×${H}: ${p} invece di ${cliente(conf, ferr, cover)}`);
    }
  }
});

test("18 tipologie: due sottogruppi (PVC, PVC Alluminio), tendine, etichette e listini separati", () => {
  assert.equal(Object.keys(TIPOLOGIE_PLASMA30SLIM).length, 18);
  for (const t of Object.keys(TIPOLOGIE_PLASMA30SLIM)) {
    assert.ok(righe.filter((p) => p.tipologia === t).length >= 56, t);
    const alu = t.startsWith("PLASMASLIMK_");
    assert.equal(sottogruppoDiTipologia(t), alu ? "PVC Alluminio — Plasma 30 K" : "PVC — Plasma 30 Slim");
    assert.equal(labelBreveTipologia(t), labelPlasma30Slim(t));
    assert.equal(listinoDiTipologia(t), alu ? "PLASMASLIMK" : "PLASMASLIM");
    assert.ok(assiSelezioneZenith(t), t);
    assert.ok(descrizionePlasma30Slim(t).includes(alu ? "Plasma 30 K in PVC-alluminio" : "Plasma 30 Slim in PVC"));
    assert.ok(labelPlasma30Slim(t)!.startsWith(alu ? "Plasma 30 K" : "Plasma 30 Slim"));
  }
  assert.equal(serieSlim("PLASMASLIMK_F1A"), "ALU");
  assert.equal(serieSlim("PLASMASLIM_F1A"), "PVC");
  assert.ok(!ePlasma30Slim("PLASMA30_F1A") && !ePlasma30Slim("PLASMAWOOD_F1A") && !ePlasma30Slim("LUMENK_F1A"));
  assert.deepEqual(listiniPlasma30Slim("PLASMASLIMK_W"), ["PLASMASLIMK", "PLASMASLIMK_F", "PLASMASLIMK_WAS"]);
  assert.deepEqual(listiniPlasma30Slim("PLASMASLIM_PF2A"), ["PLASMASLIM", "PLASMASLIM_PF"]);
  assert.equal(new Set(righe.map((p) => `${p.tipologia}|${p.larghezzaMm}|${p.altezzaMm}`)).size, righe.length);
  // il PVC-alluminio costa di più del PVC (cover in alluminio)
  assert.ok(prezzo("PLASMASLIMK_F2A", 1200, 1400)! > prezzo("PLASMASLIM_F2A", 1200, 1400)!);
});

test("vetro come il configurator e optional per serie", () => {
  assert.equal(areaVetroPlasma30Slim("PLASMASLIM_F2A", 1200, 1400), 1.313);
  assert.equal(areaVetroPlasma30Slim("PLASMASLIMK_PF1A", 1200, 2200), 2.327);
  const opt = optionalPlasma30Slim();
  for (const l of ["PLASMASLIM", "PLASMASLIMK"]) {
    assert.ok(opt.some((o) => o.listino === l && o.categoria === "Colore esterno"));
    assert.ok(opt.some((o) => o.listino === `${l}_PF` && o.categoria === "Vetri" && o.valore > 0));
  }
  assert.equal(new Set(opt.map((o) => `${o.listino}|${o.categoria}|${o.nome}`)).size, opt.length);
});

test("alzante legno-alluminio: griglia al prezzo cliente, vetro, colori, scheda", () => {
  const al = alzanti as P[];
  const p = (L: number, H: number) => al.find((x) => x.tipologia === "ALZLEGNO_MIN_2A_FISSA_SOGLIA" && x.larghezzaMm === L && x.altezzaMm === H)?.prezzoBase;
  assert.ok(Math.abs(p(2000, 2200)! - 9676.09 * 1.6) < 0.1);
  assert.ok(Math.abs(p(3000, 1500)! - 9513.28 * 1.6) < 0.1);
  assert.equal(al.filter((x) => x.tipologia === "ALZLEGNO_MIN_2A_FISSA_SOGLIA").length, 774);
  assert.equal(materialeAlzante("ALZLEGNO_MIN_2A_FISSA_SOGLIA"), "LEGNO");
  assert.equal(sottogruppoDiTipologia("ALZLEGNO_MIN_2A_FISSA_SOGLIA"), "Legno-Alluminio — Alzante scorrevole");
  assert.ok(labelAlzante("ALZLEGNO_MIN_2A_FISSA_SOGLIA")!.includes("legno-alluminio"));
  assert.ok(descrizioneAlzante("ALZLEGNO_MIN_2A_FISSA_SOGLIA").includes("legno"));
  assert.equal(areaVetroAlzante("ALZLEGNO_MIN_2A_FISSA_SOGLIA", 2000, 2200), 3.719);
  const opt = optionalAlzanti().filter((o) => listiniAlzanti("ALZLEGNO_MIN_2A_FISSA_SOGLIA").includes(o.listino));
  assert.ok(opt.some((o) => o.categoria === "Colore interno (legno)" && o.valore === 10));
  assert.ok(opt.some((o) => o.categoria === "Vetri"));
  assert.equal(schedaCliente("ALZLEGNO_MIN_2A_FISSA_SOGLIA")?.chiave, "ALZANTE_LEGNO");
});

test("schede P&C senza il nome del fornitore; Lumen K tolto dai cataloghi", () => {
  assert.equal(schedaCliente("PLASMASLIM_F1A")?.chiave, "PLASMASLIM");
  assert.equal(schedaCliente("PLASMASLIMK_F1A")?.chiave, "PLASMASLIMK");
  assert.ok(eLumen("LUMENK_F1A"));
  const chiavi = elencoCataloghi().flatMap((g) => g.voci.map((v) => v.chiave));
  assert.ok(!chiavi.includes("LUMENK"));
  // le schede dei serramenti sono nel catalogo unico (non più sciolte), ma restano allegabili alle offerte
  assert.ok(chiavi.includes("CATALOGO_SERRAMENTI") && !chiavi.includes("PLASMASLIM"));
  const testi = [GUIDA_PLASMA30SLIM, ...Object.values(DESCRIZIONE_CLIENTE_PLASMA30SLIM), DESCRIZIONE_SCHEDA_ALZANTI.LEGNO, ...Object.keys(TIPOLOGIE_PLASMA30SLIM).map((t) => `${labelPlasma30Slim(t)} ${descrizionePlasma30Slim(t)}`)].join(" ");
  assert.ok(!/korus|kompany|fiber|skywood|k2|slide/i.test(testi));
});
