import test from "node:test";
import assert from "node:assert/strict";
import { piuMesi, scadenzaFiltri, calendarioAvvisi, avvisiDovuti, giorniAlla, mailClienteFiltri, testoUfficioFiltri, urgenzaFiltri, TITOLO_TASK_FILTRI } from "../../src/lib/purafonte/filtri";

const niente = { cliente1: false, cliente2: false, cliente3: false, ufficio: false };

test("mesi: il 31 gennaio più un mese è fine febbraio, un anno dopo è lo stesso giorno", () => {
  assert.equal(piuMesi("2026-01-31", 1), "2026-02-28");
  assert.equal(piuMesi("2028-01-31", 1), "2028-02-29");
  assert.equal(piuMesi("2026-03-31", -1), "2026-02-28");
  assert.equal(piuMesi("2026-12-05", 1), "2027-01-05");
  assert.equal(piuMesi("2026-12-05", 12), "2027-12-05");
  assert.equal(scadenzaFiltri("2026-12-05"), "2027-12-05");
  assert.equal(scadenzaFiltri("2026-12-05", 6), "2027-06-05");
});

test("calendario degli avvisi: cliente a un mese, 15 giorni e scadenza; ufficio a un mese (con la prima email)", () => {
  assert.deepEqual(calendarioAvvisi("2027-12-05"), { cliente1: "2027-11-05", cliente2: "2027-11-20", cliente3: "2027-12-05", ufficio: "2027-11-05" });
  assert.deepEqual(calendarioAvvisi("2027-03-10"), { cliente1: "2027-02-10", cliente2: "2027-02-23", cliente3: "2027-03-10", ufficio: "2027-02-10" });
});

test("giorno per giorno: prima niente, poi un avviso alla volta", () => {
  const s = "2027-12-05";
  assert.deepEqual(avvisiDovuti(s, "2027-11-04", niente), { cliente: null, saltati: [], ufficio: false });
  assert.deepEqual(avvisiDovuti(s, "2027-11-05", niente), { cliente: 1, saltati: [], ufficio: true });
  assert.deepEqual(avvisiDovuti(s, "2027-11-19", { ...niente, cliente1: true, ufficio: true }), { cliente: null, saltati: [], ufficio: false });
  assert.deepEqual(avvisiDovuti(s, "2027-11-20", { ...niente, cliente1: true, ufficio: true }), { cliente: 2, saltati: [], ufficio: false });
  assert.deepEqual(avvisiDovuti(s, "2027-11-21", { cliente1: true, cliente2: true, cliente3: false, ufficio: true }), { cliente: null, saltati: [], ufficio: false });
  assert.deepEqual(avvisiDovuti(s, "2027-12-05", { cliente1: true, cliente2: true, cliente3: false, ufficio: true }), { cliente: 3, saltati: [], ufficio: false });
  assert.deepEqual(avvisiDovuti(s, "2027-12-06", { cliente1: true, cliente2: true, cliente3: true, ufficio: true }), { cliente: null, saltati: [], ufficio: false });
});

test("ciclo nato tardi o controllo fermo: parte solo l'ultimo avviso dovuto, gli altri si saltano", () => {
  const s = "2027-12-05";
  assert.deepEqual(avvisiDovuti(s, "2027-11-25", niente), { cliente: 2, saltati: [1], ufficio: true });
  assert.deepEqual(avvisiDovuti(s, "2027-12-20", niente), { cliente: 3, saltati: [1, 2], ufficio: true });
});

test("giorni alla scadenza e urgenza", () => {
  assert.equal(giorniAlla("2027-12-05", "2027-11-20"), 15);
  assert.equal(giorniAlla("2027-12-05", "2027-12-07"), -2);
  assert.equal(urgenzaFiltri("2027-12-05", "2027-12-07"), "SCADUTO");
  assert.equal(urgenzaFiltri("2027-12-05", "2027-11-20"), "DA_FISSARE");
  assert.equal(urgenzaFiltri("2027-12-05", "2027-11-01"), "IN_ARRIVO");
  assert.equal(urgenzaFiltri("2027-12-05", "2027-06-01"), "LONTANO");
});

test("email al cliente: tre testi con la data e il numero dell'ufficio", () => {
  const base = { cliente: "Mario Rossi", scadenza: "2027-12-05" };
  const a = mailClienteFiltri({ ...base, numeroAvviso: 1 });
  const b = mailClienteFiltri({ ...base, numeroAvviso: 2 });
  const c = mailClienteFiltri({ ...base, numeroAvviso: 3 });
  for (const m of [a, b, c]) {
    assert.match(m.testo, /Gentile Mario Rossi/);
    assert.match(m.testo, /5 dicembre 2027/);
    assert.match(m.testo, /011 016 3002/);
    assert.match(m.testo, /393 138 8207/);
    assert.match(m.testo, /info@purafonte\.com/);
    assert.match(m.testo, /Purafonte/);
  }
  assert.match(a.oggetto, /è ora di cambiare i filtri/);
  assert.match(a.testo, /tra circa un mese/);
  assert.match(b.oggetto, /15 giorni/);
  assert.match(c.oggetto, /oggi scade/);
  assert.equal(new Set([a.oggetto, b.oggetto, c.oggetto]).size, 3);
});

test("avviso interno: titolo con il cliente e la data, contatti, link", () => {
  const t = testoUfficioFiltri({ cliente: "Mario Rossi", pratica: "C2026-012", scadenza: "2027-12-05", telefono: "333 1112233", email: null, link: "https://x/assistenza/filtri" });
  assert.ok(t.titolo.startsWith(TITOLO_TASK_FILTRI));
  assert.match(t.titolo, /Mario Rossi/);
  assert.match(t.testo, /333 1112233/);
  assert.match(t.testo, /email mancante/);
  assert.match(t.testo, /https:\/\/x\/assistenza\/filtri/);
});

test("mail della pratica Purafonte: firma con contatti e info@purafonte", async () => {
  const { mailPosaCompletata, mailPosaParziale } = await import("../../src/lib/pratica/mail-cliente");
  const d = { cliente: "Mario Rossi", numero: "C2026-001", commerciale: "Bruno", telefono: "333", purafonte: true };
  for (const m of [mailPosaCompletata(d), mailPosaParziale(d)]) {
    assert.match(m.testo, /Purafonte\nTel\. 011 016 3002 · Cell\. 393 138 8207\ninfo@purafonte\.com · https:\/\/www\.purafonte\.com/);
    assert.doesNotMatch(m.testo, /Gruppo P&C/);
  }
  assert.match(mailPosaCompletata({ ...d, purafonte: false }).testo, /Gruppo P&C/);
});

test("eTestoPurafonte riconosce i lavori di depurazione", async () => {
  const { eTestoPurafonte } = await import("../../src/lib/purafonte/filtri");
  assert.equal(eTestoPurafonte("Depuratore casa Rif.prev. n.851/2026;"), true);
  assert.equal(eTestoPurafonte("Addolcitore + osmosi"), true);
  assert.equal(eTestoPurafonte("Serramenti PVC"), false);
  assert.equal(eTestoPurafonte(null), false);
});

test("scadenza di un anno dopo una fine lavori passata (esempio importato da BConsole)", async () => {
  const { scadenzaFiltri } = await import("../../src/lib/purafonte/filtri");
  assert.equal(scadenzaFiltri("2026-08-31"), "2027-08-31");
  assert.equal(scadenzaFiltri("2026-07-10"), "2027-07-10");
});
