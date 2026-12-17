import test from "node:test";
import assert from "node:assert/strict";
import { elencoCataloghi, CATALOGHI_COMPLETI, SCHEDE_NASCOSTE } from "../../src/lib/cataloghi/elenco";
import { tutteLeSchede } from "../../src/lib/preventivi/scheda-cliente";
import { existsSync } from "node:fs";
import path from "node:path";

test("ogni scheda compare in un gruppo, una volta sola", () => {
  const voci = elencoCataloghi().flatMap((g) => g.voci).filter((v) => !v.completo);
  assert.equal(voci.length, tutteLeSchede().filter((s) => !SCHEDE_NASCOSTE.includes(s.chiave)).length);
  assert.equal(new Set(voci.map((v) => v.chiave)).size, voci.length);
});
test("il catalogo tapparelle completo è in testa al gruppo Tapparelle e il file esiste", () => {
  const g = elencoCataloghi().find((x) => x.gruppo === "Tapparelle")!;
  assert.equal(g.voci[0].completo, true);
  for (const c of CATALOGHI_COMPLETI) assert.ok(existsSync(path.join("public", c.pdf)), c.pdf);
});
test("la ricerca trova senza accenti e niente nome del fornitore", () => {
  assert.ok(elencoCataloghi("zaza").flatMap((g) => g.voci).length >= 1);
  assert.equal(elencoCataloghi("zzzzqq").length, 0);
  const testo = JSON.stringify(elencoCataloghi()).toLowerCase();
  assert.ok(!testo.includes("pracal"));
});
