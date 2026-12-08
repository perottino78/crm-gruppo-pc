// Collaudo: cambio rete e accessori della zanzariera plissé caricati in Articoli e aggiunti a un'offerta.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/plisse-ricambi.collaudo.ts
import { NextRequest } from "next/server";
import { prisma } from "../../src/lib/prisma";
import { GET as listino } from "../../src/app/api/articoli/listino/route";
import { aggiungiArticoloPreventivo } from "../../src/app/actions";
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
  verifica(r.articoli.length === 102 && r.articoli.every((a: { codice: string }) => a.codice.startsWith("PLI-")), "i 102 articoli compaiono nel gruppo", r.articoli.length);
  const kit = await prisma.articolo.findUnique({ where: { codice: "PLI-KR-145-130" }, include: { categoria: { include: { padre: { include: { padre: { include: { padre: true } } } } } } } });
  verifica(kit?.prezzoVendita === 74.28 && kit.um === "pz" && kit.categoria?.nome === "Cambio rete (kit)" && kit.categoria.padre?.nome === "Ricambi plissé" && kit.categoria.padre.padre?.nome === "ZANZARIERE_PLISSE" && kit.categoria.padre.padre.padre?.nome === "INDOOR", "kit rete H145 L101-130 a 74,28 in INDOOR › ZANZARIERE_PLISSE › Ricambi plissé › Cambio rete (kit)", kit?.categoria);
  verifica(kit?.note?.includes("€ 30") && !kit.descrizioneEstesa?.includes("€ 30"), "la postilla dei 30 € è nelle note interne, non nel testo del cliente");
  const nPli = () => prisma.articolo.count({ where: { codice: { startsWith: "PLI-" } } });
  verifica((await nPli()) === RICAMBI_PLISSE.length, "tutti gli articoli creati", await nPli());

  console.log("2. Nell'offerta: un kit e un profilo al metro");
  await aggiungiArticoloPreventivo(fd({ preventivoId: p.id, articoloId: kit!.id, quantita: "2" }));
  const prof = await prisma.articolo.findUnique({ where: { codice: "PLI-GUSUP-STD" } });
  await aggiungiArticoloPreventivo(fd({ preventivoId: p.id, articoloId: prof!.id, quantita: "3" }));
  const righe = await prisma.rigaPreventivo.findMany({ where: { preventivoId: p.id }, orderBy: { id: "asc" } });
  const tot = righe.reduce((s, x) => s + x.quantita * (x.prezzoUnitario ?? 0), 0);
  verifica(righe.length === 2 && Math.abs(tot - (2 * 74.28 + 3 * 9.14)) < 0.005, "2 kit (148,56) + 3 m di guida superiore (27,42) = 175,98", { righe: righe.length, tot });

  console.log("3. Rilanciando non si fanno doppioni e non si toccano i dati scritti a mano");
  await prisma.articolo.update({ where: { id: kit!.id }, data: { prezzoVendita: 80 } });
  await prisma.configurazione.deleteMany({ where: { chiave: "plisse_ricambi_versione" } });
  const e = await assicuraPlisseRicambi();
  const dopo = await prisma.articolo.findUnique({ where: { codice: "PLI-KR-145-130" } });
  verifica(e.creati === 0 && dopo?.prezzoVendita === 80 && (await nPli()) === RICAMBI_PLISSE.length, "nessun doppione, prezzo cambiato a mano intatto", { e, p: dopo?.prezzoVendita });

  console.log(`\n${ok} ok, ${ko} ko`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
