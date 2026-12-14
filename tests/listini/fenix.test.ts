import { test } from "node:test";
import assert from "node:assert/strict";
import prodotti from "../../prisma/seed-data/fenix_prodotti.json";
import { TIPOLOGIE_FENIX, listiniFenix, optionalFenix, labelFenix, eFenix, triploVetroFenix, descrizioneFenix } from "../../src/lib/listini/fenix";
import { sottogruppoDiTipologia, labelBreveTipologia, listinoDiTipologia, unitaMisura, assiSelezioneZenith } from "../../src/lib/prodotti";

type P = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const righe = prodotti as P[];
const prezzo = (t: string, L: number, H: number) => righe.find((p) => p.tipologia === t && p.larghezzaMm === L && p.altezzaMm === H)?.prezzoBase;

test("griglie come nei listini Fenix (zona F doppio vetro UKW 1.2, triplo vetro UKW 1.0)", () => {
  assert.equal(prezzo("FENIX_F1A", 800, 1200), 1113.6);
  assert.equal(prezzo("FENIXTV_F1A", 800, 1200), 998.4);
  assert.equal(prezzo("FENIX_FF", 700, 700), 640.9);
  assert.equal(prezzo("FENIXTV_PF3A_SOGLIA", 1200, 1500), 2969.2);
  assert.equal(prezzo("FENIX_BILICO", 700, 800), 3062.4);
  assert.equal(prezzo("FENIX_TRASLANTE", 1200, 1500), 4268.8);
  assert.equal(prezzo("FENIX_TRASLANTE_RIP", 1200, 1500), 4611);
  assert.equal(prezzo("FENIX_PF1A_SOGLIA", 500, 1500), 1476.1); // seconda tabella della portafinestra 1 anta = soglia ribassata
  assert.equal(prezzo("FENIX_PF1A", 500, 1500), 1339.8);
  assert.equal(prezzo("FENIX_PF2A", 500, 1500), undefined); // la 2 ante parte da 700
});

test("refuso del file triplo vetro: F2A oltre 1700 mm ricalcolata dalla base del file K (coefficienti 2,6 e 2,9)", () => {
  assert.equal(prezzo("FENIXTV_F2A", 1600, 500), 1326);
  assert.equal(prezzo("FENIXTV_F2A", 1700, 500), 1352); // nel file era 998, più basso di 1600 mm
  // il triplo vetro è sempre la stessa base del doppio vetro × 2,6/2,9 (dove entrambi i file hanno un prezzo vero)
  let confrontati = 0;
  for (const p of righe.filter((x) => x.tipologia.startsWith("FENIX_"))) {
    const tv = prezzo(p.tipologia.replace("FENIX_", "FENIXTV_"), p.larghezzaMm, p.altezzaMm);
    if (tv === undefined || Math.abs(tv / p.prezzoBase - 2.6 / 2.9) > 0.002) continue;
    confrontati++;
  }
  assert.ok(confrontati > 2900, String(confrontati));
});

test("28 tipologie con griglia, etichetta, sottogruppo per zona climatica e due tendine", () => {
  assert.equal(Object.keys(TIPOLOGIE_FENIX).length, 28);
  for (const t of Object.keys(TIPOLOGIE_FENIX)) {
    assert.ok(righe.filter((p) => p.tipologia === t).length >= 80, t);
    assert.equal(sottogruppoDiTipologia(t), triploVetroFenix(t) ? "PVC — Fenix — zona climatica F · triplo vetro (Uw 1,0)" : "PVC — Fenix — zona climatica E · doppio vetro (Uw 1,2)");
    assert.equal(labelBreveTipologia(t), labelFenix(t));
    assert.equal(listinoDiTipologia(t), "FENIX");
    assert.equal(unitaMisura(t), "mm");
    const assi = assiSelezioneZenith(t);
    assert.ok(assi, t);
    assert.equal(assi!.categoria.valore, TIPOLOGIE_FENIX[t].portafinestra ? "PORTEFINESTRE" : "FINESTRE");
  }
  assert.equal(labelFenix("FENIXTV_F2A"), "Fenix triplo vetro — Finestra 2 ante");
  assert.equal(labelFenix("FENIX_TRASLANTE_RIP"), "Fenix — Traslante con anta fissa laterale ripartita");
  assert.ok(!eFenix("OPTIMA_F1A"));
  assert.ok(eFenix("FENIX_F1A") && eFenix("FENIXTV_F1A") && !eFenix("FENIXTVX"));
  assert.equal(new Set(righe.map((p) => `${p.tipologia}|${p.larghezzaMm}|${p.altezzaMm}`)).size, righe.length);
  assert.ok(descrizioneFenix("FENIX_F1A").includes("garanzia 20 anni") && descrizioneFenix("FENIXTV_F1A").includes("garanzia 15 anni"));
});

test("optional come Optima e Plasma 30, colori con le regole dei due fogli Fenix", () => {
  const opt = optionalFenix();
  const visibili = (t: string) => opt.filter((o) => listiniFenix(t).includes(o.listino));
  const k = visibili("FENIX_F1A");
  assert.equal(k.find((o) => o.categoria === "Colore esterno" && o.nome.startsWith("Altri colori"))?.valore, 35);
  assert.equal(k.find((o) => o.categoria === "Colore interno" && o.nome.startsWith("Altri colori"))?.valore, 0);
  assert.equal(k.find((o) => o.categoria === "Colore esterno" && o.nome === "Avorio massa")?.valore, 0);
  assert.ok(!k.some((o) => o.listino === "FENIX_TV"));
  const tv = visibili("FENIXTV_PF2A");
  assert.equal(tv.find((o) => o.categoria === "Colore esterno" && o.nome.startsWith("Altri colori"))?.valore, 35);
  assert.equal(tv.find((o) => o.categoria === "Colore interno" && o.nome.startsWith("Altro colore con esterno bianco"))?.valore, 35);
  assert.ok(!tv.some((o) => o.listino === "FENIX_K"));
  // vetri al m² (12/12/2026): satinato 33.1/18/33.1 sul doppio vetro finestra, al m² di vetro; wasistas con il motore
  assert.equal(k.find((o) => o.nome.startsWith("Satinato 33.1/18/33.1"))?.unita, "m² vetro");
  assert.ok(tv.some((o) => o.nome.startsWith("Triplo vetro 4/15/4/15/33.1 lastra centrale satinata")));
  assert.ok(!k.some((o) => o.nome.startsWith("Motore per wasistas")));
  assert.ok(visibili("FENIX_W").some((o) => o.nome.startsWith("Motore per wasistas")));
  assert.ok(k.some((o) => o.nome.startsWith("Vetro di serie 4/18/33.1") && o.valore === 0));
  assert.ok(k.some((o) => o.nome.startsWith("Pratica ENEA")));
  // nessuna voce doppia nello stesso listino
  assert.equal(new Set(opt.map((o) => `${o.listino}|${o.categoria}|${o.nome}`)).size, opt.length);
});

test("scheda tecnica Fenix: una per zona climatica, 9 pagine in offerta, PDF intero nel link", async () => {
  const { schedaCliente, schedeDaAllegare } = await import("../../src/lib/preventivi/scheda-cliente");
  const fs = await import("node:fs");
  const k = schedaCliente("FENIX_F2A"), tv = schedaCliente("FENIXTV_PF1A");
  assert.ok(k && tv);
  assert.equal(k!.chiave, "FENIX");
  assert.equal(tv!.chiave, "FENIXTV");
  assert.ok(k!.descrizione.includes("PVC-alluminio") && tv!.descrizione.includes("triplo vetro"));
  for (const s of [k!, tv!]) {
    assert.equal(s.pagine.length, 9);
    for (const f of [s.pdf, ...s.pagine]) assert.ok(fs.existsSync(`public${f}`), f);
  }
  // due righe della stessa zona = una scheda sola; zone diverse = due schede
  assert.equal(schedeDaAllegare([{ tipologia: "FENIX_F1A", allegaScheda: true }, { tipologia: "FENIX_PF2A", allegaScheda: true }]).length, 1);
  assert.equal(schedeDaAllegare([{ tipologia: "FENIX_F1A", allegaScheda: true }, { tipologia: "FENIXTV_F1A", allegaScheda: true }]).length, 2);
  assert.equal(schedaCliente("PLASMA30_F1A")!.chiave, "PLASMA30");
});
