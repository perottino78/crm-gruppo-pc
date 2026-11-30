// Collaudo: l'importo di acconto e rate dello scadenzario della pratica si modifica (Debora 30/11/2026); il saldo si ricalcola.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/scadenzario-importo.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { registraPagamento } from "../../src/app/pagamenti-actions";
import { modificaImportoRata, aggiungiRataIntermedia } from "../../src/app/commesse-actions";
import { sincronizzaScadenzeCommesse } from "../../src/lib/amministrazione/server";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d).replace(/\+/g, " "); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "AbbinamentoScadenza","MovimentoFinanziario","ContoFinanziario","Scadenza","FatturaVendita","TaskPratica","CommessaEvento","Commessa","Preventivo","FlussoFase","Utente","Brand","Cliente" CASCADE');
  const debora = await prisma.utente.create({ data: { nome: "Debora Girodo", email: "debora@x.it", username: "dgirodo", ruolo: "AMMINISTRATORE", ufficio: "AMMINISTRAZIONE" } });
  g.__utente = debora;
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const banca = await prisma.contoFinanziario.create({ data: { nome: "Banca BPER", tipo: "BANCA", dataSaldoIniziale: new Date("2026-01-01T12:00:00Z") } });
  const cliente = await prisma.cliente.create({ data: { nome: "Rossi Mario", brandId: b.id } });
  const pr = await prisma.preventivo.create({ data: { clienteId: cliente.id, brandId: b.id, commercialeId: debora.id, stato: "ACCETTATO", totaleNetto: 13000 } });
  const c = await prisma.commessa.create({ data: { numero: 28, anno: 2026, preventivoId: pr.id, clienteId: cliente.id, brandId: b.id, totaleVendita: 16747.03, totaleImponibile: 13727, accontoImporto: 6582.34 } });
  await sincronizzaScadenzeCommesse();
  const sc = (o: string) => prisma.scadenza.findFirst({ where: { commessaId: c.id, origine: o } });
  const acconto = (await sc("COMMESSA_ACCONTO"))!;
  await dove(registraPagamento(fd({ scadenzaId: acconto.id, data: "2026-11-27", importo: "3000", contoId: banca.id, metodo: "BONIFICO" })));

  console.log("1. Importo sotto il già pagato: rifiutato");
  let r = await dove(modificaImportoRata(fd({ id: acconto.id, importo: "2500" })));
  verifica(r?.includes("già stati pagati"), "avviso", r);
  verifica((await sc("COMMESSA_ACCONTO"))?.importo === 6582.34, "importo invariato");

  console.log("2. Acconto portato a 5.000: il saldo si ricalcola");
  await dove(modificaImportoRata(fd({ id: acconto.id, importo: "5.000,00".replace(".", "").replace(",", ".") })));
  const a2 = (await sc("COMMESSA_ACCONTO"))!, s2 = (await sc("COMMESSA_SALDO"))!;
  verifica(a2.importo === 5000, "acconto 5.000", a2.importo);
  verifica(a2.stato === "PARZIALE", "acconto ancora parziale", a2.stato);
  verifica(Math.abs(s2.importo - 11747.03) < 0.01, "saldo 11.747,03", s2.importo);
  verifica((await prisma.commessa.findUnique({ where: { id: c.id } }))?.accontoImporto === 5000, "anche nella commessa");

  console.log("3. Acconto portato al già pagato: risulta pagato");
  await dove(modificaImportoRata(fd({ id: acconto.id, importo: "3000" })));
  verifica((await sc("COMMESSA_ACCONTO"))?.stato === "PAGATA", "acconto pagato");
  verifica(Math.abs((await sc("COMMESSA_SALDO"))!.importo - 13747.03) < 0.01, "saldo 13.747,03");

  console.log("4. Rata intermedia modificabile; il saldo segue");
  await dove(aggiungiRataIntermedia(fd({ commessaId: c.id, importo: "2000" })));
  const rata = (await prisma.scadenza.findFirst({ where: { commessaId: c.id, origine: "COMMESSA_RATA_1" } }))!;
  await dove(modificaImportoRata(fd({ id: rata.id, importo: "3500" })));
  verifica((await sc("COMMESSA_RATA_1"))?.importo === 3500, "rata 3.500");
  verifica(Math.abs((await sc("COMMESSA_SALDO"))!.importo - 10247.03) < 0.01, "saldo 10.247,03");

  console.log("5. Importo che azzera il saldo: rifiutato; il saldo non si modifica a mano");
  r = await dove(modificaImportoRata(fd({ id: rata.id, importo: "20000" })));
  verifica(r?.includes("saldo"), "avviso", r);
  const saldoId = (await sc("COMMESSA_SALDO"))!.id;
  await dove(modificaImportoRata(fd({ id: saldoId, importo: "100" })));
  verifica(Math.abs((await sc("COMMESSA_SALDO"))!.importo - 10247.03) < 0.01, "saldo invariato");
  console.log(`\n${ok} ok, ${ko} falliti`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
