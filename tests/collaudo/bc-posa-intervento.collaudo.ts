// Collaudo: pratica presa da BConsole «in posa» → progetto creato, passi prima chiusi, posa da chiudere, intervento con materiale e foto (Ugo 1/12/2026).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/bc-posa-intervento.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { verificaMaterialeCommessa } from "../../src/lib/magazzino/server";
import { prendiInCaricoOrdineBC, completaPosa, aggiungiMaterialeIntervento, togliMaterialeIntervento } from "../../src/app/commesse-actions";
import { passiDiCommessa } from "../../src/lib/pratica/passi-server";
import { reportEconomico } from "../../src/lib/commesse/report-economico";
import { puoVedereEntita } from "../../src/lib/documenti/server";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d).replace(/\+/g, " "); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "FatturaAcquisto","ProgettoBC","Soggetto","DocumentoBC","Assistenza","Posa","RigaOrdine","Documento","Scadenza","FatturaVendita","TaskPratica","CommessaEvento","FaseCommessa","Commessa","RigaPreventivo","Preventivo","FlussoFase","Utente","Brand","Cliente" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", username: "uperottino", ruolo: "AMMINISTRATORE" } });
  const brand = await prisma.brand.create({ data: { nome: "P&C" } });
  const cliente = await prisma.cliente.create({ data: { nome: "Mario Rossi", brandId: brand.id } });
  await prisma.documentoBC.create({ data: { id: "ORD|5", tipo: "ORDINE", numero: "5/2026", clienteId: cliente.id, clienteNome: "ROSSI MARIO", riferimento: "Serramenti", imponibile: 1000, totale: 1220, righe: [{ dsc: "Finestra 2 ante", qta: 2, imponibile: 1000 }] } });
  g.__utente = ugo;

  console.log("1. Presa in carico «in posa»");
  await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|5", fase: "POSA" })));
  const c = await prisma.commessa.findFirstOrThrow({ where: { ordineBC: "5/2026" }, include: { pose: true, tasks: true } });
  verifica(!!c.progettoCreatoIl && c.inizioBC === "POSA", "il progetto nasce da solo e la pratica riparte dalla posa", c);
  verifica(c.pose.length === 1 && c.pose[0].stato === "IN_CORSO", "posa già in corso, pronta per «Fine lavori»", c.pose);
  const pp = await passiDiCommessa(c.id);
  verifica(pp?.corrente === "POSA" && pp.passi.filter((p) => !p.parallelo && p.chiave !== "POSA" && p.chiave !== "KIT").every((p) => p.stato === "FATTO"), "i passi prima sono tutti fatti, il passo attuale è la posa", pp?.passi.map((p) => `${p.chiave}:${p.stato}`));
  verifica(c.tasks.some((t) => t.faseChiave === "POSA"), "task della posa");

  console.log("2. Fine posa parziale → intervento, materiale e foto nell'intervento");
  await dove(completaPosa(fd({ posaId: c.pose[0].id, esitoPosa: "PARZIALE", noteFine: "manca una zanzariera" })));
  const a = await prisma.assistenza.findFirst({ where: { commessaId: c.id } });
  verifica(a?.tipo === "FINE_POSA", "aperto l'intervento di fine posa", a);
  const r = await dove(aggiungiMaterialeIntervento(fd({ assistenzaId: a!.id, descrizione: "Zanzariera 80x140 bianca", quantita: "1" })));
  const riga = await prisma.rigaOrdine.findFirst({ where: { commessaId: c.id, assistenzaId: a!.id } });
  verifica(riga?.descrizione.includes("Zanzariera") && !riga.ordinato, "materiale dell'intervento nella lista da ordinare della pratica", riga);
  const a2 = await prisma.assistenza.findUniqueOrThrow({ where: { id: a!.id } });
  verifica(a2.stato === "IN_ATTESA_RICAMBIO" && a2.serveMateriale, "intervento in attesa del materiale");
  verifica(!!(await prisma.taskPratica.findFirst({ where: { commessaId: c.id, faseChiave: "ORDINI", completatoIl: null } })), "task all'ufficio ordini", r);
  // dal listino come al rilievo: più righe insieme, anche testo libero
  await dove(aggiungiMaterialeIntervento(fd({ assistenzaId: a!.id, complementi: JSON.stringify([{ tipo: "T", descrizione: "Guarnizione 10 mm", quantita: "3" }, { tipo: "T", descrizione: "Maniglia bianca", quantita: "1" }]) })));
  verifica((await prisma.rigaOrdine.count({ where: { assistenzaId: a!.id } })) === 3, "lista dal listino: tutte le righe vanno all'intervento");
  verifica((await prisma.taskPratica.count({ where: { commessaId: c.id, faseChiave: "ORDINI", completatoIl: null } })) === 1, "un solo task all'ufficio ordini");
  // salvato tante volte per errore: doppioni e «togli» (Ugo 1/12/2026, 100 angolari)
  for (let i = 0; i < 3; i++) await dove(aggiungiMaterialeIntervento(fd({ assistenzaId: a!.id, complementi: JSON.stringify([{ tipo: "T", descrizione: "Guarnizione 10 mm", quantita: "3" }]) })));
  verifica((await prisma.rigaOrdine.count({ where: { assistenzaId: a!.id } })) === 6, "dopo salvataggi ripetuti ci sono i doppioni");
  await dove(togliMaterialeIntervento(fd({ assistenzaId: a!.id, modo: "doppioni" })));
  verifica((await prisma.rigaOrdine.count({ where: { assistenzaId: a!.id } })) === 3, "«togli i doppioni» tiene una riga per tipo");
  const man = await prisma.rigaOrdine.findFirstOrThrow({ where: { assistenzaId: a!.id, descrizione: { contains: "Maniglia" } } });
  await dove(togliMaterialeIntervento(fd({ assistenzaId: a!.id, rigaId: man.id })));
  verifica((await prisma.rigaOrdine.count({ where: { assistenzaId: a!.id } })) === 2, "«togli» una riga");
  // ordinata e arrivata: l'intervento torna da fissare anche se la pratica era già «materiale completo»
  await prisma.commessa.update({ where: { id: c.id }, data: { materialeCompletoIl: new Date() } });
  await prisma.rigaOrdine.updateMany({ where: { commessaId: c.id }, data: { ordinato: true, arrivato: true } });
  await prisma.$transaction(async (tx) => { await verificaMaterialeCommessa(tx, c.id, "Collaudo"); });
  const a3 = await prisma.assistenza.findUniqueOrThrow({ where: { id: a!.id } });
  verifica(a3.stato === "APERTA", "materiale arrivato: l'intervento torna da fissare", a3.stato);
  verifica(!!(await prisma.taskPratica.findFirst({ where: { commessaId: c.id, ufficio: "CENTRALINO", titolo: { contains: "Fissare l'intervento" }, completatoIl: null } })), "task al centralino per fissarlo");
  const doc = await prisma.documento.create({ data: { entita: "ASSISTENZA", entitaId: a!.id, cartella: "Foto intervento", nome: "foto.webp", mime: "image/webp", dimensione: 3, contenuto: Buffer.from("x") } });
  const tecnico = await prisma.utente.create({ data: { nome: "Tec", email: "t@x.it", ruolo: "TECNICO" } });
  verifica(await puoVedereEntita(tecnico, "ASSISTENZA", a!.id), "le foto dell'intervento le vede chi vede la pratica", doc.id);
  verifica((await prisma.documento.count({ where: { entita: "COMMESSA", entitaId: c.id, cartella: "Rilievi misura" } })) === 0, "niente nel rilievo del progetto");

  // costi d'acquisto di BConsole nel report economico (Ugo 1/12/2026)
  const fo = await prisma.soggetto.create({ data: { ragioneSociale: "FORNITORE PROVA", ruoli: ["FORNITORE"] } });
  await prisma.fatturaAcquisto.create({ data: { fornitoreId: fo.id, fornitoreNome: "FORNITORE PROVA", chiave: "T|77", numero: "77", data: new Date(), imponibile: 400, totale: 488, progetto: "708/26" } });
  await prisma.progettoBC.create({ data: { id: "P708", numero: "708/26", clienteNome: "ROSSI MARIO", costiPersonale: 150, fattureAcquisto: 400 } });
  // ordine importato senza numero di progetto: si usa l'unico progetto BConsole del cliente (anche col nome rovesciato)
  const rep = await reportEconomico(c.id);
  verifica(rep && rep.perTipo["Fatture fornitori"] === 400 && rep.perTipo.Manodopera === 150, "report economico: fatture d'acquisto e personale del progetto BConsole", rep?.perTipo);

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
