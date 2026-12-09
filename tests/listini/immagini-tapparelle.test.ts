import { test } from "node:test";
import assert from "node:assert/strict";
import { nomeImmagineTapparella } from "../../src/lib/listini/immagini-tapparelle";

test("tapparelle PVC e alluminio", () => {
  assert.equal(nomeImmagineTapparella("TAPPARELLE_L14_ALTA_FINTOLEGNO"), "l14-alta-fintolegno");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_LUPIN_RAFFAELLO"), "lupin-raffaello");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_OBLIQUA_TINTAUNITA"), "obliqua-tintaunita");
});
test("minibox 165 e 185, argano e motore", () => {
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX165_OR_SEKURCLIM"), "minibox-or-sekurclim");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX185_OR_LITELOOK_MOTORE"), "minibox-or-litelook");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX185_OZ_SEKURSTOP"), "minibox-oz-sekurstop");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX185_TA_SF19_ARGANO"), "minibox-ta-sf19");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX185_TZ_P08"), "minibox-tz-p08");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_MINIBOX165_ST"), "minibox-st");
});
test("guide, accessori e kit", () => {
  assert.equal(nomeImmagineTapparella("TAPPARELLE_GUIDA_A14_RAL"), "guida-alluminio");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_GUIDA_FERRO_ZINCATO"), "guida-ferro-zincato");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_ACCESSORIO_SPAZZOLINO_48X5"), "accessorio-spazzolino");
  assert.equal(nomeImmagineTapparella("TAPPARELLE_KIT_MOTORIZZATO"), "kit-motorizzato");
});
test("copertura: ogni tipologia del seed ha un nome (tranne il segnaposto)", async () => {
  const fs = await import("node:fs");
  const d = JSON.parse(fs.readFileSync("prisma/seed-data/tapparelle_modelli.json", "utf8"));
  const t = new Set<string>();
  (function w(x: unknown) { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === "object") { const o = x as Record<string, unknown>; if (typeof o.tipologia === "string") t.add(o.tipologia); Object.values(o).forEach(w); } })(d);
  const senza = [...t].filter((x) => x !== "TAPPARELLE_PVC_PLACEHOLDER" && !nomeImmagineTapparella(x));
  assert.deepEqual(senza, []);
});
