import { test } from "node:test";
import assert from "node:assert/strict";
import { contoPerBanca, famigliaBanca, movimentoCorrispondente, quotaScadenza } from "../../src/lib/amministrazione/primanota-bconsole";

const conti = [
  { id: "bper", nome: "BPER c/c", banca: "BPER Banca", tipo: "BANCA" },
  { id: "cari", nome: "Cariparma", banca: "Crédit Agricole Italia", tipo: "BANCA" },
  { id: "int", nome: "Intesa Sanpaolo", banca: null, tipo: "BANCA" },
  { id: "cassa", nome: "Cassa contanti", banca: null, tipo: "CASSA" },
];

test("banca di BConsole → conto di ONE", () => {
  assert.equal(famigliaBanca("Banca Crédit Agricole Cariparma"), "CARIPARMA");
  assert.equal(contoPerBanca("Banca Crédit Agricole Cariparma", conti)?.id, "cari");
  assert.equal(contoPerBanca("Banca Intesa Sanpaolo", conti)?.id, "int");
  assert.equal(contoPerBanca("Banca BPER", conti)?.id, "bper");
  assert.equal(contoPerBanca("", conti)?.id, "cassa");
  assert.equal(contoPerBanca("Banca Sella", conti), null);
  // due conti Cariparma: vale quello di P&C
  const due = [{ id: "ws", nome: "Cariparma W&S", banca: "Cariparma (Crédit Agricole)", tipo: "BANCA" }, { id: "pc", nome: "Cariparma P&C", banca: "Cariparma (Crédit Agricole)", tipo: "BANCA" }];
  assert.equal(contoPerBanca("Banca Crédit Agricole Cariparma", due)?.id, "pc");
});

test("movimento già in ONE: stesso importo, ±3 giorni, il più vicino, mai due volte", () => {
  const g = (d: number) => new Date(Date.UTC(2026, 11, d, 12));
  const cand = [{ id: "a", data: g(5), importo: -100 }, { id: "b", data: g(3), importo: -100 }, { id: "c", data: g(2), importo: -99 }];
  const usati = new Set<string>();
  assert.equal(movimentoCorrispondente({ data: g(2), importo: -100 }, cand, usati), "b");
  usati.add("b");
  assert.equal(movimentoCorrispondente({ data: g(2), importo: -100 }, cand, usati), "a");
  usati.add("a");
  assert.equal(movimentoCorrispondente({ data: g(2), importo: -100 }, cand, usati), null);
  assert.equal(movimentoCorrispondente({ data: g(10), importo: -99 }, cand, new Set()), null);
});

test("il movimento vero prende il posto del «saldata in BConsole»", () => {
  // rata da 1000 segnata saldata a mano: arriva il movimento da 600 → 600 abbinati, 400 restano a mano
  assert.deepEqual(quotaScadenza({ importo: 1000, pagatoManuale: 1000, ritenuta: 0, abbinato: 0 }, 600), { quota: 600, pagatoManuale: 400 });
  // rata aperta: si abbina e basta
  assert.deepEqual(quotaScadenza({ importo: 1000, pagatoManuale: 0, ritenuta: 0, abbinato: 0 }, 1500), { quota: 1000, pagatoManuale: 0 });
  // ritenuta e abbinamenti già presenti limitano lo spazio
  assert.deepEqual(quotaScadenza({ importo: 1000, pagatoManuale: 890, ritenuta: 110, abbinato: 0 }, 890), { quota: 890, pagatoManuale: 0 });
  assert.deepEqual(quotaScadenza({ importo: 500, pagatoManuale: 0, ritenuta: 0, abbinato: 500 }, 100), { quota: 0, pagatoManuale: 0 });
});
