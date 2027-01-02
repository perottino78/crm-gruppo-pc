import test from "node:test";
import assert from "node:assert/strict";
import { marchioListino, puoVedereListino } from "../../src/lib/permessi/listini";
import { permessiDi } from "../../src/lib/permessi/catalogo";

test("il marchio del listino: Solaris, Purafonte, il resto è P&C", () => {
  assert.equal(marchioListino("Solaris"), "SOLARIS");
  assert.equal(marchioListino("purafonte"), "PURAFONTE");
  assert.equal(marchioListino("P&C"), "PEC");
  assert.equal(marchioListino("Work & Services"), "PEC");
});

test("i ruoli di base vedono tutti i listini; con un profilo si limita per marchio", () => {
  const base = { ruolo: "COMMERCIALE" };
  for (const m of ["P&C", "Solaris", "Purafonte"]) assert.ok(puoVedereListino(base, m));
  const solo = { ruolo: "COMMERCIALE", profiloId: "x", permessi: ["prodotti", "listini.solaris"] };
  assert.ok(puoVedereListino(solo, "Solaris"));
  assert.ok(!puoVedereListino(solo, "P&C"));
  assert.ok(!puoVedereListino(solo, "Purafonte"));
  assert.ok(puoVedereListino({ ruolo: "AMMINISTRATORE" }, "Purafonte"));
});

test("profili salvati prima, con «prodotti» e nessun marchio, vedono tutto; senza «prodotti» nulla", () => {
  const vecchio = { ruolo: "COMMERCIALE", profiloId: "x", permessi: ["prodotti"] };
  for (const m of ["P&C", "Solaris", "Purafonte"]) assert.ok(puoVedereListino(vecchio, m));
  const senza = { ruolo: "COMMERCIALE", profiloId: "x", permessi: ["clienti"] };
  assert.ok(!permessiDi(senza).has("listini.solaris"));
});

test("marchi scelti per la persona: valgono per listini e cataloghi, l'amministratore non ha limiti", async () => {
  const { puoVedereCatalogo } = await import("../../src/lib/permessi/listini");
  const visconti = { ruolo: "COMMERCIALE", listiniMarchi: ["Solaris"] };
  assert.ok(puoVedereListino(visconti, "Solaris") && puoVedereCatalogo(visconti, "SOLARIS"));
  assert.ok(!puoVedereListino(visconti, "P&C") && !puoVedereCatalogo(visconti, "PEC"));
  assert.ok(!puoVedereListino(visconti, "Purafonte") && !puoVedereCatalogo(visconti, "PURAFONTE"));
  const tutti = { ruolo: "COMMERCIALE", listiniMarchi: [] as string[] };
  assert.ok(puoVedereListino(tutti, "Purafonte") && puoVedereCatalogo(tutti, "PEC"));
  const altro = { ruolo: "COMMERCIALE", listiniMarchi: ["Work & Services"] };
  assert.ok(puoVedereListino(altro, "P&C") && !puoVedereListino(altro, "Solaris"));
  assert.ok(puoVedereListino({ ruolo: "AMMINISTRATORE", listiniMarchi: ["Solaris"] }, "Purafonte"));
});
