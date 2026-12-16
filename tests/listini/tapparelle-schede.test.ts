import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SCHEDE_TAPPARELLE } from "../../src/lib/listini/tapparelle-schede";
import { TIPOLOGIE_PRACAL_ID } from "../../src/lib/listini/pracal";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";

const root = new URL("../../public", import.meta.url).pathname;

test("una scheda per ognuna delle 8 famiglie, con PDF, pagina e foto sul disco", () => {
  assert.equal(SCHEDE_TAPPARELLE.length, 8);
  for (const t of SCHEDE_TAPPARELLE) {
    const s = schedaCliente(`${t.prefisso}TINTAUNITA`) ?? schedaCliente(t.prefisso + "X");
    assert.ok(s, t.slug);
    assert.equal(s!.chiave, t.chiave);
    for (const f of [s!.pdf, ...s!.pagine, t.foto]) assert.ok(fs.existsSync(root + f), f);
    assert.ok(t.descrizioneCliente.length > 100);
  }
});

test("ogni tipologia delle 8 famiglie ha la sua scheda, le altre famiglie no", () => {
  const con = /^TAPPARELLE_PRC_(ARIEL|ZAZA|OBLIQUA|LUPIN|BICOLORE|PANORAMICA|SOLEIL|VEGA)/;
  for (const t of TIPOLOGIE_PRACAL_ID) assert.equal(!!schedaCliente(t), con.test(t), t);
});

test("il fornitore non è mai nominato e i dati aziendali sono quelli di P&C", () => {
  for (const t of SCHEDE_TAPPARELLE) {
    const { foto: _foto, ...visibile } = t; // il percorso della foto è interno, non lo vede il cliente
    const testo = JSON.stringify(visibile);
    assert.ok(!/pracal/i.test(testo), t.slug);
    assert.ok(t.dati.length >= 5 && t.diametri.length >= 8);
  }
});
