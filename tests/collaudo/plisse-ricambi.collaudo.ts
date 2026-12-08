// Collaudo: cambio rete e accessori della zanzariera plissé caricati in Articoli e aggiunti a un'offerta.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/plisse-ricambi.collaudo.ts
import { NextRequest } from "next/server";
import { prisma } from "../../src/lib/prisma";
import { GET as listino } from "../../src/app/api/articoli/listino/route";
import { aggiungiArticoloPreventivo, aggiungiRigaPreventivoPerMisura, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraPlisseRicambi } from "../../src/lib/listini/plisse-ricambi-server";
import { RICAMBI_PLISSE } from "../../src/lib/listini/plisse-ricambi";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

async function main() {
  const tutte = (await prisma.$queryRawUnsafe<{ n: string }[]>(`SELECT tablename AS n FROM pg_tables WHERE schemaname='public'`)).map((r) => `"${r.n}"`);
  await prisma.$executeRawUnsafe(`TRUNCATE ${tutte.join(",")} CASCADE`);
  const pc = await prisma.brand.create({ data: { nome: "P&C" } });
  const ugo = await prisma.utente.create({ data: { nome: "Ugo", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  const cli = await prisma.cliente.create({ data: { nome: "Mario Rossi", brandId: pc.id } });
  const p = await prisma.preventivo.create({ data: { clienteId: cli.id, brandId: pc.id, commercialeId: ugo.id, aliquotaIva: 22 } });
  g.__utente = ugo;

  console.log("1. Caricamento nel listino INDOOR › ZANZARIERE_PLISSE");
  const r = await (await listino(new NextRequest("http://x/api/articoli/listino?famiglia=INDOOR&gruppo=ZANZARIERE_PLISSE"))).json();
  verifica(r.articoli.length === RICAMBI_PLISSE.length && r.articoli.every((a: { codice: string }) => a.codice.startsWith("PLI-")), "gli articoli (profili, kit accessori, sfusi, frangivento, intervento) compaiono nel gruppo", r.articoli.length);
  const nPli = () => prisma.articolo.count({ where: { codice: { startsWith: "PLI-" } } });
  verifica((await nPli()) === RICAMBI_PLISSE.length, "tutti gli articoli creati", await nPli());
  const interv = await prisma.articolo.findUnique({ where: { codice: "PLI-INTERVENTO" } });
  verifica(interv?.prezzoVendita === 80 && !interv.descrizioneEstesa?.includes("80"), "costo intervento 80 € come articolo (modificabile nella riga) e non scritto nel testo del cliente");
  const modello = await prisma.modelloProdotto.findFirst({ where: { tipologia: "PLISSE_CAMBIORETE" } });
  verifica(modello?.gruppo === "ZANZARIERE_PLISSE" && modello.famiglia === "INDOOR" && modello.modalitaCalcolo === "GRIGLIA" && (await prisma.prodotto.count({ where: { tipologia: "PLISSE_CAMBIORETE" } })) === 50, "kit rete come prodotto a misure: modello e 50 celle", modello);

  console.log("2. Nell'offerta: kit rete con le misure, optional, articolo al metro e costo intervento");
  // 95 cm di larghezza × 140 cm di altezza → fascia 100 × 145 = 63,36 €
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: p.id, brandId: pc.id, tipologia: "PLISSE_CAMBIORETE", larghezza: "95", altezza: "140", quantita: "2" }));
  const kit = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: p.id } });
  verifica(kit.prezzoUnitario === 63.36 && kit.quantita === 2 && kit.misuraLarghezza === 95, "95 × 140 cm → fascia 100 × 145 = 63,36 € per kit, 2 kit", kit);
  const opts = await prisma.optional.findMany({ where: { listino: "PLISSE_CAMBIORETE" } });
  const taglio = opts.find((o) => o.nome.includes("Taglio"))!;
  const colorata = opts.find((o) => o.nome.includes("colorata"))!;
  verifica(opts.length === 4 && opts.some((o) => o.nome === "Costo intervento di manutenzione" && o.valore === 80), "4 optional del kit rete (colorata, bilaterale, taglio, costo intervento 80 €)", opts.map((o) => o.nome));
  await aggiungiOptionalARiga(fd({ rigaId: kit.id, optionalId: taglio.id, preventivoId: p.id }));
  await aggiungiOptionalARiga(fd({ rigaId: kit.id, optionalId: colorata.id, preventivoId: p.id }));
  const righeOpt = await prisma.rigaOptional.count({ where: { rigaId: kit.id } });
  verifica(righeOpt === 2, "optional taglio e colorata aggiunti alla riga", righeOpt);
  const prof = await prisma.articolo.findUnique({ where: { codice: "PLI-GUSUP-STD" } });
  await aggiungiArticoloPreventivo(fd({ preventivoId: p.id, articoloId: prof!.id, quantita: "3" }));
  await aggiungiArticoloPreventivo(fd({ preventivoId: p.id, articoloId: interv!.id, quantita: "1" }));
  const righe = await prisma.rigaPreventivo.findMany({ where: { preventivoId: p.id } });
  const profRiga = righe.find((x) => x.testoLibero?.includes("PLI-GUSUP-STD"));
  const intRiga = righe.find((x) => x.testoLibero?.includes("PLI-INTERVENTO"));
  verifica(profRiga?.prezzoUnitario === 27.42 && intRiga?.prezzoUnitario === 80, "3 m di guida superiore = 27,42 € e costo intervento 80 € in offerta", { prof: profRiga?.prezzoUnitario, int: intRiga?.prezzoUnitario });

  console.log("3. Rilanciando non si fanno doppioni e non si toccano i dati scritti a mano");
  await prisma.articolo.update({ where: { id: prof!.id }, data: { prezzoVendita: 99 } });
  await prisma.configurazione.deleteMany({ where: { chiave: "plisse_ricambi_versione" } });
  const e = await assicuraPlisseRicambi();
  const dopo = await prisma.articolo.findUnique({ where: { codice: "PLI-GUSUP-STD" } });
  verifica(e.creati === 0 && dopo?.prezzoVendita === 99 && (await nPli()) === RICAMBI_PLISSE.length, "nessun doppione, prezzo cambiato a mano intatto", { e, p: dopo?.prezzoVendita });

  console.log(`\n${ok} ok, ${ko} ko`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
