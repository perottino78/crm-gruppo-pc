import { test } from "node:test";
import assert from "node:assert/strict";
import { arriviPerPeriodo, haAvutoAppuntamento, intervallo, perCanale, periodoValido, statoLead, type LeadRiga } from "../../src/lib/marketing/lead-report";

const L = (creatoIl: string, canale: string, fase = "NUOVO", extra: Partial<LeadRiga> = {}): LeadRiga =>
  ({ creatoIl: new Date(creatoIl), canale, fase, appuntamentoIl: null, richiamoIl: null, scadenzaAzione: null, ...extra });
const ADESSO = new Date("2026-12-16T10:00:00Z"); // mercoledì 16 dicembre 2026, ora di Roma 11:00

test("stato del lead: uno solo per lead", () => {
  assert.equal(statoLead("NUOVO"), "DA_LAVORARE");
  assert.equal(statoLead("NON_RISPONDE"), "DA_LAVORARE");
  assert.equal(statoLead("DA_RICHIAMARE"), "DA_RICONTATTARE");
  assert.equal(statoLead("RECUPERO"), "DA_RICONTATTARE");
  assert.equal(statoLead("APPUNTAMENTO_ANNULLATO"), "DA_RICONTATTARE");
  assert.equal(statoLead("APPUNTAMENTO_CASA"), "APPUNTAMENTO");
  assert.equal(statoLead("APPUNTAMENTO_TELEFONICO"), "APPUNTAMENTO");
  assert.equal(statoLead("APPUNTAMENTO_SVOLTO"), "SVOLTO");
  assert.equal(statoLead("NON_INTERESSATO"), "NON_INTERESSATO");
  assert.equal(statoLead("FUORI_REGIONE"), "FUORI_REGIONE");
});

test("ha avuto un appuntamento: fissato, svolto o poi annullato", () => {
  assert.equal(haAvutoAppuntamento({ fase: "APPUNTAMENTO_CASA", appuntamentoIl: null }), true);
  assert.equal(haAvutoAppuntamento({ fase: "APPUNTAMENTO_SVOLTO", appuntamentoIl: null }), true);
  assert.equal(haAvutoAppuntamento({ fase: "APPUNTAMENTO_ANNULLATO", appuntamentoIl: null }), true);
  assert.equal(haAvutoAppuntamento({ fase: "DA_RICHIAMARE", appuntamentoIl: new Date() }), true);
  assert.equal(haAvutoAppuntamento({ fase: "NON_INTERESSATO", appuntamentoIl: null }), false);
});

test("arrivi per giorno, settimana e mese (giorni di Roma, anche vuoti)", () => {
  const lead = [
    L("2026-12-16T09:00:00Z", "FACEBOOK"), L("2026-12-16T20:00:00Z", "INSTAGRAM"), L("2026-12-15T10:00:00Z", "FACEBOOK"),
    L("2026-12-09T10:00:00Z", "QUOTALO"), L("2026-11-20T10:00:00Z", "FACEBOOK"),
    // 23:30 UTC del 15 = 00:30 del 16 a Roma
    L("2026-12-15T23:30:00Z", "FACEBOOK"),
  ];
  const g = arriviPerPeriodo(lead, "giorno", 3, ADESSO);
  assert.deepEqual(g.map((r) => r.totale), [3, 1, 0]);
  assert.deepEqual(g.slice(0, 2).map((r) => r.etichetta), ["Oggi", "Ieri"]);
  assert.equal(g[0].perCanale.FACEBOOK, 2);
  assert.equal(g[0].perCanale.INSTAGRAM, 1);
  const s = arriviPerPeriodo(lead, "settimana", 3, ADESSO);
  assert.equal(s[0].totale, 4); // lun 14 – oggi
  assert.equal(s[1].totale, 1); // lun 7 – dom 13 (QUOTALO)
  assert.match(s[0].etichetta, /^Questa settimana/);
  const m = arriviPerPeriodo(lead, "mese", 2, ADESSO);
  assert.deepEqual(m.map((r) => r.totale), [5, 1]);
  assert.equal(m[0].chiave, "2026-12-01");
  assert.equal(m[1].chiave, "2026-11-01");
});

test("periodi da scegliere", () => {
  assert.deepEqual(intervallo("oggi", ADESSO), { dal: "2026-12-16", al: "2026-12-17" });
  assert.deepEqual(intervallo("ieri", ADESSO), { dal: "2026-12-15", al: "2026-12-16" });
  assert.deepEqual(intervallo("7", ADESSO), { dal: "2026-12-10", al: "2026-12-17" });
  assert.deepEqual(intervallo("settimana", ADESSO), { dal: "2026-12-14", al: "2026-12-17" });
  assert.deepEqual(intervallo("mese", ADESSO), { dal: "2026-12-01", al: "2026-12-17" });
  assert.deepEqual(intervallo("mese-scorso", ADESSO), { dal: "2026-11-01", al: "2026-12-01" });
  assert.deepEqual(intervallo("30", ADESSO), { dal: "2026-11-17", al: "2026-12-17" });
  assert.equal(periodoValido("boh"), "30");
  assert.equal(periodoValido("oggi"), "oggi");
});

test("a che punto sono i lead di ogni canale", () => {
  const futuro = new Date("2026-12-20T10:00:00Z"), passato = new Date("2026-12-10T10:00:00Z");
  const lead = [
    L("2026-12-10T10:00:00Z", "FACEBOOK", "NUOVO"),
    L("2026-12-10T10:00:00Z", "FACEBOOK", "APPUNTAMENTO_CASA", { appuntamentoIl: futuro }),
    L("2026-12-11T10:00:00Z", "FACEBOOK", "DA_RICHIAMARE", { richiamoIl: passato }),
    L("2026-12-11T10:00:00Z", "FACEBOOK", "DA_RICHIAMARE", { richiamoIl: futuro }),
    L("2026-12-12T10:00:00Z", "QUOTALO", "NON_INTERESSATO"),
    L("2026-12-12T10:00:00Z", "QUOTALO", "APPUNTAMENTO_SVOLTO"),
    L("2026-10-01T10:00:00Z", "QUOTALO", "NUOVO"), // fuori periodo
  ];
  const { righe, totale } = perCanale(lead, "2026-12-01", "2026-12-17", ADESSO);
  assert.equal(totale.arrivati, 6);
  const fb = righe.find((r) => r.canale === "FACEBOOK")!;
  assert.equal(righe[0].canale, "FACEBOOK");
  assert.deepEqual([fb.arrivati, fb.perStato.DA_LAVORARE, fb.perStato.APPUNTAMENTO, fb.perStato.DA_RICONTATTARE], [4, 1, 1, 2]);
  assert.equal(fb.appuntamentiFuturi, 1);
  assert.equal(fb.richiamiScaduti, 1);
  assert.equal(fb.conAppuntamento, 1); // solo quello con l'appuntamento fissato
});
