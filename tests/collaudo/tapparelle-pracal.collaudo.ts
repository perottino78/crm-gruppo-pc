// Collaudo: tapparelle avvolgibili dal listino 2026 (listino −55% × 3,2): caricamento da solo, albero a 3 tendine, prezzo al m² con minimo fatturabile,
// accessori come articoli e come optional, costo previsto negli ordini, pulizia dei vecchi listini (restano i due kit).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/tapparelle-pracal.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivoPerMisura, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraPracal } from "../../src/lib/listini/pracal-server";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { ARTICOLI_PRACAL, TIPOLOGIE_PRACAL } from "../../src/lib/listini/pracal";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Articolo","CategoriaArticolo","Cliente","Utente","Brand","Configurazione","Soggetto" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;
  // un vecchio listino L14 e i due kit, come in produzione
  await prisma.modelloProdotto.createMany({ data: ["TAPPARELLE_L14_MEDIA_TINTAUNITA", "TAPPARELLE_KIT_CINGHIA", "TAPPARELLE_KIT_MOTORIZZATO"].map((t) => ({ brandId: b.id, tipologia: t, famiglia: "INDOOR", gruppo: "TAPPARELLE", modalitaCalcolo: "MQ_CON_MINIMI" })) });
  await prisma.prodotto.createMany({ data: ["TAPPARELLE_L14_MEDIA_TINTAUNITA", "TAPPARELLE_KIT_CINGHIA", "TAPPARELLE_KIT_MOTORIZZATO"].map((t) => ({ brandId: b.id, tipologia: t, colore: "TARIFFA AL M²", altezzaMm: 100, larghezzaMm: 100, prezzoBase: 100 })) });
  await prisma.optional.create({ data: { brandId: b.id, categoria: "Accessorio Minibox", nome: "Serratura a chiave", valore: 10, gruppiApplicabili: ["TAPPARELLE"] } });

  const r1 = await assicuraPracal();
  verifica(r1?.modelli === TIPOLOGIE_PRACAL.length && r1.prodotti === TIPOLOGIE_PRACAL.length && (r1.articoli ?? 0) === ARTICOLI_PRACAL.length && (r1.optional ?? 0) > 300, "carica modelli, prezzi, articoli e optional", r1);
  verifica((await assicuraPracal()) === null, "una volta sola per versione");
  const m = await prisma.modelloProdotto.findUniqueOrThrow({ where: { brandId_tipologia: { brandId: b.id, tipologia: "TAPPARELLE_PRC_ARIEL_MD_PVC_TINTAUNITA" } } });
  verifica(m.famiglia === "INDOOR" && m.gruppo === "TAPPARELLE" && m.scontoAcquisto === 68.75 && m.modalitaCalcolo === "MQ_CON_MINIMI", "INDOOR › TAPPARELLE, sconto d'acquisto 68,75", m);

  // albero: nuovo sottogruppo con 3 assi, vecchi listini spariti, restano i kit
  const albero = await tassonomiaListino(b.id);
  const gr = albero.find((f) => f.nome === "INDOOR")?.gruppi.find((x) => x.nome === "TAPPARELLE");
  const tutte = (gr?.sottogruppi ?? []).flatMap((s) => s.tipologie).concat(gr?.tipologie ?? []);
  const sg = gr?.sottogruppi?.find((x) => x.nome === "Tapparelle avvolgibili");
  verifica(!!sg && sg.tipologie.length === TIPOLOGIE_PRACAL.length && sg.tipologie.every((t) => t.assiTapparelle), "albero: «Tapparelle avvolgibili» con tutte le tipologie a 3 tendine", sg?.tipologie.length);
  verifica(!tutte.some((t) => t.value === "TAPPARELLE_L14_MEDIA_TINTAUNITA"), "i vecchi listini non compaiono più");
  verifica(["TAPPARELLE_KIT_CINGHIA", "TAPPARELLE_KIT_MOTORIZZATO"].every((k) => tutte.some((t) => t.value === k)), "restano i kit manuale e motorizzato");

  // prezzo al m² con minimo fatturabile: Ariel tinta unita MD PVC 95,41 → 137,39 €/m², minimo 1,5 m²
  const c = await prisma.cliente.create({ data: { nome: "Rossi Mario", brandId: b.id } });
  const prev = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: prev.id, brandId: b.id, tipologia: "TAPPARELLE_PRC_ARIEL_MD_PVC_TINTAUNITA", larghezza: "120", altezza: "150", quantita: "1" }));
  const r = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: prev.id } });
  verifica(r.prezzoUnitario === 247.3, "120×150 cm = 1,8 m² × 137,39 = 247,30 €", r.prezzoUnitario);
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: prev.id, brandId: b.id, tipologia: "TAPPARELLE_PRC_ARIEL_MD_PVC_TINTAUNITA", larghezza: "80", altezza: "100", quantita: "1" }));
  const piccola = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: prev.id }, orderBy: { id: "desc" } });
  verifica(piccola.prezzoUnitario === 206.09 || Math.abs((piccola.prezzoUnitario ?? 0) - 206.09) < 0.02, "80×100 cm: si applica il minimo di 1,5 m² (206,09 €)", piccola.prezzoUnitario);

  // optional: un motore proposto per ogni tapparella
  const opt = await prisma.optional.findFirstOrThrow({ where: { listino: "TAPPARELLE_PRC", nome: { contains: "MOT30SM" } } });
  await aggiungiOptionalARiga(fd({ rigaId: r.id, optionalId: opt.id, preventivoId: prev.id, quantita: "1" }));
  const ro = await prisma.rigaOptional.findFirstOrThrow({ where: { rigaId: r.id } });
  verifica(ro.prezzoUnitario === 64.8, "optional motore 30 Nm: 45 × 1,44 = 64,80 €", ro.prezzoUnitario);

  // articoli acquistabili a parte
  const art = await prisma.articolo.findUniqueOrThrow({ where: { codice: "PRC-MOT30SM" }, include: { categoria: { include: { padre: { include: { padre: true } } } } } });
  verifica(art.prezzoVendita === 64.8 && art.costoAcquisto === 20.25 && art.categoria?.padre?.padre?.nome === "TAPPARELLE", "articolo PRC-MOT30SM: vendita 64,80, costo 20,25, in INDOOR › TAPPARELLE › Motori e comandi", art);

  // elenco «Accessori» che vede il commerciale nell'offerta (INDOOR › TAPPARELLE): tutti gli articoli, non solo i primi 150, con la sezione di appartenenza
  const { GET: ELENCO } = await import("../../src/app/api/articoli/listino/route");
  const { NextRequest: NR } = await import("next/server");
  const el = await (await ELENCO(new NR("http://x/api/articoli/listino?famiglia=INDOOR&gruppo=TAPPARELLE"))).json();
  verifica(el.articoli.length === ARTICOLI_PRACAL.length, "l'offerta elenca tutti gli accessori delle tapparelle (oltre i 150 di prima)", el.articoli.length);
  verifica(["Accessori per tapparelle", "Motori e comandi", "Profili e stecche"].every((x) => el.articoli.some((a: { categoria?: { padre?: { nome: string } } }) => a.categoria?.padre?.nome === x)), "ogni sezione (accessori, motori e comandi, profili e stecche) è nell'elenco");
  const nomiCartelle = new Set(el.articoli.map((a: { categoria?: { nome: string } }) => a.categoria?.nome));
  verifica(!nomiCartelle.has("Avvuni06kli") && !nomiCartelle.has("Fernylargg"), "niente cartelle dal nome storpiato");

  // pulizia dei vecchi listini con la rotta admin (la chiave si imposta prima di caricare il modulo)
  process.env.SEED_SECRET = "prova";
  const { GET, POST } = await import("../../src/app/api/admin/pulisci-tapparelle/route");
  const { NextRequest } = await import("next/server");
  const req = (m: string, chiave = "prova") => new NextRequest("http://x/api/admin/pulisci-tapparelle", { method: m, headers: { "x-seed-key": chiave } });
  verifica((await GET(req("GET", "sbagliata"))).status === 401, "senza la chiave giusta la rotta risponde 401");
  const prova = await (await GET(req("GET"))).json();
  verifica(prova.vecchiTotali === 1 && prova.rimossi === 0, "la prova conta e non cancella", prova);
  // un vecchio prodotto già usato in un'offerta non si tocca
  const usato = await prisma.prodotto.create({ data: { brandId: b.id, tipologia: "TAPPARELLE_OBLIQUA_TINTAUNITA", colore: "TARIFFA AL M²", altezzaMm: 100, larghezzaMm: 100, prezzoBase: 100 } });
  await prisma.rigaPreventivo.create({ data: { preventivoId: prev.id, prodottoId: usato.id, quantita: 1, prezzoUnitario: 100 } });
  const esito = await (await POST(req("POST"))).json();
  verifica(esito.rimossi === 1 && esito.usatiInOfferte === 1 && esito.restanti === 0, "toglie il vecchio L14 libero, non quello già in un'offerta", esito);
  verifica((await prisma.prodotto.count({ where: { tipologia: "TAPPARELLE_L14_MEDIA_TINTAUNITA" } })) === 0, "il vecchio L14 non c'è più");
  verifica((await prisma.prodotto.count({ where: { tipologia: { in: ["TAPPARELLE_KIT_CINGHIA", "TAPPARELLE_KIT_MOTORIZZATO"] } } })) === 2, "i due kit sono intatti");
  verifica((await prisma.prodotto.count({ where: { tipologia: { startsWith: "TAPPARELLE_PRC_" } } })) === TIPOLOGIE_PRACAL.length, "il catalogo nuovo è intatto");
  verifica((await prisma.optional.count({ where: { categoria: "Accessorio Minibox", attivo: true } })) === 0, "gli optional «Accessorio Minibox» sono spenti");

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
