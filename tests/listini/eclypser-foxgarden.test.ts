import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import griglie from "../../prisma/seed-data/eclypser_foxgarden_prodotti.json";
import { aVendita, SCONTO_ACQUISTO_ECLYPSER_FOXGARDEN, VERSIONI, COLORI_TESSUTO, optionalEclypserFoxGarden, coloriTessutoEclypserFoxGarden, listiniEclypserFoxGarden, DESCRIZIONE_CLIENTE_ECLYPSER, DESCRIZIONE_CLIENTE_FOXGARDEN } from "../../src/lib/listini/eclypser-foxgarden";
import { unitaMisura, listinoDiTipologia, sottogruppoDiTipologia, assiSelezioneRullo, slugTessutoRullo, labelBreveTipologia } from "../../src/lib/prodotti";
import { schedaCliente } from "../../src/lib/preventivi/scheda-cliente";

const FORNITORI = /dfm|sharknet|stealth|korus|win ?box/i;

test("ogni versione ha la sua griglia in cm, prezzi positivi e senza doppioni", () => {
  const visti = new Set<string>();
  for (const v of VERSIONI) {
    const celle = griglie.filter((c) => c.tipologia === v.tipologia);
    assert.ok(celle.length >= 21, v.tipologia);
    for (const c of celle) {
      assert.ok(c.prezzoBase > 0 && c.larghezzaMm < 400 && c.altezzaMm < 400, JSON.stringify(c));
      const k = `${c.tipologia}|${c.larghezzaMm}|${c.altezzaMm}`;
      assert.ok(!visti.has(k), k); visti.add(k);
    }
    assert.equal(unitaMisura(v.tipologia), "cm");
  }
  assert.equal(griglie.length, 3385);
  assert.ok(griglie.every((c) => VERSIONI.some((v) => v.tipologia === c.tipologia)));
});

test("prezzi a campione dal listino 2026 e minimo fatturabile", () => {
  const p = (t: string, l: number, h: number) => griglie.find((c) => c.tipologia === t && c.larghezzaMm === l && c.altezzaMm === h)?.prezzoBase;
  const min = (t: string) => Math.min(...griglie.filter((c) => c.tipologia === t).map((c) => c.prezzoBase));
  for (const v of VERSIONI) {
    const celle = griglie.filter((c) => c.tipologia === v.tipologia);
    const piccola = celle.reduce((a, c) => (c.larghezzaMm <= a.larghezzaMm && c.altezzaMm <= a.altezzaMm ? c : a));
    assert.equal(piccola.prezzoBase, min(v.tipologia), v.tipologia);
  }
  assert.ok(p("ECLYPSER_VERTICALE_BLACKOUT", 17, 17));
  assert.ok(p("FOXGARDEN_MOTORIZZATA_OSCURANTE", 150, 270));
  assert.equal(p("FOXGARDEN_MOTORIZZATA_NOTTEGIORNO_OSCURANTE", 150, 270), undefined);
});

test("in TENDE INTERNE: sottogruppo, due tendine, etichetta e campionario colori", () => {
  for (const v of VERSIONI) {
    const t = v.tipologia;
    assert.match(sottogruppoDiTipologia(t) ?? "", t.startsWith("ECLYPSER_") ? /^Eclypser/ : /^Fox Garden/);
    const a = assiSelezioneRullo(t)!;
    assert.ok(a.tessuto.label && a.variante?.label, t);
    assert.ok(labelBreveTipologia(t).includes(a.variante!.label), t);
    const slug = slugTessutoRullo(t)!;
    assert.ok(COLORI_TESSUTO[slug as keyof typeof COLORI_TESSUTO].length > 0, t);
    const colori = coloriTessutoEclypserFoxGarden().filter((o) => o.categoria === `Colore - ${slug}`);
    assert.ok(colori.length > 0 && colori.every((o) => listiniEclypserFoxGarden(t).includes(o.listino)), t);
    assert.ok(listiniEclypserFoxGarden(t).includes(listinoDiTipologia(t)!), t);
  }
});

test("optional al posto giusto: ignifugo solo sugli oscuranti, rete e profilo di riscontro solo dove servono", () => {
  const di = (t: string) => optionalEclypserFoxGarden().filter((o) => listiniEclypserFoxGarden(t).includes(o.listino));
  const nomi = (t: string) => di(t).map((o) => `${o.categoria}|${o.nome}`).join("\n");
  assert.match(nomi("ECLYPSER_VERTICALE_BLACKOUT"), /Flame Retardant/);
  assert.doesNotMatch(nomi("ECLYPSER_VERTICALE_BLACKOUT"), /Poliscreen/);
  assert.match(nomi("ECLYPSER_VERTICALE_FILTRANTE"), /Poliscreen/);
  assert.doesNotMatch(nomi("ECLYPSER_VERTICALE_FILTRANTE"), /Flame/);
  assert.match(nomi("FOXGARDEN_MANUALE_FILTRANTE"), /Colore rete/);
  assert.doesNotMatch(nomi("FOXGARDEN_MANUALE_OSCURANTE"), /Colore rete/);
  assert.match(nomi("FOXGARDEN_MANUALE_OSCURANTE"), /Profilo di riscontro/);
  assert.doesNotMatch(nomi("FOXGARDEN_MOTORIZZATA_OSCURANTE"), /Profilo di riscontro|Asta/);
  assert.match(nomi("FOXGARDEN_MOTORIZZATA_OSCURANTE"), /Radiocomando monocanale/);
  assert.equal(di("ECLYPSER_LATERALE_FILTRANTE").find((o) => o.nome === "Asta da 120 cm")?.valore, 65.8);
  assert.equal(di("ECLYPSER_VERTICALE_BLACKOUT").find((o) => o.nome.startsWith("Fuori cartella"))?.valore, 403.52);
  assert.ok(Math.abs(aVendita(100) * (1 - SCONTO_ACQUISTO_ECLYPSER_FOXGARDEN / 100) - 100) < 0.01);
  const chiavi = optionalEclypserFoxGarden().map((o) => `${o.listino}|${o.categoria}|${o.nome}`);
  assert.equal(new Set(chiavi).size, chiavi.length);
});

test("schede tecniche P&C, mai il nome del fornitore", () => {
  const e = schedaCliente("ECLYPSER_LATERALE_BLACKOUT")!, f = schedaCliente("FOXGARDEN_MOTORIZZATA_OSCURANTE")!;
  assert.equal(e.chiave, "ECLYPSER"); assert.equal(f.chiave, "FOXGARDEN");
  const root = new URL("../../public", import.meta.url).pathname;
  for (const s of [e, f]) { assert.equal(s.pagine.length, 2); for (const x of [s.pdf, ...s.pagine]) assert.ok(fs.existsSync(root + x), x); }
  const testi = [DESCRIZIONE_CLIENTE_ECLYPSER, DESCRIZIONE_CLIENTE_FOXGARDEN, ...VERSIONI.map((v) => v.descrizione), ...optionalEclypserFoxGarden().map((o) => `${o.nome} ${o.note ?? ""}`)];
  for (const t of testi) assert.doesNotMatch(t, FORNITORI, t);
});
