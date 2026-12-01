// Collaudo: al rientro da un sopralluogo si apre un intervento sul progetto del cliente (richiesta di Ugo 1/12/2026).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/sopralluogo-intervento.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import * as C from "../../src/app/commesse-actions";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? ""; if (!d.startsWith("NEXT_REDIRECT")) throw e; return decodeURIComponent(d.split(";")[2] ?? ""); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "Appuntamento","Assistenza","Documento","TaskPratica","CommessaEvento","Commessa","Preventivo","Cliente","Utente","Brand","Rilievo","Configurazione" CASCADE');
  const brand = await prisma.brand.create({ data: { nome: "P&C" } });
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", ruolo: "AMMINISTRATORE" } });
  const tec = await prisma.utente.create({ data: { nome: "Paolo Tecnico", email: "tec@x.it", ruolo: "TECNICO" } });
  const cli = await prisma.cliente.create({ data: { nome: "ROSSI MARIO", brandId: brand.id } });
  const altro = await prisma.cliente.create({ data: { nome: "BIANCHI ANNA", brandId: brand.id } });
  const prev = await prisma.preventivo.create({ data: { clienteId: cli.id, brandId: brand.id, commercialeId: ugo.id, oggetto: "Serramenti" } });
  // progetto già finito: l'assistenza si apre anche lì
  const c = await prisma.commessa.create({ data: { numero: 7, anno: 2026, preventivoId: prev.id, clienteId: cli.id, brandId: brand.id, stato: "CHIUSA" } });
  const prevB = await prisma.preventivo.create({ data: { clienteId: altro.id, brandId: brand.id, commercialeId: ugo.id } });
  const cB = await prisma.commessa.create({ data: { numero: 8, anno: 2026, preventivoId: prevB.id, clienteId: altro.id, brandId: brand.id } });
  g.__utente = tec;
  const a = await prisma.appuntamento.create({ data: { clienteId: cli.id, utenteId: tec.id, tipo: "SOPRALLUOGO", dataOra: new Date("2026-11-30T09:00:00Z") } });

  console.log("1. Controlli");
  const r1 = await dove(C.interventoDaSopralluogo(fd({ id: a.id, commessaId: cB.id, descrizione: "x" })));
  verifica(r1?.includes("non è di questo cliente") && (await prisma.assistenza.count()) === 0, "progetto di un altro cliente rifiutato", r1);
  const r2 = await dove(C.interventoDaSopralluogo(fd({ id: a.id, commessaId: c.id, descrizione: "" })));
  verifica(r2?.includes("cosa c'è da fare"), "serve scrivere cosa fare", r2);

  console.log("2. Intervento con materiale");
  const r3 = await dove(C.interventoDaSopralluogo(fd({ id: a.id, commessaId: c.id, tipo: "ASSISTENZA", descrizione: "Cambiare guarnizione anta cucina", report: "infiltrazione dal traverso", serveMateriale: "1", materialeServe: "2 guarnizioni 10 mm" })));
  const ass = await prisma.assistenza.findFirst({ where: { commessaId: c.id } });
  const app = await prisma.appuntamento.findUniqueOrThrow({ where: { id: a.id } });
  verifica(ass?.tipo === "ASSISTENZA" && ass.stato === "IN_ATTESA_RICAMBIO" && ass.descrizione.includes("dal sopralluogo") && ass.descrizione.includes("infiltrazione"), "intervento aperto sul progetto, in attesa del materiale", ass);
  verifica(app.stato === "COMPLETATO" && app.commessaId === c.id && app.esito?.startsWith("🔧 Intervento n."), "sopralluogo chiuso e collegato al progetto", app);
  verifica(!!(await prisma.taskPratica.findFirst({ where: { commessaId: c.id, faseChiave: "ORDINI", completatoIl: null } })), "task all'ufficio ordini per il materiale");
  verifica((await prisma.rilievo.count()) === 0, "nessun rilievo creato per sbaglio");
  verifica(r3?.startsWith(`/commesse/${c.id}`) && r3.endsWith("#interventi"), "porta agli interventi del progetto", r3);

  console.log("3. Intervento senza materiale e senza giorno");
  const b = await prisma.appuntamento.create({ data: { clienteId: cli.id, utenteId: tec.id, tipo: "SOPRALLUOGO", dataOra: new Date("2026-11-30T14:00:00Z") } });
  await dove(C.interventoDaSopralluogo(fd({ id: b.id, commessaId: c.id, tipo: "FINE_POSA", descrizione: "Montare il coprifilo mancante" })));
  const fin = await prisma.assistenza.findFirst({ where: { commessaId: c.id, tipo: "FINE_POSA" } });
  verifica(fin?.stato === "APERTA", "fine lavori aperto", fin);
  verifica(!!(await prisma.taskPratica.findFirst({ where: { commessaId: c.id, titolo: { contains: "Fissare l'intervento" }, completatoIl: null } })), "task al centralino per fissarlo");

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
