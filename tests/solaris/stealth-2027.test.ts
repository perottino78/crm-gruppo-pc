// Listino Stealth 2027 (Ugo 9/12/2026): costi, prezzo al cliente × 3,2, modelli nuovi e controller BMS delle batterie da 5,12 kWh.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { LISTINO_STEALTH_2027, venditaStealth, scontoStealth, moduliEControllerBatteria, vociListinoStealth2027 } from "../../src/lib/solaris/stealth-2027";
import { CATALOGO_STEALTH } from "../../src/lib/solaris/stealth";
import { VOCI_SOLARIS_BC, labelSolarisBC, posizioneSolarisBC } from "../../src/lib/listini/solaris-bconsole";
import { righeDaProgetto } from "../../src/lib/solaris/porta-in-offerta";

test("listino 2027: 11 voci con i costi del PDF e vendita × 3,2", () => {
  assert.equal(LISTINO_STEALTH_2027.length, 11);
  const costo = Object.fromEntries(LISTINO_STEALTH_2027.map((v) => [v.codice, v.costo]));
  assert.deepEqual(costo, {
    "ST-INV-SL6.0": 765, "ST-INV-SL8.0": 935, "ST-INV-SL10.0": 1056, "SP-HE48100": 805, "ST-INV-S5.0": 662, "ST-INV-S6.0": 662,
    "ST-INV-T10.0": 1201, "ST-INV-T15.0": 1998, "ST-INV-T20.0": 2063, "SP-HEHV50": 343, "SP-HE10250": 948,
  });
  assert.equal(venditaStealth(765), 2448);
  assert.equal(venditaStealth(1998), 6394);
  assert.equal(venditaStealth(343), 1098);
  // lo sconto d'acquisto del modello ridà il costo
  for (const v of LISTINO_STEALTH_2027) assert.ok(Math.abs(venditaStealth(v.costo) * (1 - scontoStealth(v.costo) / 100) - v.costo) < 0.5, v.codice);
});

test("ogni voce ha il suo prodotto in Solaris Studio e nel listino Solaris", () => {
  for (const v of LISTINO_STEALTH_2027) {
    const c = CATALOGO_STEALTH.find((x) => x.nome === v.studio);
    assert.ok(c, `manca nello Studio: ${v.studio}`);
    assert.equal(c!.categoria, v.categoria, v.codice);
    assert.ok(posizioneSolarisBC(v.tipologia), v.tipologia);
    assert.ok(VOCI_SOLARIS_BC.some((x) => x.tipologia === v.tipologia), v.tipologia);
    assert.ok(labelSolarisBC(v.tipologia), v.tipologia);
  }
  // i modelli che BConsole aveva già tengono il loro nome; i nuovi prendono quello del listino
  assert.equal(labelSolarisBC("SOLBC_FV_INVERTER_STINVT200"), "Stealth ST-INV-T20.0 — Inverter ibrido trifase da 20 kW");
  assert.equal(vociListinoStealth2027().find((v) => v.codice === "SP-HE10250")!.tipo, "FV_BATTERIE");
  // nomi dello Studio unici
  const nomi = CATALOGO_STEALTH.map((c) => c.nome);
  assert.equal(new Set(nomi).size, nomi.length);
});

test("batteria SP-HE10250: almeno 2 moduli, un controller ogni 4", () => {
  const r = { minModuli: 2, bms: { maxModuli: 4 } };
  assert.deepEqual(moduliEControllerBatteria(5, 5.12, r), { moduli: 2, controller: 1 });
  assert.deepEqual(moduliEControllerBatteria(15, 5.12, r), { moduli: 3, controller: 1 });
  assert.deepEqual(moduliEControllerBatteria(25, 5.12, r), { moduli: 5, controller: 2 });
  assert.deepEqual(moduliEControllerBatteria(10, 2.76, null), { moduli: 4, controller: 0 });
  assert.deepEqual(moduliEControllerBatteria(0, 5.12, r), { moduli: 0, controller: 0 });
});

test("offerta dallo Studio: righe della batteria e del controller BMS", () => {
  const he = CATALOGO_STEALTH.find((c) => c.nome === "Stealth SP-HE10250 5,12 kWh")!;
  const righe = righeDaProgetto({
    kwp: 6, numeroPannelli: 0, batteria: 10, costoKwp: null, costoBatteria: null, stato: null, pannello: null, inverter: null,
    batteriaModello: { nome: he.nome, potenzaW: he.potenzaW, prezzoVendita: 3034, misureJson: he.misureJson },
    controllerBatteria: { nome: "Stealth SP-HEHV50 controller BMS con base", prezzoVendita: 1098 },
  });
  assert.equal(righe[0].quantita, 2);
  assert.equal(righe[0].prezzoUnitario, 3034);
  assert.equal(righe[1].testoLibero, "☀️ Controller BMS Stealth SP-HEHV50 con base per la batteria");
  assert.equal(righe[1].quantita, 1);
  assert.equal(righe[1].prezzoUnitario, 1098);
});

test("Studio: il costo della batteria comprende il controller", () => {
  const codice = fs.readFileSync(path.join(process.cwd(), "public/solaris-studio/motore.js"), "utf-8");
  const batteria = { id: "b1", n: "Stealth SP-HE10250 5,12 kWh", kwh: 5.12, price: 3034, minModuli: 2, bms: { sigla: "SP-HEHV50", maxModuli: 4, n: "Stealth SP-HEHV50 controller BMS con base", price: 1098 } };
  const S = { batt: 5, battId: "b1", cbat: 520, panelId: "jinko440", invId: "hw6" };
  const ctx: Record<string, unknown> = { _INIT: { catalogo: { pannelli: [], inverter: [], batterie: [batteria] } }, localStorage: { getItem: () => null }, Math, JSON, console, __S: S };
  vm.createContext(ctx);
  vm.runInContext(codice + "\n;var S=globalThis.__S;", ctx);
  const f = ctx as Record<string, (...a: unknown[]) => unknown>;
  assert.equal(f.battModuli(), 2);
  assert.equal(f.battController(), 1);
  assert.equal(f.battCosto(5), 2 * 3034 + 1098);
  assert.equal(f.battTestoController(), " + 1 controller SP-HEHV50");
});

test("Solaris Studio: con l'inverter Stealth la batteria compatibile si sceglie da sola (SL = 48 V, S/T = alta tensione)", () => {
  const codice = fs.readFileSync(path.join(process.cwd(), "public/solaris-studio/motore.js"), "utf-8");
  const hv = { id: "hv", n: "Stealth SP-HE10250 5,12 kWh", kwh: 5.12, price: 3034, minModuli: 2, bms: { sigla: "SP-HEHV50", maxModuli: 4, price: 1098 } };
  const bt = { id: "bt", n: "Stealth SP-HE48100 5,12 kWh", kwh: 5.12, price: 2576 };
  const inverter = [
    { id: "sl", n: "Stealth ST-INV-SL10.0 10 kW (ibrido, batteria 48 V)", kw: 10, faseTipo: "MONOFASE" },
    { id: "s6", n: "Stealth ST-INV-S6.0 6 kW (ibrido)", kw: 6, faseTipo: "MONOFASE" },
  ];
  const S = { battId: "", batt: 10, invId: "sl", categoria: "MONOFASE" };
  const ctx: Record<string, unknown> = { _INIT: { catalogo: { pannelli: [], inverter, batterie: [hv, bt] } }, localStorage: { getItem: () => null }, Math, JSON, console, __S: S };
  vm.createContext(ctx);
  vm.runInContext(codice + "\n;var S=globalThis.__S;", ctx);
  const f = ctx as Record<string, (...a: unknown[]) => unknown>;
  assert.equal(f.allineaBatteria(), true);
  assert.equal(S.battId, "bt");
  assert.equal(f.battController(), 0);
  assert.match(String(f.battNotaInverter()), /controller BMS non serve/);
  S.invId = "s6";
  assert.equal(f.allineaBatteria(), true);
  assert.equal(S.battId, "hv");
  assert.equal(f.battController(), 1);
  assert.equal(f.allineaBatteria(), false);
});
