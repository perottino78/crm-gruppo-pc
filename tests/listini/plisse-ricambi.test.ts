import { test } from "node:test";
import assert from "node:assert/strict";
import { RICAMBI_PLISSE, CARTELLE_PLISSE } from "../../src/lib/listini/plisse-ricambi";

const per = (c: string) => RICAMBI_PLISSE.find((r) => r.codice === c)!;

test("50 kit rete (10 altezze × 5 larghezze) come nel PDF", () => {
  const kit = RICAMBI_PLISSE.filter((r) => r.cartella === "Cambio rete (kit)" && r.codice.startsWith("PLI-KR-"));
  assert.equal(kit.length, 50);
  assert.equal(per("PLI-KR-85-070").vendita, 56.81);
  assert.equal(per("PLI-KR-175-250").vendita, 102.69);
  assert.equal(per("PLI-KR-330-250").vendita, 179.16);
  assert.equal(per("PLI-KR-235-250").vendita, 130);
});

test("profili: 7 profili × 5 finiture, al metro", () => {
  const p = RICAMBI_PLISSE.filter((r) => r.cartella === "Profili in alluminio");
  assert.equal(p.length, 35);
  assert.ok(p.every((r) => r.um === "m"));
  assert.equal(p.find((r) => r.descrizione === "Guida superiore (barra 6 mt) — Finto legno")!.vendita, 15.24);
  assert.equal(p.find((r) => r.descrizione === "Profilo 60×30 — Michelangelo")!.vendita, 16.08);
});

test("kit accessori, sfusi e frangivento", () => {
  assert.equal(per("PLI-KA-APCENT").vendita, 41.19);
  assert.equal(per("PLI-KA-BILAT").vendita, 36.05);
  assert.equal(per("PLI-PORTACAL").vendita, 3.61);
  assert.equal(per("PLI-ASTINA").vendita, 10.4);
  assert.equal(per("PLI-TAGLIO").vendita, 12.5);
  assert.equal(per("PLI-FRANGI-PROF").um, "m");
  assert.equal(per("PLI-FRANGI-TAPPO").vendita, 0.54);
  assert.equal(per("PLI-INTERVENTO").vendita, 30);
});

test("codici unici, cartelle note, postilla dei 30 € solo nelle note interne", () => {
  assert.equal(new Set(RICAMBI_PLISSE.map((r) => r.codice)).size, RICAMBI_PLISSE.length);
  for (const r of RICAMBI_PLISSE) {
    assert.ok(CARTELLE_PLISSE.includes(r.cartella), r.codice);
    assert.ok(!/€ ?30/.test(r.descrizioneEstesa), `il cliente non vede la postilla: ${r.codice}`);
  }
  assert.ok(per("PLI-KR-115-100").note.includes("€ 30"));
  assert.ok(per("PLI-Q2525-GRZ").note.includes("solo bianco"));
});
