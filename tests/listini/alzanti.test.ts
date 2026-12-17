import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/alzanti_prodotti.json";
import {
  TIPOLOGIE_ALZANTI, SOTTOGRUPPO_ALZANTI, SCONTO_ACQUISTO_ALZANTI, materialeAlzante, eAlzante, labelAlzante, assiAlzante, listiniAlzanti, optionalAlzanti, descrizioneAlzante,
  areaVetroAlzante, prezzoCambioVetro, VETRI_ALZANTI, UNITA_VETRO_ALZANTE,
} from "../../src/lib/listini/alzanti";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia, assiSelezioneZenith } from "../../src/lib/prodotti";

type P = { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (t: string, L: number, H: number) => righe.find((p) => p.tipologia === t && p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;
// prezzo di listino del configuratore del fornitore (prove del 10/12/2026, vetro di serie compreso) → al cliente × 50% × 3,2
const cliente = (listino: number) => Math.round(listino * 1.6 * 100) / 100;

test("prezzi al cliente come le prove sul configuratore (vetro compreso, scarto massimo 15 centesimi)", () => {
  const prove: [string, number, number, number][] = [
    ["ALZPVC_2A_FISSA_SOGLIA", 1700, 1900, 6134.98],
    ["ALZPVC_2A_FISSA_SOGLIA", 2600, 2300, 7756.4],
    ["ALZPVC_4A_SOGLIA", 3000, 2200, 11374.22],
    ["ALZPVCALU_4A_SOGLIA", 3000, 2200, 11374.22 * 1.1],
    ["ALZALU_MIN_2A_FISSA_SOGLIA", 2600, 2300, 8382.67],
    ["ALZALU_2A_FISSA", 3000, 2200, 9616.94],
    ["ALZALU_2A_SCORREVOLI", 3000, 2200, 10927.61],
  ];
  for (const [t, L, H, listino] of prove) {
    const p = prezzo(t, L, H);
    assert.ok(p !== undefined, `${t} ${L}x${H}`);
    assert.ok(Math.abs(p! - cliente(listino)) <= 0.15, `${t} ${L}x${H}: ${p} contro ${cliente(listino)}`);
  }
});

test("22 tipologie, ognuna con la sua griglia; PVC-alluminio = PVC + 10%", () => {
  assert.equal(Object.keys(TIPOLOGIE_ALZANTI).length, 22);
  for (const t of Object.keys(TIPOLOGIE_ALZANTI)) assert.ok(righe.filter((p) => p.tipologia === t).length >= 200, t);
  assert.ok(righe.every((p) => eAlzante(p.tipologia) && TIPOLOGIE_ALZANTI[p.tipologia] && p.colore === "STANDARD" && p.prezzoBase > 0));
  for (const p of righe.filter((x) => x.tipologia.startsWith("ALZPVC_"))) {
    const pa = prezzo(p.tipologia.replace("ALZPVC_", "ALZPVCALU_"), p.larghezzaMm, p.altezzaMm)!;
    assert.ok(Math.abs(pa - p.prezzoBase * 1.1) < 0.02, `${p.tipologia} ${p.larghezzaMm}x${p.altezzaMm}`);
  }
  // prezzo che cresce con la misura (stessa altezza)
  assert.ok(prezzo("ALZALU_2A_FISSA", 4000, 2200)! > prezzo("ALZALU_2A_FISSA", 3000, 2200)!);
});

test("materiale, sottogruppo, etichetta e due tendine", () => {
  assert.equal(materialeAlzante("ALZPVC_3A"), "PVC");
  assert.equal(materialeAlzante("ALZPVCALU_3A"), "PVCALU");
  assert.equal(materialeAlzante("ALZALU_2A_FISSA"), "ALU");
  assert.equal(materialeAlzante("FENIX_F1A"), null);
  assert.equal(sottogruppoDiTipologia("ALZPVC_3A"), SOTTOGRUPPO_ALZANTI.PVC);
  assert.equal(sottogruppoDiTipologia("ALZPVCALU_3A"), "PVC Alluminio — Alzante scorrevole");
  assert.equal(sottogruppoDiTipologia("ALZALU_2A_FISSA"), "Alluminio — Alzante scorrevole");
  assert.equal(labelAlzante("ALZPVC_4A_SOGLIA"), "Alzante PVC — 2 ante scorrevoli + 2 fisse — soglia ribassata");
  assert.equal(labelBreveTipologia("ALZALU_2A_SCORREVOLI"), "Alzante alluminio — 2 ante scorrevoli");
  assert.equal(listinoDiTipologia("ALZPVCALU_4A"), "ALZANTI");
  assert.deepEqual(listiniAlzanti("ALZPVCALU_4A"), ["ALZANTI", "ALZANTI_PVCALU"]);
  assert.deepEqual(assiAlzante("ALZPVC_3A_SOGLIA")?.categoria, { valore: "3A", label: "3 ante" });
  assert.equal(assiSelezioneZenith("ALZALU_MIN_2A_FISSA_SOGLIA")?.categoria.valore, "MINIMALE");
  assert.match(descrizioneAlzante("ALZALU_2A_FISSA"), /alluminio a taglio termico/);
});

test("colori: alluminio con 42 colori per lato, +15% una volta sola per effetto legno; PVC e PVC-alluminio a percentuale", () => {
  const opt = optionalAlzanti();
  const alu = opt.filter((o) => o.listino === "ALZANTI_ALU");
  assert.equal(alu.filter((o) => o.categoria === "Colore esterno").length, 42);
  assert.equal(alu.filter((o) => o.categoria === "Colore esterno" && o.valore === 15).length, 14);
  assert.ok(alu.some((o) => o.categoria === "Colore interno" && o.nome === "Uguale all'esterno" && o.valore === 0));
  const pvc = opt.filter((o) => o.listino === "ALZANTI_PVC");
  assert.ok(pvc.some((o) => o.nome === "Bianco in massa" && o.valore === 0));
  assert.ok(pvc.some((o) => o.nome === "Avorio in massa" && o.valore === 3 && o.tipoPrezzo === "PERCENTUALE"));
  const est = opt.filter((o) => o.listino === "ALZANTI_PVCALU" && o.categoria === "Colore esterno (alluminio)");
  assert.ok(est.some((o) => o.nome === "Douglas" && o.valore === 25));
  // nessun doppione nella stessa tendina, nessun nome di fornitore
  const chiavi = opt.map((o) => `${o.listino}|${o.categoria}|${o.nome}`);
  assert.equal(new Set(chiavi).size, chiavi.length);
  assert.ok(!opt.some((o) => /korus|woodec|thermo-k|slide/i.test(o.nome)));
  assert.ok(SCONTO_ACQUISTO_ALZANTI > 68.7 && SCONTO_ACQUISTO_ALZANTI < 68.8);
});

test("ogni alzante ha il suo disegno, e il file esiste", async () => {
  const { fotoAlzante } = await import("../../src/lib/listini/alzanti");
  const { existsSync } = await import("node:fs");
  for (const t of Object.keys(TIPOLOGIE_ALZANTI)) assert.ok(existsSync(`public${fotoAlzante(t)}`), fotoAlzante(t));
  assert.equal(fotoAlzante("ALZPVCALU_4A"), "/immagini/alzanti/pvcalu-4a.svg");
  assert.ok(existsSync("public/immagini/alzanti/scuretto-interno.svg"));
});

test("vetri: m² come le lastre del configuratore e supplemento = differenza al m² × 1,6", () => {
  // PVC 2 ante 2590×2440 soglia ribassata: 2 lastre 1178×2272 → 5,353 m²
  assert.equal(areaVetroAlzante("ALZPVC_2A_FISSA_SOGLIA", 2590, 2440), 5.353);
  // alluminio simmetrico 3016×2340: 2 lastre 1440×2206
  assert.equal(areaVetroAlzante("ALZALU_2A_SCORREVOLI_SOGLIA", 3016, 2340), 6.353);
  // minimale 2316×2190: 1098×2172 + 1098×2056
  assert.equal(areaVetroAlzante("ALZALU_MIN_2A_FISSA_SOGLIA", 2316, 2190), Math.round((1098 * 2172 + 1098 * 2056) / 1000) / 1000);
  // ogni lastra almeno 0,5 m²
  assert.equal(areaVetroAlzante("ALZPVC_4A", 1600, 900), 2);
  assert.equal(areaVetroAlzante("NON_ESISTE", 2000, 2000), null);
  const opt = optionalAlzanti().filter((o) => o.categoria === "Vetri");
  assert.equal(opt.length, VETRI_ALZANTI.length + 1);
  const be = opt.find((o) => o.nome.startsWith("Doppia lastra stratificata 44.2/12/44.2"))!;
  assert.equal(be.unita, UNITA_VETRO_ALZANTE);
  assert.equal(be.valore, 108.38); // (354,09 − 286,35) × 1,6
  assert.equal(prezzoCambioVetro(be.valore, "ALZPVC_2A_FISSA_SOGLIA", 2590, 2440)!.prezzo, Math.round(108.38 * 5.353 * 100) / 100);
  assert.ok(!opt.some((o) => /planitherm|climaplus|infinity|diamant|guardian|solarban|silence/i.test(o.nome)));
});

test("schede tecniche P&C: una per materiale, file presenti, allegabili", async () => {
  const { existsSync } = await import("node:fs");
  const { schedaCliente } = await import("../../src/lib/preventivi/scheda-cliente");
  const chiavi = new Set<string>();
  for (const t of Object.keys(TIPOLOGIE_ALZANTI)) {
    const s = schedaCliente(t);
    assert.ok(s, t);
    chiavi.add(s!.chiave);
    assert.ok(existsSync(`public${s!.pdf}`) && s!.pagine.every((p) => existsSync(`public${p}`)), t);
    assert.ok(!/korus|kompany|slide|winup/i.test(s!.nome + s!.descrizione));
  }
  assert.deepEqual([...chiavi].sort(), ["ALZANTE_ALU", "ALZANTE_LEGNO", "ALZANTE_PVC", "ALZANTE_PVCALU"]);
  assert.equal(schedaCliente("ALZPVCALU_3A")!.chiave, "ALZANTE_PVCALU");
});
