// Il motore di calcolo in comune fra Studio iPad e Studio desktop (public/solaris-studio/motore.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function motore(stato: Record<string, unknown>) {
  const codice = fs.readFileSync(path.join(process.cwd(), "public/solaris-studio/motore.js"), "utf-8");
  const ctx: Record<string, unknown> = { _INIT: {}, localStorage: { getItem: () => null }, Math, JSON, console };
  vm.createContext(ctx);
  const S = { city: 0, kwh: 4000, eur: 110, billMode: "kwh", price: 0.3, rid: 0.1, presence: 1, ori: 0, tilt: 30, panels: 12, batt: 0,
    ckwp: 850, cbat: 520, detr: 0.5, infl: 2, panelId: "jinko440", invId: "hw6", battId: "", categoria: "MONOFASE",
    sottostruttura: 0, pratiche: 0, piattaforma: 0, f1: null, ...stato };
  vm.runInContext(codice + "\n;var S=globalThis.__S;", Object.assign(ctx, { __S: S }));
  return { ctx: ctx as Record<string, (...a: unknown[]) => unknown>, S };
}

test("motore: falda a sud 30° rende circa il 100%", () => {
  const { ctx } = motore({});
  const f = ctx.orientFactor() as number;
  assert.ok(f > 0.98 && f <= 1, `fattore ${f}`);
});

test("motore: fattoreFalda uguale alla formula di orientFactor", () => {
  const { ctx, S } = motore({ ori: -45, tilt: 20 });
  assert.equal(ctx.fattoreFalda(20, -45), ctx.orientFactor());
  assert.equal(S.ori, -45);
});

test("motore: con le falde del computer vale il loro fattore finché ori/tilt/pannelli non cambiano", () => {
  const { ctx, S } = motore({ ori: 0, tilt: 30, panels: 20 });
  const firma = ctx.firmaDesk() as string;
  (S as Record<string, unknown>).desk = { falde: [{ id: 1 }], fattore: 0.83, firma };
  assert.equal(ctx.deskAttivo(), true);
  assert.equal(ctx.orientFactor(), 0.83);
  (S as Record<string, unknown>).panels = 21; // cambiato sull'iPad: torna la formula dell'iPad
  assert.equal(ctx.deskAttivo(), false);
  assert.notEqual(ctx.orientFactor(), 0.83);
});

test("motore: simulazione e rientro coerenti", () => {
  const { ctx } = motore({});
  const r = ctx.simulate(0) as { kwp: number; prodY: number; saving: number; cost: number };
  assert.ok(r.kwp > 5 && r.prodY > 6000 && r.saving > 0 && r.cost > 0);
  const cf = ctx.cashflow(r) as { pts: number[]; pay: number | null };
  assert.equal(cf.pts.length, 26);
  assert.ok(cf.pay !== null && cf.pay > 0 && cf.pay < 25);
});

type Sim = { prodY: number; imp: number; saving: number; selfShare: number; direct: number; fromBatt: number; cons: number };

test("motore: impianto molto più grande dei consumi non arriva al 100% di autonomia", () => {
  // 4.500 kWh consumati, ~37 kWp (≈ 47.000 kWh prodotti): prima dava 100% e 0 kWh dalla rete
  const { ctx } = motore({ kwh: 4500, panels: 84 });
  const senza = ctx.simulate(0) as Sim, con = ctx.simulate(10) as Sim;
  assert.ok(senza.prodY > 45000, String(senza.prodY));
  assert.ok(senza.selfShare > 0.4 && senza.selfShare < 0.5, `senza batteria ${senza.selfShare}`);
  assert.ok(con.selfShare > 0.8 && con.selfShare < 0.9, `con batteria ${con.selfShare}`);
  assert.ok(con.imp > 400, `rete ${con.imp}`);
  assert.ok(Math.abs(con.direct + con.fromBatt + con.imp - con.cons) < 1e-6);
});

test("motore: i tre casi tipici restano realistici e la batteria aiuta sempre", () => {
  for (const [kwh, panels, min0, max0, min10, max10] of [
    [3500, 9, 0.35, 0.45, 0.78, 0.86],
    [4500, 23, 0.4, 0.5, 0.83, 0.9],
    [4500, 84, 0.4, 0.5, 0.83, 0.9],
  ]) {
    const { ctx } = motore({ kwh, panels });
    const a = ctx.simulate(0) as Sim, b = ctx.simulate(10) as Sim;
    assert.ok(a.selfShare >= min0 && a.selfShare <= max0, `${kwh}/${panels} senza: ${a.selfShare}`);
    assert.ok(b.selfShare >= min10 && b.selfShare <= max10, `${kwh}/${panels} con: ${b.selfShare}`);
    assert.ok(b.saving > a.saving && b.imp < a.imp);
  }
});
