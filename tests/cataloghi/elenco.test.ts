import test from "node:test";
import assert from "node:assert/strict";
import { elencoCataloghi, CATALOGHI_COMPLETI, CATALOGHI_MARCHI, MARCHI, GRUPPO_GENERALE, fuoriElenco, vociPosizionate } from "../../src/lib/cataloghi/elenco";
import { puo, permessiDi } from "../../src/lib/permessi/catalogo";
import { tutteLeSchede } from "../../src/lib/preventivi/scheda-cliente";
import { existsSync } from "node:fs";
import path from "node:path";

test("ogni scheda compare in un gruppo, una volta sola", () => {
  const voci = elencoCataloghi().flatMap((g) => g.voci).filter((v) => !v.completo);
  assert.equal(voci.length, new Set(tutteLeSchede().filter((s) => !fuoriElenco(s.chiave)).map((s) => s.chiave)).size);
  assert.equal(new Set(voci.map((v) => v.chiave)).size, voci.length);
});
test("il catalogo tapparelle completo è in testa al gruppo Tapparelle e il file esiste", () => {
  const g = elencoCataloghi().find((x) => x.gruppo === "Tapparelle")!;
  assert.equal(g.voci[0].completo, true);
  for (const c of CATALOGHI_COMPLETI) assert.ok(existsSync(path.join("public", c.pdf)), c.pdf);
});
test("la ricerca trova senza accenti e niente nome del fornitore", () => {
  assert.ok(elencoCataloghi("tapparelle").flatMap((g) => g.voci).length >= 1);
  assert.equal(elencoCataloghi("zzzzqq").length, 0);
  const testo = JSON.stringify(elencoCataloghi()).toLowerCase();
  assert.ok(!testo.includes("pracal"));
});
test("i serramenti sono solo nel catalogo unico, in testa agli Infissi; i celini restano da soli", () => {
  const g = elencoCataloghi().find((x) => x.gruppo === "Infissi")!;
  assert.equal(g.voci[0].chiave, "CATALOGO_SERRAMENTI");
  assert.ok(!g.voci.some((v) => /^(OPTIMA|ZENITH|FIDRA|PLASMA|FENIX|ALZANTE_)/.test(v.chiave)));
  assert.ok(g.voci.some((v) => v.chiave === "CELINI"));
});
test("catalogo serramenti: testi senza fornitori, ordine dal più accessibile, alzanti in fondo", async () => {
  const { readFileSync } = await import("node:fs");
  const t = readFileSync("scripts/listini/catalogo-serramenti-testi.json", "utf8");
  assert.ok(!/korus|kompany|\bk2\b|fiber|skywood|air slide|win ?box|biemme|inversa|illumia|proart|elegant|salamander|lumen|stabyla/i.test(t));
  const serie = JSON.parse(t).serie as { chiave: string; fascia: number }[];
  assert.deepEqual(serie.slice(0, 3).map((s) => s.chiave), ["optima", "zenith", "fidra"]);
  assert.ok(serie.slice(-4).every((s) => s.chiave.startsWith("alzante-")));
  assert.ok(existsSync("public/cataloghi/catalogo-serramenti/Catalogo-serramenti-PC.pdf"));
});
test("catalogo pergole: in testa alle Pergole, testi senza fornitori", async () => {
  const { readFileSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Pergole")!;
  assert.equal(g.voci[0].chiave, "CATALOGO_PERGOLE");
  const t = readFileSync("scripts/listini/catalogo-pergole-testi.json", "utf8");
  assert.ok(!/stabyla|retra\b|ischia|protezioni srl|nesos|ermes|somfy|nexta|teleco\b|ondeis|lipari/i.test(t));
  const serie = JSON.parse(t).serie as { chiave: string }[];
  assert.equal(serie[0].chiave, "nuvola");
  assert.equal(serie.at(-1)!.chiave, "nubes");
});
test("tapparelle e pergole: solo il catalogo unico, le schede sciolte restano nel prodotto", () => {
  const t = elencoCataloghi().find((x) => x.gruppo === "Tapparelle")!;
  assert.ok(t.voci.length >= 1 && t.voci.every((v) => v.completo));
  assert.ok(!t.voci.some((v) => v.chiave.startsWith("TAPPARELLE_")));
  const p = elencoCataloghi().find((x) => x.gruppo === "Pergole")!;
  assert.ok(!p.voci.some((v) => ["LUCILLA", "NUVOLA", "PANAREA", "TEMPRA", "RETRA"].includes(v.chiave)));
  assert.ok(tutteLeSchede().some((s) => s.chiave === "TAPPARELLE_ARIEL") && tutteLeSchede().some((s) => s.chiave === "LUCILLA"));
});
test("catalogo vetrate: unico nelle Vetrate, testi senza fornitori", async () => {
  const { readFileSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Vetrate")!;
  assert.equal(g.voci[0].chiave, "CATALOGO_VETRATE");
  assert.ok(!g.voci.some((v) => ["SCINTILLA", "BRILLANTE", "BOOKPROCAM", "SOLCOPROCAM"].includes(v.chiave)));
  assert.ok(tutteLeSchede().some((s) => s.chiave === "SCINTILLA"));
  const t = readFileSync("scripts/listini/catalogo-vetrate-testi.json", "utf8");
  assert.ok(!/seeglass|\bc3\b|vepa|chirenti|spagn|seesky|habitat|main door|moving door|golf/i.test(t));
  assert.ok(existsSync("public/cataloghi/catalogo-vetrate/Catalogo-vetrate-PC.pdf"));
});

test("il catalogo unico delle porte interne apre le Porte e assorbe la scheda ECO, senza nomi del fornitore", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Porte")!;
  assert.equal(g.voci[0].chiave, "CATALOGO_PORTE");
  assert.ok(!g.voci.some((v) => v.chiave === "PORTEECO"));
  assert.ok(g.voci.some((v) => v.chiave === "KOPEN"));
  assert.ok(tutteLeSchede().some((s) => s.chiave === "PORTEECO"));
  const t = readFileSync("scripts/listini/catalogo-porte-testi.json", "utf8");
  assert.ok(!/isomax|come tu le vuoi|\bmya\b|kiuso|\bstrip\b|mimetika|e-slide|tito scalo|€/i.test(t));
  assert.ok(!readdirSync("public/immagini/catalogo-porte").some((f) => /isomax|mya|kiuso/i.test(f)));
  assert.ok(existsSync("public/cataloghi/catalogo-porte/Catalogo-porte-interne-PC.pdf"));
});

test("il catalogo unico delle tende interne apre le Tende per infissi e assorbe Eclypser e Fox Garden, senza nomi del fornitore", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Tende per infissi")!;
  assert.equal(g.voci[0].chiave, "CATALOGO_TENDE_INTERNE");
  assert.ok(!g.voci.some((v) => ["ECLYPSER", "FOXGARDEN"].includes(v.chiave)));
  assert.ok(tutteLeSchede().some((s) => s.chiave === "ECLYPSER"));
  const t = readFileSync("scripts/listini/catalogo-tende-interne-testi.json", "utf8");
  assert.ok(!/emmetre|\bdfm\b|sharknet|squalonet|soltis|serge|trevira|€/i.test(t));
  assert.ok(!readdirSync("public/immagini/catalogo-tende-interne/tessuti").some((f) => /soltis|serge/i.test(f)));
  assert.ok(existsSync("public/cataloghi/catalogo-tende-interne/Catalogo-tende-interne-PC.pdf"));
});

test("catalogo zanzariere: gruppo Zanzariere tra gli INDOOR, PDF presente, niente fornitori né marchi delle reti nei testi", async () => {
  const { readFileSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Zanzariere")!;
  assert.equal(g.famiglia, "INDOOR");
  assert.equal(g.voci[0].chiave, "CATALOGO_ZANZARIERE");
  const t = readFileSync("scripts/listini/catalogo-zanzariere-testi.json", "utf8");
  assert.ok(!/mv ?line|\bdfm\b|sharknet|squalonet|tuffscreen|petscreen|blackline|fabrinet|sunox|uragano|tecnic oscura|line screen|opatex|€/i.test(t));
  assert.ok(existsSync("public/cataloghi/catalogo-zanzariere/Catalogo-zanzariere-PC.pdf"));
});

test("catalogo tapparelle rifatto: 30 pagine e testi senza nomi del fornitore né prezzi", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const v = CATALOGHI_COMPLETI.find((c) => c.chiave === "CATALOGO_TAPPARELLE")!;
  assert.equal(v.pagine, 30);
  assert.ok(existsSync(`public${v.pdf}`));
  const testi = (readFileSync("scripts/listini/catalogo-tapparelle-testi.json", "utf8") + readFileSync("scripts/listini/catalogo-tapparelle-colori.json", "utf8")).toLowerCase();
  for (const vietato of ["pracal", "irosh", "movitec", "polla", "€"]) assert.ok(!testi.includes(vietato), vietato);
});

test("il catalogo unico delle porte blindate è fra le Porte, senza nomi del fornitore né di marche", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Porte")!;
  assert.ok(g.voci.some((v) => v.chiave === "CATALOGO_BLINDATI"));
  const t = readFileSync("scripts/listini/catalogo-blindati-testi.json", "utf8");
  assert.ok(!/alias|iseo|colombo|pell[eē]gri|slalom|steel|vega plus|magma|€/i.test(t));
  assert.ok(!readdirSync("public/immagini/catalogo-blindati").some((f) => /alias|iseo/i.test(f)));
  assert.ok(existsSync("public/cataloghi/catalogo-blindati/Catalogo-blindati-PC.pdf"));
});

test("catalogo inferriate: nel gruppo Inferriate, senza nomi del fornitore né prezzi", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Inferriate");
  assert.equal(g?.famiglia, "INDOOR"); // Ugo 24/12/2026: le inferriate stanno in Indoor
  assert.ok(g && g.voci.some((v) => v.chiave === "CATALOGO_INFERRIATE"));
  const t = readFileSync("scripts/listini/catalogo-inferriate-testi.json", "utf8");
  assert.ok(!/proart|pro art|iseo|one-block|alladin|triplex|place n try|€/i.test(t));
  assert.ok(!readdirSync("public/immagini/catalogo-inferriate").some((f: string) => /proart|iseo/i.test(f)));
  assert.ok(existsSync("public/cataloghi/catalogo-inferriate/Catalogo-inferriate-PC.pdf"));
});

test("catalogo persiane: nel gruppo Persiane, senza nomi del fornitore né prezzi", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Persiane");
  assert.ok(g && g.voci.some((v) => v.chiave === "CATALOGO_PERSIANE"));
  const t = readFileSync("scripts/listini/catalogo-persiane-testi.json", "utf8");
  assert.ok(!/oskura|osk ?\d|korus|kompany|seaside|termo-?k|qualicoat|kromoss|giordano|€/i.test(t));
  assert.ok(!readdirSync("public/immagini/catalogo-persiane").some((f: string) => /oskura|korus/i.test(f)));
  assert.ok(existsSync("public/cataloghi/catalogo-persiane/Catalogo-persiane-PC.pdf"));
});

const trova = (gruppi: ReturnType<typeof elencoCataloghi>, chiave: string) => gruppi.find((g) => g.voci.some((v) => v.chiave === chiave));

test("gestione cataloghi: un catalogo integrato si sposta in un altro gruppo, anche nuovo", () => {
  const base = trova(elencoCataloghi(), "CATALOGO_PERGOLE");
  assert.equal(base?.famiglia, "OUTDOOR");
  const spostato = trova(elencoCataloghi("", { modifiche: { CATALOGO_PERGOLE: { famiglia: "INDOOR", gruppo: "Giardino" } } }), "CATALOGO_PERGOLE");
  assert.deepEqual([spostato?.famiglia, spostato?.gruppo], ["INDOOR", "Giardino"]);
  // il gruppo di partenza non resta vuoto in elenco e le altre voci non si muovono
  assert.equal(trova(elencoCataloghi("", { modifiche: { CATALOGO_PERGOLE: { gruppo: "Giardino" } } }), "CATALOGO_TENDE")?.gruppo, "Tende da sole");
});

test("gestione cataloghi: un catalogo integrato si nasconde e si rimette", () => {
  const nascosto = elencoCataloghi("", { modifiche: { CATALOGO_PERSIANE: { nascosto: true } } });
  assert.equal(trova(nascosto, "CATALOGO_PERSIANE"), undefined);
  assert.ok(trova(elencoCataloghi("", { modifiche: { CATALOGO_PERSIANE: { nascosto: true } }, mostraNascosti: true }), "CATALOGO_PERSIANE"));
  assert.ok(vociPosizionate({ modifiche: { CATALOGO_PERSIANE: { nascosto: true } } }).find((v) => v.chiave === "CATALOGO_PERSIANE")?.nascosto);
  assert.ok(trova(elencoCataloghi("", { modifiche: { CATALOGO_PERSIANE: { nascosto: false } } }), "CATALOGO_PERSIANE"));
});

test("gestione cataloghi: un catalogo caricato compare nel suo gruppo, con i link pubblici", () => {
  const caricati = [
    { id: "abc", titolo: "Catalogo piscine P&C", descrizione: "Piscine", famiglia: "OUTDOOR", gruppo: "Piscine", pagine: 12, haCopertina: true },
    { id: "def", titolo: "Catalogo ombrelloni", descrizione: "", famiglia: "OUTDOOR", gruppo: "Pergole", pagine: 4, haCopertina: false },
  ];
  const g = elencoCataloghi("", { caricati });
  const piscine = g.find((x) => x.gruppo === "Piscine");
  assert.deepEqual([piscine?.famiglia, piscine?.voci.length], ["OUTDOOR", 1]);
  assert.equal(piscine?.voci[0].pdf, "/api/cataloghi/file/abc");
  assert.equal(piscine?.voci[0].copertina, "/api/cataloghi/copertina/abc");
  assert.equal(piscine?.voci[0].origine, "CARICATO");
  // in un gruppo che esiste già finisce insieme agli altri cataloghi completi
  const pergole = g.find((x) => x.gruppo === "Pergole" && x.famiglia === "OUTDOOR");
  assert.ok(pergole?.voci.some((v) => v.chiave === "CARICATO:def" && v.copertina === null));
  assert.ok(pergole?.voci.some((v) => v.chiave === "CATALOGO_PERGOLE"));
  // la ricerca vale anche per i caricati
  assert.equal(elencoCataloghi("piscine", { caricati }).flatMap((x) => x.voci).some((v) => v.chiave === "CARICATO:abc"), true);
});

test("gestione cataloghi: la pagina di gestione è solo di amministratore e marketing", () => {
  assert.ok(puo({ ruolo: "AMMINISTRATORE" }, "cataloghi.gestisci"));
  assert.ok(puo({ ruolo: "MARKETING" }, "cataloghi.gestisci"));
  assert.ok(puo({ ruolo: "TELEFONISTA", ufficio: "MARKETING" }, "cataloghi.gestisci"));
  for (const ruolo of ["COMMERCIALE", "TELEFONISTA", "AMMINISTRATIVO", "TECNICO", "POSATORE"]) assert.equal(puo({ ruolo }, "cataloghi.gestisci"), false, ruolo);
  assert.ok(permessiDi({ ruolo: "COMMERCIALE" }).has("cataloghi")); // consultare i cataloghi resta di tutti
});

test("catalogo portoncini d'ingresso: fra le Porte, senza nome del produttore, dei suoi sistemi né prezzi", async () => {
  const { readFileSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Porte")!;
  const v = g.voci.find((x) => x.chiave === "CATALOGO_PORTONCINI")!;
  assert.equal(v.pagine, 25);
  assert.ok(existsSync(`public${v.pdf}`));
  const t = readFileSync("scripts/listini/genera_catalogo_portoncini.ts", "utf8");
  assert.ok(!/kopen|kds|aielli|kromoss|nsatellite|\bKP\b|€/i.test(t));
});

test("catalogo pavimenti galleggianti: fra i Pavimenti, senza nome del produttore né prezzi", async () => {
  const { readFileSync } = await import("node:fs");
  const g = elencoCataloghi().find((x) => x.gruppo === "Pavimenti")!;
  const v = g.voci.find((x) => x.chiave === "CATALOGO_PAVIMENTI_GALLEGGIANTI")!;
  assert.equal(v.pagine, 20);
  assert.ok(existsSync(`public${v.pdf}`));
  const t = readFileSync("scripts/listini/genera_catalogo_pavimenti_galleggianti.ts", "utf8");
  assert.ok(!/faenza|ceramica la|€/i.test(t));
});

test("tre cataloghi per marchio: ognuno ha il suo file, il suo gruppo e niente prezzi né produttori", async () => {
  const { readFileSync } = await import("node:fs");
  assert.deepEqual(CATALOGHI_MARCHI.map((c) => c.marchio).sort(), ["PEC", "PURAFONTE", "SOLARIS"]);
  for (const c of CATALOGHI_MARCHI) {
    assert.ok(existsSync(`public${c.pdf}`), c.pdf);
    assert.ok(existsSync(`public${c.copertina}`), c.copertina!);
    const g = elencoCataloghi("", { marchio: c.marchio }).find((x) => x.gruppo === GRUPPO_GENERALE)!;
    assert.ok(g.voci.some((v) => v.chiave === c.chiave));
  }
  for (const f of ["purafonte", "solaris", "pec_generale"]) {
    const t = readFileSync(`scripts/listini/genera_catalogo_${f}.ts`, "utf8");
    assert.ok(!/bewee|clik soda|stealth|hisense|vds|€\s*\d/i.test(t.replace(/Marchio di P&C/g, "")), f);
  }
});

test("la pagina mostra un marchio alla volta: Purafonte e Solaris non finiscono fra i prodotti P&C", () => {
  const pec = elencoCataloghi("").flatMap((g) => g.voci).map((v) => v.chiave);
  assert.ok(pec.includes("CATALOGO_PEC_GENERALE") && !pec.includes("CATALOGO_PURAFONTE") && !pec.includes("CATALOGO_SOLARIS"));
  for (const m of MARCHI.filter((x) => x.chiave !== "PEC")) {
    const voci = elencoCataloghi("", { marchio: m.chiave }).flatMap((g) => g.voci);
    assert.equal(voci.length, 1);
  }
  assert.ok(elencoCataloghi("", { marchio: "TUTTI" }).flatMap((g) => g.voci).length > pec.length);
});

test("permessi per marchio: chi ha solo cataloghi.solaris apre la pagina ma non vede P&C", () => {
  const u = { ruolo: "COMMERCIALE", profiloId: "p1", permessi: ["cataloghi.solaris"] } as never;
  assert.ok(puo(u, "cataloghi") && puo(u, "cataloghi.solaris"));
  assert.ok(!puo(u, "cataloghi.pec") && !puo(u, "cataloghi.purafonte"));
  const base = { ruolo: "COMMERCIALE" } as never;
  assert.ok(puo(base, "cataloghi.pec") && puo(base, "cataloghi.purafonte") && puo(base, "cataloghi.solaris"));
});
