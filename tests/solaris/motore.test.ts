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
