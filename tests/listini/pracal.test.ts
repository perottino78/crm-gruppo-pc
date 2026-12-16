import { test } from "node:test";
import assert from "node:assert/strict";
import { ARTICOLI_PRACAL, FAMIGLIE_PRACAL, TIPOLOGIE_PRACAL, assiSelezionePracal, costoPracal, eKitVecchio, ePracal, eTapparellaVecchia, infoTipologiaPracal, optionalPracal, venditaPracal } from "../../src/lib/listini/pracal";

test("vendita = listino × 1,44 (−55% poi × 3,2), costo = listino × 0,45", () => {
  assert.equal(venditaPracal(95.41), 137.39);
  assert.equal(venditaPracal(100), 144);
  assert.equal(costoPracal(100), 45);
});

test("Ariel tinta unita media densità terminale PVC: 95,41 €/m² di listino", () => {
  const t = infoTipologiaPracal("TAPPARELLE_PRC_ARIEL_MD_PVC_TINTAUNITA");
  assert.ok(t);
  assert.equal(t.listino, 95.41);
  assert.equal(t.vendita, 137.39);
  assert.equal(t.minimoMq, 1.5);
});

test("ogni tipologia ha un id unico e prefisso nuovo", () => {
  const ids = TIPOLOGIE_PRACAL.map((t) => t.tipologia);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(ePracal));
  assert.ok(TIPOLOGIE_PRACAL.length > 300);
  assert.ok(TIPOLOGIE_PRACAL.every((t) => t.vendita > 0));
});

test("ogni famiglia del listino ha almeno una tipologia", () => {
  for (const f of FAMIGLIE_PRACAL) assert.ok(TIPOLOGIE_PRACAL.some((t) => t.famigliaId === f.id), f.id);
});

test("vecchie tapparelle da togliere, kit manuale e motorizzato restano", () => {
  assert.ok(eTapparellaVecchia("TAPPARELLE_L14_MEDIA_TINTAUNITA"));
  assert.ok(eTapparellaVecchia("TAPPARELLE_MINIBOX165_OR_LITELOOK"));
  assert.ok(eTapparellaVecchia("TAPPARELLE_GUIDA_A50_RAL"));
  assert.ok(!eTapparellaVecchia("TAPPARELLE_KIT_CINGHIA"));
  assert.ok(!eTapparellaVecchia("TAPPARELLE_KIT_MOTORIZZATO"));
  assert.ok(eKitVecchio("TAPPARELLE_KIT_CINGHIA"));
  assert.ok(!eTapparellaVecchia("TAPPARELLE_PRC_ARIEL_MD_PVC_TINTAUNITA"));
});

test("assi: materiale → modello → fascia colore, con l'aumento sulla fascia più economica", () => {
  const a = assiSelezionePracal("TAPPARELLE_PRC_ARIEL_MD_PVC_PARTICOLARI");
  assert.ok(a);
  assert.equal(a.materiale.label, "Alluminio coibentato");
  assert.match(a.modello.label, /Ariel/);
  assert.match(a.colore.label, /Particolari \(\+/);
  assert.equal(assiSelezionePracal("TAPPARELLE_KIT_CINGHIA"), null);
});

test("articoli: codici unici, prezzi sempre listino × 1,44", () => {
  const codici = ARTICOLI_PRACAL.map((a) => a.codice);
  assert.equal(new Set(codici).size, codici.length);
  assert.ok(ARTICOLI_PRACAL.length > 500);
  for (const a of ARTICOLI_PRACAL) { assert.equal(a.vendita, venditaPracal(a.listino), a.codice); assert.ok(a.descrizione.length > 3, a.codice); }
  const mot = ARTICOLI_PRACAL.find((a) => a.codiceFornitore === "MOT30SM");
  assert.ok(mot);
  assert.equal(mot.vendita, 64.8);
});

test("optional: motori e accessori di ogni tapparella, nomi unici, più colore +15% e blindatura PVC", () => {
  const o = optionalPracal();
  const chiavi = o.map((x) => `${x.categoria}|${x.nome}`);
  assert.equal(new Set(chiavi).size, chiavi.length);
  assert.ok(o.some((x) => x.nome.includes("MOT30SM")));
  assert.ok(o.some((x) => x.tipoPrezzo === "PERCENTUALE" && x.valore === 15));
  assert.ok(o.some((x) => x.categoria === "Blindatura PVC"));
  assert.ok(o.every((x) => x.listino === "TAPPARELLE_PRC"));
});
