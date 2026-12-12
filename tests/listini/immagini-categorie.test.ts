import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { slugCategoria, immagineGruppo, immagineFamiglia, CATEGORIE_CON_3D } from "../../src/lib/listini/immagini-categorie";

test("slug dei gruppi", () => {
  assert.equal(slugCategoria("LINEA ZIP"), "linea-zip");
  assert.equal(slugCategoria("ZANZARIERE_PC"), "zanzariere-pc");
});
test("ogni slug dell'elenco ha il suo file", () => {
  for (const s of CATEGORIE_CON_3D) assert.ok(fs.existsSync(`public/immagini/categorie/${s}.webp`), s);
});
test("ogni file ha la sua voce nell'elenco", () => {
  for (const f of fs.readdirSync("public/immagini/categorie")) assert.ok(CATEGORIE_CON_3D.has(f.replace(/\.webp$/, "")), f);
});
test("copertine di gruppo e famiglia", () => {
  assert.equal(immagineGruppo("PERGOLE"), "/immagini/categorie/pergole.webp");
  assert.equal(immagineGruppo("CAPPOTTINE FISSE E MOBILI"), "/immagini/categorie/cappottine.webp");
  assert.equal(immagineFamiglia("INDOOR"), "/immagini/categorie/famiglia-indoor.webp");
  assert.equal(immagineGruppo("NON ESISTE"), undefined);
});

test("serramenti in legno e in acciaio hanno la copertina 3D (Ugo 12/12/2026)", () => {
  assert.equal(immagineGruppo("SERRAMENTI · Legno"), "/immagini/categorie/serramenti-legno.webp");
  assert.equal(immagineGruppo("SERRAMENTI · Infissi in Acciaio (ProArt)"), "/immagini/categorie/serramenti-infissi-in-acciaio-proart.webp");
});
