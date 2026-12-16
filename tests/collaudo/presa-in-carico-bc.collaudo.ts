// Collaudo: «Prendi in carico nel CRM» di un ordine BConsole (pratica, fatture agganciate, task dalla fase scelta).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/presa-in-carico-bc.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { prendiInCaricoOrdineBC, agganciaOffertaONE, ricaricaRigheDaOrdineBC } from "../../src/app/commesse-actions";
import { sincronizzaScadenzeCommesse } from "../../src/lib/amministrazione/server";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d).replace(/\+/g, " "); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "DocumentoBC","AbbinamentoScadenza","Scadenza","FatturaVendita","TaskPratica","CommessaEvento","FaseCommessa","Commessa","RigaPreventivo","Preventivo","FlussoFase","Utente","Brand","Cliente" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", username: "uperottino", ruolo: "AMMINISTRATORE" } });
  const posatore = await prisma.utente.create({ data: { nome: "Gino Posa", email: "gino@x.it", username: "gino", ruolo: "POSATORE" } });
  await prisma.brand.create({ data: { nome: "P&C" } });
  const pura = await prisma.brand.create({ data: { nome: "Purafonte" } });
  const cliente = await prisma.cliente.create({ data: { nome: "Stefano Giorgini", brandId: pura.id } });
  await prisma.documentoBC.create({ data: { id: "ORD|1268", tipo: "ORDINE", numero: "414/2026", data: new Date("2026-10-30"), clienteId: cliente.id, clienteNome: "GIORGINI STEFANO", agente: "UPE", riferimento: "Depuratore casa", stato: "In corso", imponibile: 2049.18, totale: 2500, marchio: "Purafonte", pagamento: "Bonifico", offertaRif: "851/2026", progetto: "761/26", righe: [{ dsc: "Depuratore osmosi", qta: 1, imponibile: 2049.18, iva: "22%" }] } });
  const fv = await prisma.fatturaVendita.create({ data: { chiave: "BCV|77", numero: "480/FE/2026", data: new Date("2026-10-30"), clienteNome: "GIORGINI STEFANO", clienteId: cliente.id, imponibile: 819.67, totale: 1000, progetto: "761/26", descrizione: "Acconto depuratore" } });
  await prisma.scadenza.create({ data: { tipo: "INCASSO", descrizione: "Fattura 480/FE/2026", controparte: "Giorgini", importo: 1000, pagatoManuale: 1000, stato: "PAGATA", fatturaVenditaId: fv.id, origine: "FATTURA_VENDITA", chiaveImport: "BCV:77" } });
  await prisma.documentoBC.create({ data: { id: "ORD|9", tipo: "ORDINE", numero: "9/2026", clienteId: cliente.id, clienteNome: "GIORGINI STEFANO", imponibile: 100, totale: 122 } });

  g.__utente = posatore;
  let r = await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|1268", fase: "ORDINI", ritorno: `/clienti/${cliente.id}` })));
  verifica(r?.includes("errore=Non hai il permesso") || (await prisma.commessa.count()) === 0, "chi non gestisce le pratiche non può prenderle in carico", r);

  g.__utente = ugo;
  r = await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|1268", fase: "ORDINI", ritorno: `/clienti/${cliente.id}` })));
  const c = await prisma.commessa.findFirst({ where: { ordineBC: "414/2026" }, include: { preventivo: { include: { righe: true } }, tasks: true } });
  verifica(c && r?.includes(`/commesse/${c.id}`), "pratica creata, si apre la sua scheda", r);
  verifica(c?.brandId === pura.id && c.totaleVendita === 2500 && c.accontoIncassato && c.preventivo.confermatoIl && c.preventivo.righe[0]?.testoLibero === "Depuratore osmosi", "marchio, importo, acconto già pagato e righe dell'ordine (offerta bloccata)");
  verifica((await prisma.fatturaVendita.findUnique({ where: { id: fv.id } }))?.commessaId === c?.id, "la fattura BConsole del progetto 761/26 è agganciata alla pratica");
  verifica(c?.tasks.length === 1 && c.tasks[0].faseChiave === "ORDINI" && c.tasks[0].ufficio === "ORDINI", "parte il task all'ufficio ordini (fase scelta)");
  verifica((await prisma.documentoBC.findUnique({ where: { id: "ORD|1268" } }))?.commessaId === c?.id, "l'ordine BConsole ricorda la sua pratica");
  await sincronizzaScadenzeCommesse();
  verifica((await prisma.scadenza.count({ where: { commessaId: c!.id } })) === 0, "nessuna rata automatica doppia: gli incassi arrivano dalle fatture BConsole");
  r = await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|1268", fase: "ORDINI" })));
  verifica(r?.includes(`/commesse/${c!.id}`) && (await prisma.commessa.count()) === 1, "ripremendo si apre la stessa pratica, niente doppioni");

  r = await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|9", fase: "FATT_ACCONTO" })));
  const c2 = await prisma.commessa.findFirst({ where: { ordineBC: "9/2026" }, include: { tasks: true } });
  verifica(c2?.tasks.length === 1 && c2.tasks[0].faseChiave === "FATT_ACCONTO" && !c2.accontoIncassato, "ordine senza fatture: la pratica parte dalla fattura di acconto");

  // progetto BConsole senza ordine importato: si prende in carico dal progetto (Ugo 2/12/2026, Paola Vicini)
  await prisma.progettoBC.deleteMany({});
  const prBC = await prisma.progettoBC.create({ data: { id: "PRJ-51", numero: "51/26", clienteNome: cliente.nome, descrizione: "CHIUSURA PERGOLA", tipologia: "P&C", totaleOfferto: 14579.28, fattureAcquisto: 3000, creatoIl: new Date("2026-02-16") } });
  const fv51 = await prisma.fatturaVendita.create({ data: { chiave: "BCV|51", numero: "51/FE/2026", data: new Date("2026-02-20"), tipoDocumento: "TD02", clienteNome: cliente.nome, imponibile: 5000, iva: 1100, totale: 6100, progetto: "51/26", descrizione: "Acconto" } });
  const { reportProgettoBC } = await import("../../src/lib/commesse/report-economico");
  const rbc = await reportProgettoBC(prBC.id);
  verifica(rbc?.vendutoImponibile === 5000 && rbc.costiTotali === 3000 && rbc.margine === 2000 && (await prisma.commessa.count({ where: { progettoBC: "51/26" } })) === 0, "report economico del progetto BConsole in sola lettura, senza creare la pratica", rbc);
  r = await dove(prendiInCaricoOrdineBC(fd({ progettoId: prBC.id, clienteId: cliente.id, fase: "POSA", ritorno: `/clienti/${cliente.id}?sez=progetti` })));
  const c51 = await prisma.commessa.findFirst({ where: { progettoBC: "51/26" }, include: { pose: true } });
  verifica(c51 && r?.includes(`/commesse/${c51.id}`) && c51.clienteId === cliente.id && c51.totaleImponibile === 14579.28 && c51.pose.some((x) => x.stato === "IN_CORSO"), "progetto BConsole senza ordine: pratica creata in posa, pronta per il fine lavori", r);
  verifica((await prisma.fatturaVendita.findUnique({ where: { id: fv51.id } }))?.commessaId === c51?.id, "le fatture del progetto 51/26 sono agganciate");
  const { reportEconomico } = await import("../../src/lib/commesse/report-economico");
  const rep = await reportEconomico(c51!.id);
  verifica(!!rep && JSON.stringify(rep).includes("51/26") && JSON.stringify(rep).includes("3000"), "il report economico prende i costi del progetto BConsole 51/26", JSON.stringify(rep).slice(0, 600));
  r = await dove(prendiInCaricoOrdineBC(fd({ progettoId: prBC.id, clienteId: cliente.id, fase: "POSA" })));
  verifica(r?.includes(`/commesse/${c51!.id}`) && (await prisma.commessa.count({ where: { progettoBC: "51/26" } })) === 1, "ripremendo si apre la stessa pratica, niente doppioni");

  // l'offerta già fatta in ONE si copia dentro quella della pratica di BConsole (Ugo 22/11/2026)
  const prod = await prisma.preventivo.create({ data: { clienteId: cliente.id, brandId: pura.id, commercialeId: ugo.id, stato: "INVIATO", oggetto: "Osmosi vera", totaleNetto: 2049.18, totaleIva: 450.82, righe: { create: [{ testoLibero: "Depuratore osmosi inversa", quantita: 1, prezzoUnitario: 2049.18, ordine: 0 }] } } });
  const destId = c!.preventivoId;
  r = await dove(agganciaOffertaONE(fd({ commessaId: c!.id, preventivoId: prod.id })));
  const dopo = await prisma.commessa.findUnique({ where: { id: c!.id }, include: { preventivo: { include: { righe: true } } } });
  verifica(dopo?.preventivoId === destId && dopo.preventivo.righe.length === 1 && dopo.preventivo.righe[0].testoLibero === "Depuratore osmosi inversa", "prodotti e prezzi dell'offerta di ONE sono nell'offerta della pratica", r);
  verifica(dopo?.totaleVendita === 2500, "i totali della pratica (BConsole) non cambiano");
  verifica((await prisma.preventivo.findUnique({ where: { id: prod.id } }))?.stato === "INVIATO" && (await prisma.rigaPreventivo.count({ where: { preventivoId: prod.id } })) === 1, "l'offerta di ONE resta com'è");
  verifica((await prisma.rigaOrdine.count({ where: { commessaId: c!.id } })) >= 1, "le righe entrano nel materiale della pratica");
  r = await dove(agganciaOffertaONE(fd({ commessaId: c!.id, preventivoId: destId })));
  verifica(r?.includes("avviso="), "non si copia l'offerta della pratica su se stessa", r);
  // «teniamo solo quella di BConsole e l'altra la cancelliamo»
  const prod2 = await prisma.preventivo.create({ data: { clienteId: cliente.id, brandId: pura.id, commercialeId: ugo.id, stato: "ACCETTATO", confermatoIl: new Date(), totaleNetto: 100, totaleIva: 22, righe: { create: [{ testoLibero: "Altro", quantita: 1, prezzoUnitario: 100, ordine: 0 }] } } });
  const altra = await prisma.commessa.create({ data: { numero: 77, anno: 2026, preventivoId: prod2.id, clienteId: cliente.id, brandId: pura.id, responsabileId: ugo.id, totaleVendita: 122, totaleImponibile: 100, accontoTipo: "ACCONTO", stato: "IN_ATTESA_ACCONTO" } });
  r = await dove(agganciaOffertaONE(fd({ commessaId: c!.id, preventivoId: prod2.id, eliminaAltra: "1" })));
  verifica((await prisma.commessa.findUnique({ where: { id: altra.id } })) === null && (await prisma.commessa.findUnique({ where: { id: c!.id } })) !== null, "l'altra pratica di ONE, ancora vuota, viene cancellata e resta quella di BConsole", r);
  verifica((await prisma.preventivo.findUnique({ where: { id: prod2.id } })) === null && (await prisma.cestino.count({ where: { rifId: prod2.id } })) === 1, "anche l'offerta di ONE è cancellata e finisce nel cestino");

  // Villa Veziano (Ugo 16/12/2026): progetto con ordine importato di più righe → la pratica nasce con tutte le righe dell'ordine
  await prisma.progettoBC.create({ data: { id: "PRJ-694", numero: "694/26", clienteNome: cliente.nome, descrizione: "Vetrate Rif.prev. n.734/2026", tipologia: "P&C", totaleOfferto: 10000 } });
  const righeVetrate = [
    { dsc: "SCINTILLA VETRATA 2300x3000 COLORE TELAIO BIANCO", qta: 6.9, imponibile: 4416 },
    { dsc: "SCINTILLA VETRATA 5300x2200 COLORE TELAIO ANTRACITE", qta: 11.66, imponibile: 7462.4 },
    { dsc: "FISSO/POLI TIMPANO POLICARBONATO 4700x200", qta: 4.7, imponibile: 987 },
  ];
  await prisma.documentoBC.create({ data: { id: "ORD|338", tipo: "ORDINE", numero: "338/2026", clienteId: cliente.id, clienteNome: cliente.nome, imponibile: 12865.4, totale: 14151.94, progetto: "694/26", righe: righeVetrate } });
  r = await dove(prendiInCaricoOrdineBC(fd({ progettoId: "PRJ-694", clienteId: cliente.id, fase: "ORDINI" })));
  const c694 = await prisma.commessa.findFirst({ where: { ordineBC: "338/2026" }, include: { preventivo: { include: { righe: true } } } });
  verifica(c694 && c694.preventivo.righe.length === 3 && c694.totaleImponibile === 12865.4, "progetto con ordine importato: la pratica ha tutte le righe dell'ordine", { r, n: c694?.preventivo.righe.length });
  verifica((await prisma.documentoBC.findUnique({ where: { id: "ORD|338" } }))?.commessaId === c694?.id, "l'ordine ricorda la sua pratica");

  // pratica già creata con una riga sola (dal progetto): «Ricarica le righe» porta quelle dell'ordine
  await prisma.progettoBC.create({ data: { id: "PRJ-700", numero: "700/26", clienteNome: cliente.nome, descrizione: "Vetrate vecchia pratica", tipologia: "P&C", totaleOfferto: 1000 } });
  await dove(prendiInCaricoOrdineBC(fd({ progettoId: "PRJ-700", clienteId: cliente.id, fase: "ORDINI" })));
  const c700 = await prisma.commessa.findFirst({ where: { progettoBC: "700/26" }, include: { preventivo: { include: { righe: true } } } });
  verifica(c700?.preventivo.righe.length === 1, "senza ordine importato la pratica ha la riga unica del progetto");
  await prisma.documentoBC.create({ data: { id: "ORD|701", tipo: "ORDINE", numero: "701/2026", clienteId: cliente.id, clienteNome: cliente.nome, imponibile: 300, totale: 366, progetto: "700/26", righe: [{ dsc: "Vetrata A", qta: 1, imponibile: 100 }, { dsc: "Vetrata B", qta: 2, imponibile: 200 }] } });
  r = await dove(ricaricaRigheDaOrdineBC(fd({ commessaId: c700!.id })));
  const d700 = await prisma.commessa.findUnique({ where: { id: c700!.id }, include: { preventivo: { include: { righe: true } } } });
  verifica(r?.includes("ok=") && d700?.preventivo.righe.length === 2 && d700.totaleImponibile === 300 && d700.totaleVendita === 366, "ricarica le righe dall'ordine BConsole e riallinea i totali", { r, n: d700?.preventivo.righe.length });
  verifica((await prisma.rigaOrdine.count({ where: { commessaId: c700!.id } })) >= 2, "le righe entrano nel materiale");
  r = await dove(ricaricaRigheDaOrdineBC(fd({ commessaId: c700!.id })));
  verifica((await prisma.rigaPreventivo.count({ where: { preventivoId: c700!.preventivoId } })) === 2, "rilanciata non crea doppioni");
  console.log(`\n${ok} verifiche riuscite, ${ko} fallite`);
}
main().catch((e) => { console.error(e); ko++; }).finally(async () => { await prisma.$disconnect(); process.exit(ko ? 1 : 0); });
