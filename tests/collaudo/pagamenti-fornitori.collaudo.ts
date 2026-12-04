// Collaudo: pagamento dei fornitori fra la conferma dell'ordine e il magazzino (Ugo 2/12/2026).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/pagamenti-fornitori.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { prendiInCaricoOrdineBC } from "../../src/app/commesse-actions";
import { registraConfermaFornitore } from "../../src/app/ordini-actions";
import { impostaRateOrdine, saltaPagamentoOrdine, togliRataOrdine, modificaRataOrdine, modificaPrezzoOrdine, impostaIvaFornitore } from "../../src/app/pagamenti-fornitori-actions";
import { registraPagamento } from "../../src/app/pagamenti-actions";
import { ordiniTuttiInviati } from "../../src/lib/pratica/avanzamenti";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d).replace(/\+/g, " "); } };
const aperto = (commessaId: string, fase: string) => prisma.taskPratica.findFirst({ where: { commessaId, faseChiave: fase, completatoIl: null } });

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "DocumentoBC","AbbinamentoScadenza","MovimentoFinanziario","ContoFinanziario","Scadenza","FatturaVendita","RigaOrdine","OrdineFornitore","Soggetto","TaskPratica","CommessaEvento","FaseCommessa","Commessa","RigaPreventivo","Preventivo","FlussoFase","Utente","Brand","Cliente" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", username: "uperottino", ruolo: "AMMINISTRATORE" } });
  const brand = await prisma.brand.create({ data: { nome: "P&C" } });
  const cliente = await prisma.cliente.create({ data: { nome: "Rossella Coratella", brandId: brand.id } });
  const forn = await prisma.soggetto.create({ data: { ragioneSociale: "Lucilla Srl", ruoli: ["FORNITORE"] } });
  const forn2 = await prisma.soggetto.create({ data: { ragioneSociale: "Il Mastro", ruoli: ["FORNITORE"] } });
  const conto = await prisma.contoFinanziario.create({ data: { nome: "Banca BPER P&C", tipo: "BANCA", dataSaldoIniziale: new Date("2026-01-01") } });
  for (const [id, n] of [["ORD|1", "1/2026"], ["ORD|2", "2/2026"]]) await prisma.documentoBC.create({ data: { id, tipo: "ORDINE", numero: n, clienteId: cliente.id, clienteNome: "CORATELLA ROSSELLA", imponibile: 5000, totale: 6100, marchio: "P&C" } });
  g.__utente = ugo;
  await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|1", fase: "ORDINI" })));
  await dove(prendiInCaricoOrdineBC(fd({ docId: "ORD|2", fase: "ORDINI" })));
  const [c1, c2] = await prisma.commessa.findMany({ orderBy: { createdAt: "asc" } });

  const nuovoOrdine = async (commessaId: string, fornitoreId: string, numero: number) => {
    const o = await prisma.ordineFornitore.create({ data: { numero, anno: 2026, fornitoreId, commessaId, stato: "INVIATO", inviatoIl: new Date() } });
    await prisma.rigaOrdine.create({ data: { commessaId, descrizione: `Pergola ${numero}`, ordinato: true, ordineFornitoreId: o.id, costoPrevisto: 1000 } });
    return o;
  };
  // pratica 1: un ordine con acconto 30% e saldo 70% prima della spedizione
  const o1 = await nuovoOrdine(c1.id, forn.id, 1);
  await ordiniTuttiInviati(c1.id);
  verifica(!(await aperto(c1.id, "ORDINI")) && await aperto(c1.id, "PAG_FORNITORI") && !(await aperto(c1.id, "MAGAZZINO")), "ordini inviati: il task passa all'amministrazione «Pagamento fornitori», non ancora al magazzino");
  const ff = await prisma.flussoFase.findUnique({ where: { chiave: "ORDINI" } });
  verifica(ff?.prossimaChiave === "PAG_FORNITORI", "nel flusso dopo l'ufficio ordini c'è il pagamento fornitori", ff?.prossimaChiave);

  await registraConfermaFornitore(fd({ id: o1.id, totaleConfermato: "1000", consegnaConfermata: "2026-12-30" })).catch(() => null);
  verifica(await aperto(c1.id, "PAG_FORNITORI"), "confermato ma senza rate: il passaggio resta aperto");
  let r = await dove(impostaRateOrdine(fd({ ordineId: o1.id, modello: "ACCONTO_30_70", iva: "22", metodo: "BONIFICO", ritorno: "/amministrazione/pagamenti-fornitori" })));
  const rate = await prisma.scadenza.findMany({ where: { ordineFornitoreId: o1.id }, orderBy: { importo: "asc" } });
  verifica(r?.includes("ok=") && rate.length === 2 && rate[0].importo === 366 && rate[1].importo === 854 && rate[0].momentoPagamento === "ORDINE" && rate[1].momentoPagamento === "PRIMA_SPEDIZIONE" && rate.every((x) => x.tipo === "PAGAMENTO" && x.soggettoId === forn.id && x.commessaId === c1.id), "30% + 70% sul confermato con IVA: 366 € + 854 € nello scadenzario come pagamenti al fornitore", { r, rate: rate.map((x) => [x.importo, x.momentoPagamento]) });
  r = await dove(registraPagamento(fd({ scadenzaId: rate[0].id, data: "2026-12-02", metodo: "BONIFICO", importo: "366", contoId: conto.id, ritorno: "/x" })));
  verifica(await aperto(c1.id, "PAG_FORNITORI"), "pagato l'acconto: resta da pagare il saldo prima della spedizione", r);
  r = await dove(impostaRateOrdine(fd({ ordineId: o1.id, modello: "TUTTO_PRIMA", ritorno: "/x" })));
  verifica(r?.includes("errore=") && (await prisma.scadenza.count({ where: { ordineFornitoreId: o1.id } })) === 2, "con un pagamento già registrato le rate non si rifanno con lo schema pronto", r);
  r = await dove(togliRataOrdine(fd({ scadenzaId: rate[0].id, ritorno: "/x" })));
  verifica(r?.includes("errore="), "una rata già pagata non si toglie", r);
  r = await dove(registraPagamento(fd({ scadenzaId: rate[1].id, data: "2026-12-20", metodo: "RIBA", importo: "854", contoId: conto.id, ritorno: "/x" })));
  verifica(!(await aperto(c1.id, "PAG_FORNITORI")) && await aperto(c1.id, "MAGAZZINO"), "pagato anche il saldo: il task passa da solo al magazzino", r);
  verifica(r?.includes("Pagamento fornitori"), "il messaggio dice che la pratica è avanzata", r);

  // pratica 2: un ordine tutto a fattura e uno che prosegue senza pagamento
  const a = await nuovoOrdine(c2.id, forn.id, 2);
  const b = await nuovoOrdine(c2.id, forn2.id, 3);
  await ordiniTuttiInviati(c2.id);
  await registraConfermaFornitore(fd({ id: a.id, totaleConfermato: "500" })).catch(() => null);
  await dove(impostaRateOrdine(fd({ ordineId: a.id, modello: "TUTTO_FATTURA", ritorno: "/x" })));
  verifica(await aperto(c2.id, "PAG_FORNITORI"), "un ordine a fattura e l'altro non ancora confermato: il passaggio resta aperto");
  await registraConfermaFornitore(fd({ id: b.id, totaleConfermato: "200" })).catch(() => null);
  r = await dove(saltaPagamentoOrdine(fd({ ordineId: b.id, ritorno: "/x" })));
  verifica(r?.includes("errore=") && await aperto(c2.id, "PAG_FORNITORI"), "senza motivo non si prosegue senza pagamento", r);
  r = await dove(saltaPagamentoOrdine(fd({ ordineId: b.id, motivo: "conto aperto col fornitore", ritorno: "/x" })));
  const ob = await prisma.ordineFornitore.findUnique({ where: { id: b.id } });
  verifica(ob?.pagamentoSaltatoIl && ob.pagamentoSaltatoMotivo === "conto aperto col fornitore" && ob.pagamentoSaltatoDaNome === "Ugo Perottino", "«prosegui senza pagamento» resta scritto con motivo e nome");
  verifica(!(await aperto(c2.id, "PAG_FORNITORI")) && await aperto(c2.id, "MAGAZZINO"), "a fattura + senza pagamento: la pratica passa al magazzino");

  // Debora: modifica del prezzo e delle rate, fornitore estero senza IVA
  const estero = await prisma.soggetto.create({ data: { ragioneSociale: "C3 SYSTEMS, S.L.", ruoli: ["FORNITORE"] } });
  const oe = await nuovoOrdine(c2.id, estero.id, 4);
  await registraConfermaFornitore(fd({ id: oe.id, totaleConfermato: "1000" })).catch(() => null);
  await dove(impostaRateOrdine(fd({ ordineId: oe.id, modello: "ACCONTO_50_50", metodo: "BONIFICO", ritorno: "/x" })));
  let re = await prisma.scadenza.findMany({ where: { ordineFornitoreId: oe.id }, orderBy: { importo: "asc" } });
  verifica(re.length === 2 && re.every((x) => x.importo === 500), "fornitore estero (S.L.): rate senza IVA in automatico", re.map((x) => x.importo));
  r = await dove(modificaPrezzoOrdine(fd({ ordineId: oe.id, totale: "900", ritorno: "/x" })));
  verifica(r?.includes("errore="), "il prezzo non cambia senza il motivo", r);
  r = await dove(modificaPrezzoOrdine(fd({ ordineId: oe.id, totale: "900", motivo: "sconto sul trasporto", ritorno: "/x" })));
  verifica((await prisma.ordineFornitore.findUnique({ where: { id: oe.id } }))?.totaleConfermato === 900, "nuovo prezzo del fornitore salvato", r);
  r = await dove(modificaRataOrdine(fd({ scadenzaId: re[1].id, importo: "400", data: "2026-12-30", motivo: "sconto sul trasporto", ritorno: "/x" })));
  const rm = await prisma.scadenza.findUnique({ where: { id: re[1].id } });
  verifica(rm?.importo === 400 && rm.dataScadenza?.toISOString().startsWith("2026-12-30") && /sconto sul trasporto/.test(rm.note ?? ""), "rata modificata: importo, data e motivo nelle note", rm);
  await dove(registraPagamento(fd({ scadenzaId: re[0].id, data: "2026-12-05", metodo: "BONIFICO", importo: "300", contoId: conto.id, ritorno: "/x" })));
  r = await dove(modificaRataOrdine(fd({ scadenzaId: re[0].id, importo: "200", ritorno: "/x" })));
  verifica(r?.includes("errore=") && (await prisma.scadenza.findUnique({ where: { id: re[0].id } }))?.importo === 500, "una rata non scende sotto quanto già pagato", r);
  r = await dove(modificaRataOrdine(fd({ scadenzaId: re[0].id, importo: "300", ritorno: "/x" })));
  verifica((await prisma.scadenza.findUnique({ where: { id: re[0].id } }))?.stato === "PAGATA", "abbassata al pagato: la rata risulta pagata");
  await dove(impostaIvaFornitore(fd({ soggettoId: forn2.id, iva: "0", ritorno: "/x" })));
  verifica((await prisma.soggetto.findUnique({ where: { id: forn2.id } }))?.ivaAcquisti === 0, "IVA del fornitore scelta a mano (senza IVA)");
  console.log(`\n${ok} verifiche riuscite, ${ko} fallite`);
}
main().catch((e) => { console.error(e); ko++; }).finally(async () => { await prisma.$disconnect(); process.exit(ko ? 1 : 0); });
