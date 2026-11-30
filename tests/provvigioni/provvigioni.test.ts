import { test } from "node:test";
import assert from "node:assert/strict";
import {
  incassatoScadenza, riepilogoPagamenti, riepilogoProvvigione, importoProvvigione, contrattiDaFatture, sigleDi,
  corrisponde, filtra, totali, unisciDoppioni, type Contratto, type FatturaC, type ProgettoC,
} from "../../src/lib/provvigioni/calcoli";

const pag = (importo: number, residuo: number, stato = "APERTA", ultimo: Date | null = null) =>
  ({ id: Math.random().toString(36), descrizione: "Rata", importo, incassato: incassatoScadenza({ importo, residuo, stato }), residuo, scadenza: null, ultimoIncasso: ultimo, stato });

const contratto = (o: Partial<Contratto> = {}): Contratto => ({
  chiave: "C:1", origine: "CRM", numero: "C2026-001", data: new Date("2026-05-10"), clienteNome: "Rossi Mario", comune: "Rivoli",
  marchio: "P&C", descrizione: "Infissi in PVC", stato: "IN_CORSO", commercialeId: "u1", commercialeNome: "Marco Piccatti",
  imponibile: 10000, dovuto: 12200, fatture: [], pagamenti: [], provvigione: null, ...o,
});

test("incassato di una scadenza: annullate e sostituite non contano", () => {
  assert.equal(incassatoScadenza({ importo: 1000, residuo: 400, stato: "PARZIALE" }), 600);
  assert.equal(incassatoScadenza({ importo: 1000, residuo: 0, stato: "ANNULLATA" }), 0);
  assert.equal(incassatoScadenza({ importo: 1000, residuo: -5, stato: "PAGATA" }), 1000);
});

test("pagamenti del cliente: da incassare, in parte, pagato", () => {
  assert.equal(riepilogoPagamenti(contratto()).stato, "DA_INCASSARE");
  const parte = riepilogoPagamenti(contratto({ pagamenti: [pag(6100, 0, "PAGATA", new Date("2026-06-01")), pag(6100, 6100)] }));
  assert.equal(parte.stato, "PARZIALE");
  assert.equal(parte.incassato, 6100);
  assert.equal(parte.residuo, 6100);
  assert.equal(parte.quota, 0.5);
  assert.deepEqual(parte.ultimoIncasso, new Date("2026-06-01"));
  assert.equal(riepilogoPagamenti(contratto({ pagamenti: [pag(6100, 0, "PAGATA"), pag(6100, 0, "PAGATA")] })).stato, "PAGATO");
  assert.equal(riepilogoPagamenti(contratto({ dovuto: 0 })).stato, "SENZA_IMPORTI");
});

test("provvigione: da controllare finché la fatturazione non la inserisce", () => {
  const r = riepilogoProvvigione(contratto());
  assert.equal(r.stato, "DA_CONTROLLARE");
  assert.equal(r.importo, 0);
});

test("provvigione 80/20: l'80% matura al 50% pagato, il 20% a posa e saldo; si liquida anche in più volte", () => {
  assert.equal(importoProvvigione(10000, 8), 800);
  const prov = { id: "p", base: 10000, percentuale: 8, importo: 800, controllataIl: new Date(), liquidazioni: [] as { id: string; importo: number; data: Date }[] };
  const c = contratto({ provvigione: prov, pagamenti: [pag(6100, 0, "PAGATA"), pag(6100, 6100)] });
  // il cliente ha pagato esattamente il 50%: matura l'80% = 640
  let r = riepilogoProvvigione(c);
  assert.deepEqual([r.stato, r.maturata, r.daLiquidare, r.futura, r.accontoOk, r.saldoStato], ["DA_LIQUIDARE", 640, 640, 160, true, "NO"]);
  prov.liquidazioni.push({ id: "l1", importo: 640, data: new Date() });
  r = riepilogoProvvigione(c);
  assert.deepEqual([r.stato, r.liquidata, r.daLiquidare], ["IN_MATURAZIONE", 640, 0]);
  // il cliente salda tutto ma la pratica non è posata: il 20% non matura
  c.pagamenti = [pag(6100, 0, "PAGATA"), pag(6100, 0, "PAGATA")];
  r = riepilogoProvvigione(c);
  assert.deepEqual([r.stato, r.daLiquidare, r.saldoStato, r.note], ["IN_MATURAZIONE", 0, "NO", ["pratica non posata"]]);
  // posata: matura anche il 20%
  c.posatoIl = new Date("2026-10-30");
  r = riepilogoProvvigione(c);
  assert.deepEqual([r.stato, r.maturata, r.daLiquidare, r.saldoStato], ["DA_LIQUIDARE", 800, 160, "MATURATO"]);
  // pagamento parziale del 20%
  prov.liquidazioni.push({ id: "l2", importo: 100, data: new Date() });
  r = riepilogoProvvigione(c);
  assert.deepEqual([r.liquidata, r.daLiquidare, r.stato], [740, 60, "DA_LIQUIDARE"]);
  prov.liquidazioni.push({ id: "l3", importo: 60, data: new Date() });
  assert.equal(riepilogoProvvigione(c).stato, "LIQUIDATA");
});

test("provvigione 80/20: sotto il 50% non matura nulla", () => {
  const prov = { id: "p", base: 10000, percentuale: 8, importo: 800, controllataIl: new Date(), liquidazioni: [] };
  const r = riepilogoProvvigione(contratto({ provvigione: prov, pagamenti: [pag(6100, 3200, "PARZIALE"), pag(6100, 6100)] }));
  assert.deepEqual([r.maturata, r.accontoOk, r.note], [0, false, ["il cliente non ha pagato il 50%", "pratica non posata"]]);
});

test("provvigione 80/20: contratto BConsole senza posa nota, saldo «da verificare»", () => {
  const prov = { id: "p", base: 10000, percentuale: 6, importo: 600, controllataIl: new Date(), liquidazioni: [] };
  const r = riepilogoProvvigione(contratto({ origine: "BCONSOLE", provvigione: prov, pagamenti: [pag(12200, 0, "PAGATA")] }));
  assert.deepEqual([r.maturata, r.saldoStato], [480, "DA_VERIFICARE"]);
  assert.match(r.note[0], /da verificare/);
});

test("contratti BConsole: fatture raggruppate per progetto, note di credito tolgono", () => {
  const f = (o: Partial<FatturaC>): FatturaC => ({ id: Math.random().toString(36), numero: "1", data: new Date("2026-03-01"), clienteNome: "BIANCHI LUCA", imponibile: 1000, totale: 1220, tipoDocumento: "TD01", venditore: "MPI", progetto: null, brand: "P&C", descrizione: null, commessaId: null, ...o });
  const progetti = new Map<string, ProgettoC>([["758/26", { numero: "758/26", clienteNome: "Bianchi Luca", descrizione: "Pergola bioclimatica", tipologia: "P&C", stato: "In corso", totaleOfferto: 5000, creatoIl: new Date("2026-02-15") }]]);
  const out = contrattiDaFatture([
    f({ numero: "10", progetto: "758/26" }),
    f({ numero: "11", progetto: "758/26", data: new Date("2026-04-01") }),
    f({ numero: "12", progetto: "758/26", tipoDocumento: "TD04", imponibile: 100, totale: 122 }),
    f({ numero: "20" }),
    f({ numero: "30", commessaId: "c1" }),
  ], progetti);
  assert.equal(out.length, 2);
  const pr = out.find((c) => c.chiave === "BC:758/26")!;
  assert.deepEqual([pr.clienteNome, pr.descrizione, pr.dovuto, pr.imponibile, pr.fatture.length, pr.venditore], ["Bianchi Luca", "Pergola bioclimatica", 2318, 5000, 3, "MPI"]);
  assert.equal(out.find((c) => c.chiave.startsWith("FV:"))!.numero, "Fatt. 20");
});

test("sigle BConsole dell'utente", () => {
  const sigle = { MPI: "mpiccatti", UPE: "uperottino" }, nomi = { mpiccatti: "Marco Piccatti", uperottino: "Ugo Perottino" };
  assert.deepEqual(sigleDi({ username: "mpiccatti", nome: "Marco" }, sigle, nomi), ["MPI"]);
  assert.deepEqual(sigleDi({ username: "ugo", nome: "Ugo Perottino" }, sigle, nomi), ["UPE"]);
  assert.deepEqual(sigleDi({ username: "x", nome: "Nessuno" }, sigle, nomi), []);
  // nome più corto o rovesciato (Visconti: in BConsole «Gian Paolo Visconti», nel CRM magari «Paolo Visconti»)
  const s2 = { GVI: "vpaolo" }, n2 = { vpaolo: "Gian Paolo Visconti" };
  assert.deepEqual(sigleDi({ username: "pvisconti", nome: "Paolo Visconti" }, s2, n2), ["GVI"]);
  assert.deepEqual(sigleDi({ username: "gp", nome: "VISCONTI GIAN PAOLO" }, s2, n2), ["GVI"]);
  assert.deepEqual(sigleDi({ username: "p", nome: "Paolo Rossi" }, s2, n2), []);
  assert.deepEqual(sigleDi({ username: "v", nome: "Visconti" }, s2, n2), []);
});

test("ricerca libera: tutte le parole, senza accenti, anche numeri di fattura e anno", () => {
  const c = contratto({ fatture: ["152/2026"], comune: "Cumianà" });
  assert.ok(corrisponde(c, "rossi marco"));
  assert.ok(corrisponde(c, "CUMIANA"));
  assert.ok(corrisponde(c, "152/2026"));
  assert.ok(corrisponde(c, "pvc 2026"));
  assert.ok(!corrisponde(c, "rossi torino"));
});

test("filtri e totali", () => {
  const prov = { id: "p", base: 10000, percentuale: 5, importo: 500, controllataIl: new Date(), liquidazioni: [] };
  const lista = [
    contratto({ chiave: "a", pagamenti: [pag(12200, 0, "PAGATA")], provvigione: prov }),
    contratto({ chiave: "b", data: new Date("2025-05-01"), imponibile: 2000, dovuto: 2440 }),
  ];
  assert.equal(filtra(lista, { anno: "2025" }).length, 1);
  assert.equal(filtra(lista, { pagamento: "PAGATO" })[0].chiave, "a");
  assert.equal(filtra(lista, { provvigione: "DA_CONTROLLARE" })[0].chiave, "b");
  const t = totali(lista);
  assert.deepEqual([t.contratti, t.venduto, t.incassato, t.daIncassare, t.provvigioni, t.daLiquidare, t.daControllare], [2, 12000, 12200, 2440, 500, 400, 1]);
});


const contr = (x: Partial<Contratto>): Contratto => ({
  chiave: "C:1", origine: "CRM", numero: "C2026-011", data: new Date("2026-11-09T12:00:00Z"), clienteNome: "Dushku Enkeleda", commercialeId: "u1", commercialeNome: "Roberto",
  imponibile: 8496.36, dovuto: 9346, fatture: [], pagamenti: [], provvigione: null, ...x,
});

test("stessa pratica in ONE e in BConsole: una riga sola, il pagamento si conta una volta", () => {
  const crm = contr({ pagamenti: [pag(4673, 0, "PAGATA"), pag(4673, 4673)] });
  const bc = contr({ chiave: "BC:773/26", origine: "BCONSOLE", numero: "773/26", clienteNome: "DUSHKU ENKELEDA", data: new Date("2026-11-10T12:00:00Z"), imponibile: 10621.03, dovuto: 4673, fatture: ["553/FE/2026"], pagamenti: [pag(4673, 0, "PAGATA")] });
  const r = unisciDoppioni([crm], [bc]);
  assert.equal(r.length, 1);
  assert.equal(r[0].chiave, "C:1");
  assert.deepEqual(r[0].fatture, ["553/FE/2026"]);
  assert.deepEqual(r[0].ancheInBConsole, [{ numero: "773/26", imponibile: 10621.03 }]);
  const t = riepilogoPagamenti(r[0]);
  assert.equal(t.incassato, 4673); // non 9346: l'acconto non è contato due volte
  assert.equal(r[0].imponibile, 8496.36); // resta quello della pratica di ONE
});

test("pagata solo in BConsole: la rata del CRM risulta pagata; le rate che esistono solo in BConsole si aggiungono", () => {
  const crm = contr({ pagamenti: [pag(3854.35, 3854.35), pag(3854.35, 3854.35)] });
  const bc = contr({ chiave: "BC:770/26", origine: "BCONSOLE", numero: "770/26", clienteNome: "DI BENEDETTO ALESSANDRO", data: new Date("2026-11-09T12:00:00Z"), pagamenti: [pag(3854, 0, "PAGATA"), pag(500, 500)] });
  const r = unisciDoppioni([{ ...crm, clienteNome: "Alessandro Di Benedetto" }], [bc]);
  assert.equal(r.length, 1);
  assert.equal(r[0].pagamenti.length, 3);
  assert.equal(r[0].pagamenti[0].residuo, 0); assert.equal(r[0].pagamenti[0].stato, "PAGATA");
});

test("contratti diversi dello stesso cliente o di clienti diversi non si fondono", () => {
  const crm = contr({ pagamenti: [pag(4673, 0, "PAGATA")] });
  const altroCliente = contr({ chiave: "BC:1", origine: "BCONSOLE", clienteNome: "ROSSI MARIO", pagamenti: [pag(4673, 0, "PAGATA")] });
  const troppoDopo = contr({ chiave: "BC:2", origine: "BCONSOLE", data: new Date("2027-06-01T12:00:00Z"), pagamenti: [pag(4673, 0, "PAGATA")] });
  const altroImporto = contr({ chiave: "BC:3", origine: "BCONSOLE", pagamenti: [pag(1200, 0, "PAGATA")] });
  const r = unisciDoppioni([crm], [altroCliente, troppoDopo, altroImporto]);
  assert.equal(r.length, 4);
});

test("rata di ONE spezzata in due rate nella fattura di BConsole: contata una volta", () => {
  const crm = contr({ pagamenti: [pag(4673, 0, "PAGATA"), pag(4673, 4673)] });
  const bc = contr({ chiave: "BC:773/26", origine: "BCONSOLE", numero: "773/26", data: new Date("2026-11-10T12:00:00Z"), imponibile: 10621.03, pagamenti: [pag(4251.66, 0, "PAGATA"), pag(421.34, 0, "PAGATA")] });
  const r = unisciDoppioni([crm], [bc]);
  assert.equal(r.length, 1);
  assert.equal(r[0].pagamenti.length, 2);
  assert.equal(riepilogoPagamenti(r[0]).incassato, 4673);
});

test("fattura di BConsole senza rate, stesso cliente e stesso giorno: unita alla pratica di ONE", () => {
  const crm = contr({ pagamenti: [pag(2457.34, 2457.34), pag(2457.35, 2457.35)] });
  const bc = contr({ chiave: "BC:778/26", origine: "BCONSOLE", numero: "778/26", data: new Date("2026-11-09T12:00:00Z"), pagamenti: [] });
  const r = unisciDoppioni([crm], [bc]);
  assert.equal(r.length, 1);
  assert.equal(r[0].pagamenti.length, 2);
  const lontano = contr({ chiave: "BC:9", origine: "BCONSOLE", data: new Date("2026-12-20T12:00:00Z"), pagamenti: [] });
  assert.equal(unisciDoppioni([crm], [lontano]).length, 2);
});
