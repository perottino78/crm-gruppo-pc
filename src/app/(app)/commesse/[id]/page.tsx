export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { Fragment } from "react";
import Link from "next/link";
import { eMarchioPurafonte } from "@/lib/purafonte/filtri-server";
import { costiMaterialeCommesse } from "@/lib/ordini/server";
import CaricaRilievo from "@/components/commesse/CaricaRilievo";
import { verbaleDiPartenza } from "@/lib/rilievo/verbale";
import ModuloScheda from "@/components/ordini/ModuloScheda";
import { creaSchedaDaRilievo, salvaLegnoInPratica, salvaAngolariInPratica } from "@/app/schede-produzione-actions";
import { assicuraModelliPronti } from "@/lib/ordini/schede-server";
import { assicuraArticoliLegno } from "@/lib/ordini/legno-server";
import { valoriAngolari } from "@/lib/ordini/angolari";
import { labelBreveTipologia } from "@/lib/prodotti";
import { notFound } from "next/navigation";
import AvvisoMaterialeDaOrdinare from "@/components/commesse/AvvisoMaterialeDaOrdinare";
import OrdiniPerFornitore from "@/components/commesse/OrdiniPerFornitore";
import MaterialeCommessa from "@/components/magazzino/MaterialeCommessa";
import Documenti from "@/components/documenti/Documenti";
import MaterialeIntervento from "@/components/commesse/MaterialeIntervento";
import { soloAttivi } from "@/lib/utenti/stato";
import { puoGestireOrdini, puoModuloRilievo, EMAIL_ORDINI } from "@/lib/ordini/server";
import { creaOrdineDaRighe, impostaFornitoreRiga } from "@/app/ordini-actions";
import FornitoreRiga from "@/components/commesse/FornitoreRiga";
import { creaProgetto, confermaMaterialeProgetto, aggiungiCorrelato, salvaConsegnaPrevista, complementoDaListino, complementoDaListinoPerMisura, spostaRigheProgetto, taskDaRighe, eliminaRigheMateriale, confermaFotoAmbiente, cambiaMarchioCommessa } from "@/app/commesse-actions";
import BarraAzioniMateriale from "@/components/commesse/BarraAzioniMateriale";
import FotoProgetto from "@/components/commesse/FotoProgetto";
import { agganciaOffertaONE, ricaricaRigheDaOrdineBC } from "@/app/commesse-actions";
import { righeDaOrdiniBC } from "@/lib/commesse/ordini-bc";
import { aggiungiCicloFiltriAction } from "@/app/filtri-actions";
import { scegliTaskDoppi } from "@/lib/pratica/task-doppi";
import AzioniRigaMateriale from "@/components/commesse/AzioniRigaMateriale";
import PercorsoProgetto from "@/components/commesse/PercorsoProgetto";
import { percorsoDiCommessa } from "@/lib/progetti/percorso-server";
import SelettoreProdotto from "@/components/SelettoreProdotto";
import { tassonomiaListino } from "@/lib/listini/tassonomia";
import { labelCalcolo } from "@/lib/listini/kit";
import { UFFICI, nomeUfficio, STATI_CHIUSI } from "@/lib/flusso";
import { passiDiCommessa } from "@/lib/pratica/passi-server";
import { passoDaMostrare, passoPrecedente, type ChiavePasso } from "@/lib/pratica/passi";
import { BarraPassi, TestataPasso } from "@/components/commesse/PercorsoPratica";
import PannelloApertura from "@/components/commesse/PannelloApertura";
import { getCurrentUser, isAmministratore } from "@/lib/auth";
import { puoSbloccareRilievo } from "@/lib/permessi/catalogo";
import {
  aggiornaCondizioniAcconto,
  registraIncassoAcconto,
  annullaIncassoAcconto,
  aggiungiRataIntermedia,
  togliRataIntermedia,
  chiediSbloccoRilievo,
  sbloccaRilievo,
  inviaRingraziamentoAcconto,
  aggiornaFinanziamento,
  programmaRilievo,
  registraFatturaAcconto,
  registraBenvenuto,
  annullaRilievo,
  aggiungiNotaCommessa,
  generaFasiStandard,
  aggiungiFase,
  assegnaFase,
  chiudiFase,
  riapriFase,
  generaRigheOrdine,
  aggiornaRigaOrdine,
  aggiungiCostoManuale,
  duplicaComplementoRiga,
  modificaComplementoRiga,
  eliminaComplementoRiga,
  rimandaRighe,
  riprendiRighe,
  eliminaCostoManuale,
  programmaPosa,
  annullaPosa,
  avviaPosa,
  caricaFotoPosa,
  completaPosa,
  aggiungiMaterialeIntervento,
  togliMaterialeIntervento,
  registraSaldo,
  annullaSaldo,
  confermaGiornoPosa,
  chiudiCommessa,
  riapriCommessa,
  segnaRecensioneRichiesta,
  creaAssistenza,
  aggiornaAssistenza,
} from "@/app/commesse-actions";
import { STATI_COMMESSA, numeroCommessa, eur, statoConsegna } from "@/lib/commesse";
import TaskCard from "@/components/TaskCard";
import { creaTaskManuale, avviaFlussoCommessa, salvaCostoTask } from "@/app/flusso-actions";
import CostoLavoroTask from "@/components/commesse/CostoLavoroTask";
import { puoVedereReportEconomico } from "@/lib/commesse/report-economico";
import FotoRilievo from "@/components/FotoRilievo";
import FirmaCliente from "@/components/FirmaCliente";
import KitCliente from "@/components/commesse/KitCliente";
import ApriDaAncora from "@/components/ApriDaAncora";
import CaricaDocumenti from "@/components/documenti/CaricaDocumenti";
import { documentiDi } from "@/lib/documenti/server";
import { METODI_PAGAMENTO } from "@/lib/amministrazione/pagamenti";
import { TIPI_INTERVENTO, nomeIntervento, eAperto } from "@/lib/pratica/interventi";
import { perInput, chiaveGiorno } from "@/lib/calendario/tempo";
import DateFineLavoriFiltri from "@/components/purafonte/DateFineLavoriFiltri";
import { statoSogliaRilievo } from "@/lib/pratica/soglia-server";
import { mancaAllaSoglia } from "@/lib/pratica/soglia";
import ScadenzarioPratica from "@/components/commesse/ScadenzarioPratica";
import { ordinaPassaggi } from "@/lib/pratica/ordina-passaggi";
import { ricalcolaStatoCommessa } from "@/lib/pratica/stato-server";
import { residuoScadenza } from "@/lib/amministrazione/server";
import { puo } from "@/lib/permessi/catalogo";
import SelectAutoInvio from "@/components/SelectAutoInvio";
import { causaleIncasso, fatturaPer } from "@/lib/amministrazione/causale";

const inp = "border border-neutral-300 rounded px-2 py-1.5 text-sm";

export default async function CommessaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ int?: string; t?: string; intOk?: string; intErr?: string; avviso?: string; fatto?: string; avvisoRilievo?: string; fattoMateriale?: string; kitOk?: string; kitErrore?: string; pok?: string; pav?: string; passo?: string; scheda?: string; okScheda?: string; erroreScheda?: string; carica?: string; salvato?: string }> }) {
  const { id } = await params;
  const { int: intSel, t: intT, intOk, intErr, avviso, fatto, avvisoRilievo, fattoMateriale, kitOk, kitErrore, pok, pav, passo, scheda, okScheda, erroreScheda, carica, salvato } = await searchParams;
  const utente = await getCurrentUser();
  const c = await prisma.commessa.findUnique({
    where: { id },
    include: {
      cliente: true,
      brand: true,
      preventivo: true,
      responsabile: true,
      rilievi: { include: { tecnico: true, allegati: { select: { id: true, nome: true } } }, orderBy: { dataOra: "desc" } },
      eventi: { orderBy: { createdAt: "desc" } },
      fasi: { orderBy: { ordine: "asc" } },
      tasks: { orderBy: { createdAt: "desc" } },
      righeOrdine: { orderBy: { createdAt: "asc" }, include: { ordineFornitore: { select: { id: true, numero: true, anno: true, stato: true } } } },
      costiManuali: { orderBy: { data: "asc" } },
      assistenze: { orderBy: { createdAt: "desc" } },
      pose: { include: { foto: { select: { id: true, nome: true, categoria: true }, orderBy: { createdAt: "asc" } } }, orderBy: { dataInizio: "desc" } },
    },
  });
  if (!c) notFound();
  const righeOfferta = c.righeOrdine.length ? [] : await prisma.rigaPreventivo.findMany({ where: { preventivoId: c.preventivoId }, include: { prodotto: { select: { tipologia: true, colore: true } } }, orderBy: [{ ordine: "asc" }, { id: "asc" }] });
  const [tecnici, fornitori, soggettiOperativi] = await Promise.all([
    prisma.utente.findMany({ orderBy: { nome: "asc" } }),
    prisma.soggetto.findMany({ where: { attivo: true, ruoli: { has: "FORNITORE" } }, orderBy: { ragioneSociale: "asc" } }),
    prisma.soggetto.findMany({ where: { attivo: true, OR: [{ ruoli: { has: "POSATORE_ESTERNO" } }, { ruoli: { has: "TECNICO_INTERNO" } }] }, orderBy: { ragioneSociale: "asc" } }),
  ]);
  const nContratto = await prisma.documento.count({
    where: { cartella: "Contratto firmato", OR: [{ entita: "COMMESSA", entitaId: c.id }, { entita: "PREVENTIVO", entitaId: c.preventivoId }] },
  });
  const righePrev = await prisma.rigaPreventivo.findMany({ where: { preventivoId: c.preventivoId }, include: { optionali: true } });
  const venditaRiga = (rid?: string | null) => {
    const r = righePrev.find((x) => x.id === rid);
    return r ? (r.prezzoUnitario + r.optionalPrezzo) * r.quantita : null;
  };
  const costoOrarioUtente = (uid?: string | null) =>
    soggettiOperativi.find((x) => x.utenteId && x.utenteId === uid)?.costoOrario ?? "";

  // Scheda costi a scalare: movimenti in ordine cronologico con residuo progressivo
  const haAcquistiTotali = c.costiManuali.some((m) => m.categoria === "ACQUISTO_MATERIALE");
  const totaleAcquisti = c.costiManuali.filter((m) => m.categoria === "ACQUISTO_MATERIALE").reduce((t, m) => t + m.importo, 0);
  const fornitoriLista = fornitori.map((f) => ({ id: f.id, ragioneSociale: f.ragioneSociale }));
  // file del rilievo del progetto, da consultare quando si ordina il materiale di un intervento (Ugo 1/12/2026)
  const fileRilievoProgetto = c.assistenze.length ? await prisma.documento.findMany({ where: { entita: "COMMESSA", entitaId: c.id, cartella: { in: ["Rilievi misura", "Foto rilievi", "Schede produzione"] } }, select: { id: true, nome: true, cartella: true }, orderBy: { createdAt: "asc" } }) : [];
  // modulo del fornitore al «Carica rilievo» (Ugo 20/11/2026): modelli, legno e angolari già nel materiale, schede già salvate
  const mostraModulo = puoModuloRilievo(utente, c.rilievi.map((x) => x.tecnicoId)) && c.rilievi.some((x) => x.stato !== "ANNULLATO");
  const fornitoriModulo = [...new Map([
    ...c.righeOrdine.filter((r) => r.fornitoreId && !r.ordineFornitoreId && !r.codice?.startsWith("LEGNO-") && !r.codice?.startsWith("ANGALL-")).map((r) => [r.fornitoreId!, r.fornitoreNome ?? "Fornitore"] as const),
  ]).entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome));
  let moduloDati: { modelli: { id: string; nome: string; html: string; fornitore: string | null; fornitoreId: string | null }[]; legniPratica: { codice: string | null; quantita: number }[]; salvate: { id: string; nome: string; createdAt: Date; caricatoDaNome: string | null }[] } | null = null;
  if (mostraModulo) {
    await assicuraModelliPronti();
    await assicuraArticoliLegno();
    const [modelli, legniPratica, salvate] = await Promise.all([
      prisma.schedaProduzioneModello.findMany({ where: { attivo: true }, include: { fornitore: { select: { ragioneSociale: true } } }, orderBy: { nome: "asc" } }),
      prisma.rigaOrdine.findMany({ where: { commessaId: c.id, ordineFornitoreId: null, OR: [{ codice: { startsWith: "LEGNO-" } }, { codice: { startsWith: "ANGALL-" } }] }, select: { codice: true, quantita: true } }),
      prisma.documento.findMany({ where: { entita: "COMMESSA", entitaId: c.id, cartella: "Schede produzione" }, select: { id: true, nome: true, createdAt: true, caricatoDaNome: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    ]);
    moduloDati = { modelli: modelli.map((m) => ({ id: m.id, nome: m.nome, html: m.html, fornitore: m.fornitore?.ragioneSociale ?? null, fornitoreId: m.fornitoreId })), legniPratica, salvate };
  }
  const consegna = statoConsegna(c.consegnaPrevista, c.stato);
  const [tassonomia, progettiCliente, tuttiBrand] = await Promise.all([
    tassonomiaListino(c.brandId),
    prisma.commessa.findMany({ where: { clienteId: c.clienteId, id: { not: c.id }, stato: { notIn: ["CHIUSA", "ANNULLATA"] } }, include: { preventivo: { select: { oggetto: true } }, brand: { select: { nome: true } } }, orderBy: [{ anno: "desc" }, { numero: "desc" }] }),
    prisma.brand.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ]);
  const altriProgetti = progettiCliente.map((p) => ({ id: p.id, nome: `${numeroCommessa(p)} · ${p.brand.nome}${p.preventivo.oggetto ? ` · ${p.preventivo.oggetto}` : ""}`.slice(0, 70) }));
  // nel rilievo: il materiale già nella pratica, o (prima del rilievo) le righe dell'offerta del commerciale
  const materialeOfferta = c.righeOrdine.length
    ? c.righeOrdine.map((r) => ({ descrizione: r.descrizione, quantita: r.quantita, complemento: r.complemento, fornitore: r.fornitoreNome }))
    : righeOfferta.map((r) => ({ descrizione: r.testoLibero ?? (r.prodotto ? `${labelBreveTipologia(r.prodotto.tipologia) || r.prodotto.tipologia.replace(/_/g, " ")}${r.prodotto.colore ? ` — ${r.prodotto.colore}` : ""}${r.misuraLarghezza && r.misuraAltezza ? ` (${r.misuraLarghezza}×${r.misuraAltezza})` : ""}` : "Riga"), quantita: r.quantita, complemento: false, fornitore: null }));
  // distinta base: correlati facoltativi ancora da proporre
  const conProdotto = c.righeOrdine.filter((r) => r.prodottoId && !r.kitDiId);
  const prodottiRighe = conProdotto.length ? await prisma.prodotto.findMany({ where: { id: { in: conProdotto.map((r) => r.prodottoId!) } }, select: { id: true, brandId: true, tipologia: true } }) : [];
  const facoltativi = prodottiRighe.length ? await prisma.componenteKit.findMany({ where: { facoltativo: true, OR: prodottiRighe.map((p) => ({ brandId: p.brandId, tipologia: p.tipologia })) }, orderBy: { ordine: "asc" } }) : [];
  const correlatiSuggeriti = conProdotto.flatMap((r) => {
    const p = prodottiRighe.find((x) => x.id === r.prodottoId);
    return facoltativi.filter((k) => p && k.brandId === p.brandId && k.tipologia === p.tipologia)
      .filter((k) => !c.righeOrdine.some((x) => x.kitDiId === r.id && x.descrizione === k.descrizione))
      .map((k) => ({ rigaId: r.id, componenteId: k.id, descrizione: k.descrizione, madre: r.descrizione, come: `${String(k.quantita).replace(".", ",")} ${labelCalcolo(k.calcolo)}` }));
  });
  const nomeRiga = new Map(c.righeOrdine.map((r) => [r.id, r.descrizione]));
  // materiale della pratica, raggruppato per fornitore (così si spuntano insieme le righe dello stesso fornitore)
  // (i pezzi del kit stanno subito sotto il loro prodotto)
  const radici = c.righeOrdine.filter((r) => !r.kitDiId || !nomeRiga.has(r.kitDiId)).sort((a, b) => (a.fornitoreNome ?? "~").localeCompare(b.fornitoreNome ?? "~"));
  const materialeTutto = radici.flatMap((r) => [r, ...c.righeOrdine.filter((k) => k.kitDiId === r.id)]);
  // ordine già inviato (o riga segnata ordinata / dal magazzino): esce da «da ordinare» e non si modifica più
  const giaOrdinata = (r: (typeof materialeTutto)[number]) => r.daMagazzino || r.ordinato || (!!r.ordineFornitore && r.ordineFornitore.stato !== "BOZZA" && r.ordineFornitore.stato !== "ANNULLATO");
  const nonOrdinate = materialeTutto.filter((r) => !giaOrdinata(r));
  // «da ordinare più avanti»: righe messe da parte (es. aspetto le misure definitive di produzione)
  const materialeRimandato = nonOrdinate.filter((r) => !!r.rimandataIl);
  const materialePratica = nonOrdinate.filter((r) => !r.rimandataIl);
  const materialeOrdinato = materialeTutto.filter(giaOrdinata);
  // materiale: righe con costo reale, totali confermati dal fornitore (finché non arriva la fattura), modo rapido
  const materiale = (await costiMaterialeCommesse([c.id])).get(c.id) ?? { voci: [], righeSenzaCosto: 0 };
  type Mov = { data: Date; voce: string; tipo: string; importo: number };
  const movimenti: Mov[] = [
    ...c.fasi.filter((f) => f.stato === "CHIUSA" && f.costoTotale > 0).map((f) => ({ data: f.chiusaIl ?? f.createdAt, voce: `Fase: ${f.nome}${f.assegnatoNome ? " (" + f.assegnatoNome + ")" : ""}`, tipo: "Manodopera", importo: f.costoTotale })),
    ...c.tasks.filter((t) => t.costoLavoro > 0).map((t) => ({ data: t.completatoIl ?? t.createdAt, voce: `Fase: ${t.titolo}${t.lavoroDaNome ? " (" + t.lavoroDaNome + ")" : ""} · ${t.minuti} min`, tipo: "Manodopera", importo: t.costoLavoro })),
    ...materiale.voci,
    ...c.costiManuali.map((m) => ({ data: m.data, voce: m.descrizione, tipo: m.categoria === "ALTRO" ? "Altro" : m.categoria === "ACQUISTO_MATERIALE" ? "Materiale (totale)" : m.categoria === "FATTURA_FORNITORE" ? "Fattura fornitore" : m.categoria, importo: m.importo })),
  ].sort((a, b) => a.data.getTime() - b.data.getTime());
  const totaleCosti = movimenti.reduce((t, m) => t + m.importo, 0);
  const margine = c.totaleImponibile - totaleCosti;
  const marginePerc = c.totaleImponibile > 0 ? (margine / c.totaleImponibile) * 100 : 0;
  const righeSenzaCosto = materiale.righeSenzaCosto;
  const fasiAperte = c.fasi.filter((f) => f.stato !== "CHIUSA").length;
  let residuo = c.totaleImponibile;
  const admin = isAmministratore(utente);
  const gestoreIncassi = admin || utente?.ruolo === "AMMINISTRATIVO";
  const finanz = c.accontoTipo === "FINANZIAMENTO";
  // il rilievo parte con il 50% incassato, il finanziamento approvato o lo sblocco dell'amministratore (Debora 21/11/2026)
  const soglia = await statoSogliaRilievo(c.id);
  const viaLibera = !!soglia?.viaLibera;
  // pagamento non arrivato, casi estremi (Ugo 03/12/2026): amministratore e Debora sbloccano subito, gli altri vedono il pulsante ma chiedono a loro
  const puoSblocco = puoSbloccareRilievo(utente);
  const dataIt = (d: Date) => d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" });
  const sbloccoRilievo = viaLibera ? null : (
    <div className="mt-2 flex flex-col gap-1">
      {c.rilievoSbloccoRichiestoIl && <span>🔓 Sblocco chiesto il {dataIt(c.rilievoSbloccoRichiestoIl)}{c.rilievoSbloccoMotivo ? `: ${c.rilievoSbloccoMotivo}` : ""}.{!puoSblocco && " In attesa dell'amministratore."}</span>}
      {puoSblocco ? (
        <form action={sbloccaRilievo} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="commessaId" value={c.id} />
          {!c.rilievoSbloccoRichiestoIl && <input name="motivo" placeholder="Motivo (facoltativo), es. cliente storico, paga alla consegna" className={`${inp} flex-1 min-w-56`} />}
          <button className="btn-3d btn-3d-orange text-xs px-3 py-1.5">🔓 Sblocca il rilievo senza pagamento</button>
        </form>
      ) : !c.rilievoSbloccoRichiestoIl && (
        <form action={chiediSbloccoRilievo} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="commessaId" value={c.id} />
          <input name="motivo" required placeholder="Perché fissare il rilievo lo stesso? es. cliente storico, paga alla consegna" className={`${inp} flex-1 min-w-56`} />
          <button className="btn-3d btn-3d-outline text-xs px-3 py-1.5">🔓 Sblocca il rilievo senza pagamento (chiedi agli amministratori)</button>
        </form>
      )}
    </div>
  );
  // incasso arrivato da una strada che non ha riallineato lo stato (scadenzario, fattura agganciata…): «In attesa acconto» → «Rilievo da programmare»
  let statoCommessa = c.stato;
  if (c.stato === "IN_ATTESA_ACCONTO" && viaLibera) {
    await ricalcolaStatoCommessa(c.id).catch(() => undefined);
    statoCommessa = (await prisma.commessa.findUnique({ where: { id: c.id }, select: { stato: true } }))?.stato ?? c.stato;
  }
  const stato = STATI_COMMESSA[statoCommessa] ?? { label: statoCommessa, cls: "bg-neutral-200" };
  // Purafonte non ha il rilievo: prima delle foto dell'ambiente lo stato dice «Foto da caricare» (Ugo 5/12/2026)
  const statoMostrato = eMarchioPurafonte(c.brand.nome) && ["RILIEVO_DA_PROGRAMMARE", "RILIEVO_PROGRAMMATO"].includes(statoCommessa) ? { ...stato, label: "Foto ambiente da caricare" } : stato;
  const puoFinanziamento = gestoreIncassi || (!!utente && puo(utente, "fatturazione"));
  const rateIntermedie = await prisma.scadenza.findMany({ where: { commessaId: c.id, origine: { startsWith: "COMMESSA_RATA_" } }, include: { abbinamenti: { select: { importo: true } } }, orderBy: { origine: "asc" } });
  const percorsoProg = await percorsoDiCommessa(c.id);
  // un solo passaggio per fase: i doppioni ancora aperti si annullano, il resto non si mostra due volte (Ugo 22/11/2026)
  const { tieni: tieniTask, doppi: doppiTask } = scegliTaskDoppi(c.tasks, STATI_CHIUSI);
  const daAnnullare = doppiTask.filter((t) => !t.completatoIl && !STATI_CHIUSI.includes(t.stato)).map((t) => t.id);
  if (daAnnullare.length) await prisma.taskPratica.updateMany({ where: { id: { in: daAnnullare } }, data: { stato: "ANNULLATO", completatoIl: new Date() } }).catch(() => null);
  // pratica presa da BConsole: le offerte di ONE dello stesso cliente non ancora collegate a una pratica si possono agganciare (Ugo 22/11/2026)
  const offerteAgganciabili = c.ordineBC
    ? await prisma.preventivo.findMany({ where: { clienteId: c.clienteId, id: { not: c.preventivoId }, righe: { some: {} } }, select: { id: true, numeroOfferta: true, oggetto: true, totaleNetto: true }, orderBy: { createdAt: "desc" }, take: 30 })
    : [];
  // pratica da BConsole con meno righe degli ordini BConsole dello stesso progetto: «Ricarica le righe» (Ugo 16/12/2026)
  const righeBCDisponibili = c.ordineBC
    ? righeDaOrdiniBC(await prisma.documentoBC.findMany({ where: { tipo: "ORDINE", OR: [{ progetto: c.progettoBC ?? c.ordineBC }, { numero: c.ordineBC }], AND: [{ OR: [{ commessaId: null }, { commessaId: c.id }] }] }, select: { numero: true, imponibile: true, totale: true, righe: true } })).length
    : 0;
  const righeOffertaOra = c.ordineBC ? await prisma.rigaPreventivo.count({ where: { preventivoId: c.preventivoId } }) : 0;
  // percorso a passi: si vede solo il passo in corso (o uno già fatto che si rivede); i passi dopo non si aprono finché il corrente non è salvato
  const pp = await passiDiCommessa(c.id);
  // Purafonte: prossimo cambio filtri del depuratore (solo per questo marchio)
  const cambioFiltri = pp?.dati.senzaRilievo ? await prisma.cambioFiltri.findFirst({ where: { commessaId: c.id, stato: { in: ["IN_ATTESA", "FISSATO"] } }, orderBy: { scadenza: "asc" }, select: { numero: true, scadenza: true, stato: true } }) : null;
  // fatture di vendita della pratica: la causale dell'incasso («ACCONTO/SALDO FT n. …») e il numero della fattura di saldo si scrivono da soli
  const fattureVendita = await prisma.fatturaVendita.findMany({ where: { commessaId: c.id }, select: { numero: true, tipoDocumento: true, data: true } });
  const fattAcconto = fatturaPer("ACCONTO", fattureVendita);
  const fattSaldo = fatturaPer("SALDO", fattureVendita);
  // cartella «Rilievi misura» della pratica: si vede e si riempie anche dal riquadro del rilievo
  const fileRilievi = (await documentiDi("COMMESSA", c.id)).filter((d) => d.cartella === "Rilievi misura");
  const sel: ChiavePasso | null = pp ? passoDaMostrare(pp.passi, pp.corrente, passo ?? (avviso || fattoMateriale ? "MATERIALE" : undefined)) : null; // con un avviso sul materiale si resta nel riquadro del materiale (prima spariva e non diceva nulla)
  const apre = (...k: ChiavePasso[]) => sel !== null && k.includes(sel);
  const mostra = (...k: ChiavePasso[]) => !pp || (sel !== null && k.includes(sel));
  const passoSel = pp?.passi.find((x) => x.chiave === sel) ?? null;
  const passoCorr = pp?.passi.find((x) => x.chiave === pp.corrente) ?? null;
  const defaultData = new Date(Date.now() + 86400000).toISOString().slice(0, 16);

  const moduloFornitoreJsx = moduloDati ? (() => {
            const modello = moduloDati.modelli.find((m) => m.id === scheda) ?? null;
            const ap = valoriAngolari([], moduloDati.legniPratica);
            return (
              <section id="modulo-fornitore" className="mt-3 rounded-lg border border-purple-200 bg-purple-50/30 p-3 scroll-mt-4">
                <h3 className="font-bold text-sm mb-1">📐 Modulo del fornitore (misure per la produzione) — si compila qui, al rilievo</h3>
                <p className="mb-2 text-xs text-neutral-600">Scegli il modulo del fornitore (es. NEW LIPARI, SEEGLASS, legno, angolari), scrivi le misure e aggiungi i prodotti: il modulo resta nei documenti della pratica e, quando fai l&apos;ordine a quel fornitore, è già pronto da allegare.</p>
                {okScheda && <p className="mb-2 rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {okScheda}</p>}
                {erroreScheda && <p className="mb-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{erroreScheda}</p>}
                <form method="get" className="mb-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="passo" value="RILIEVO" />
                  <label className="text-xs font-semibold">Modulo
                    <select name="scheda" defaultValue={modello?.id ?? ""} className="block rounded border border-neutral-300 px-2 py-1 text-sm">
                      <option value="">Scegli…</option>
                      {moduloDati.modelli.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.fornitore ? ` — ${m.fornitore}` : ""}</option>)}
                    </select>
                  </label>
                  <button className="btn-3d btn-3d-outline text-sm px-3 py-1.5">Apri</button>
                </form>
                {modello && (
                  <ModuloScheda azione={creaSchedaDaRilievo} nascosti={[{ name: "commessaId", value: c.id }]} modello={modello} fornitori={modello.fornitoreId && !fornitoriModulo.some((f) => f.id === modello.fornitoreId) ? [...fornitoriModulo, { id: modello.fornitoreId, nome: modello.fornitore ?? "Fornitore" }] : fornitoriModulo} fornitoreIniziale={modello.fornitoreId ?? (fornitoriModulo.length === 1 ? fornitoriModulo[0].id : undefined)} righeLegno={moduloDati.legniPratica}
                    angolariIniziali={{ iniziali: ap.valori, proposta: ap.proposta }} salvaLegno={salvaLegnoInPratica} salvaAngolari={salvaAngolariInPratica} modificabile dove="nella pratica"
                    testoPulsante="📄 Salva il modulo" nota="Il CRM aggiunge da solo cliente, pratica, materiale e le misure del rilievo. Legno e angolari con «Salva» entrano anche nel materiale da ordinare." />
                )}
                {moduloDati.salvate.length > 0 && (
                  <ul className="mt-3 divide-y divide-neutral-100 text-sm">
                    {moduloDati.salvate.map((d) => (
                      <li key={d.id} className="flex flex-wrap items-center gap-3 py-1"><a href={`/api/documenti/${d.id}`} target="_blank" rel="noopener" className="text-blue-800 underline">📄 {d.nome}</a><span className="text-xs text-neutral-500">{d.createdAt.toLocaleString("it-IT", { timeZone: "Europe/Rome" })}{d.caricatoDaNome ? ` · ${d.caricatoDaNome}` : ""}</span></li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })() : null;
  // «Carica rilievo»: una schermata sola, a passi (prodotti → verbale → misure e file → salva), senza il resto della pratica
  const caricaId = carica ?? ((scheda || okScheda || erroreScheda) ? [...c.rilievi].filter((x) => x.stato !== "ANNULLATO").sort((x, y) => y.dataOra.getTime() - x.dataOra.getTime())[0]?.id : undefined);
  const rilievoAperto = caricaId ? c.rilievi.find((x) => x.id === caricaId && x.stato !== "ANNULLATO") : undefined;
  if (rilievoAperto) {
    const verbaleIniziale = verbaleDiPartenza(rilievoAperto.verbale, materialeOfferta);
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-3 md:p-6">
        <Link href={`/commesse/${c.id}?passo=RILIEVO#rilievo`} className="btn-indietro">← Torna alla pratica</Link>
        <div>
          <h1 className="text-xl font-bold text-neutral-900">📋 Carica il rilievo</h1>
          <p className="text-sm text-neutral-700"><b>{c.cliente.nome}</b> · pratica {numeroCommessa(c)} · {rilievoAperto.dataOra.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })} · {rilievoAperto.tecnico.nome}</p>
          {rilievoAperto.indirizzo && <p className="text-xs text-neutral-600">📍 {rilievoAperto.indirizzo}</p>}
        </div>
        {fatto && <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">✅ {fatto}</p>}
        {avvisoRilievo && <p className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{avvisoRilievo}</p>}
        {salvato === "1" && (
          <div className="rounded-lg border-2 border-green-400 bg-green-50 p-3">
            <p className="mb-2 text-sm font-bold text-green-900">Rilievo salvato. E adesso?</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/commesse/${c.id}/rilievo/${rilievoAperto.id}/stampa`} className="btn-3d btn-3d-blue text-sm px-4 py-2.5">🖨️ Stampa verbale e rilievo</Link>
              <a href="#modulo-fornitore" className="btn-3d btn-3d-purple text-sm px-4 py-2.5">📐 Modulo del fornitore (se serve)</a>
              <Link href={`/commesse/${c.id}?passo=RILIEVO#rilievo`} className="btn-3d btn-3d-outline text-sm px-4 py-2.5">Torna alla pratica</Link>
            </div>
          </div>
        )}
        <CaricaRilievo brandId={c.brandId} rilievoId={rilievoAperto.id} misure={rilievoAperto.misure ?? ""} eseguito={rilievoAperto.stato === "ESEGUITO"} materialeOfferta={materialeOfferta} fornitori={fornitoriLista} verbale={verbaleIniziale} salvato={salvato === "1"} />
        {moduloFornitoreJsx && (
          <details open={!!(scheda || okScheda || erroreScheda || salvato === "1")} className="rounded-lg border border-neutral-200 bg-white p-2">
            <summary className="cursor-pointer text-sm font-bold text-purple-900">📐 Modulo del fornitore (facoltativo: legno, angolari, pergole, vetrate…)</summary>
            {moduloFornitoreJsx}
          </details>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <Link href="/commesse" className="btn-indietro">← Commesse</Link>
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-2xl font-bold text-neutral-900">
          {numeroCommessa(c)} ·{" "}
          <Link href={`/clienti/${c.clienteId}`} title="Apri la scheda del cliente" className="text-blue-800 underline decoration-blue-300 underline-offset-4 hover:decoration-blue-700">
            {c.cliente.nome}
          </Link>
        </h1>
        <span className="flex flex-wrap items-center gap-2">
          {puoVedereReportEconomico(utente) && <Link href={`/commesse/${c.id}/report`} className="btn-3d btn-3d-teal px-4 py-2 text-sm" title="Venduto, costi e margine di questo progetto">📊 Report economico</Link>}
          <span className={`text-xs font-bold px-3 py-1 rounded ${statoMostrato.cls}`}>{statoMostrato.label}</span>
        </span>
      </div>
      <div className="mb-3 -mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-700">
        <span>📁 Progetto <b>{c.brand.nome}</b>{c.preventivo.oggetto ? ` · ${c.preventivo.oggetto}` : ""} · <Link href={`/preventivi/${c.preventivoId}`} className="text-blue-800 underline">offerta {c.preventivo.numeroOfferta ?? ""}</Link></span>
        <form action={salvaConsegnaPrevista} className="flex items-center gap-1.5">
          <input type="hidden" name="id" value={c.id} />
          <label className="text-xs font-bold text-neutral-800">Consegna prevista</label>
          <input type="date" name="consegnaPrevista" defaultValue={c.consegnaPrevista ? c.consegnaPrevista.toISOString().slice(0, 10) : ""} className={`${inp} py-0.5`} />
          <button className="btn-3d btn-3d-dark text-[11px] px-2 py-1">salva</button>
          {c.consegnaPrevista && <span className={`text-xs ${consegna.cls}`}>{consegna.testo.includes("scaduta") ? "⚠ scaduta" : ""}</span>}
        </form>
      </div>
      {pp && <BarraPassi commessaId={c.id} passi={pp.passi} mostrato={sel} corrente={pp.corrente} />}
      {/* scorciatoie: lo scadenzario si trova subito, in ogni passo della pratica */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <a href="#scadenzario" className="btn-3d btn-3d-purple text-sm px-4 py-2">📅 Scadenzario</a>
        <a href="#avanzamento" className="btn-3d btn-3d-blue text-sm px-4 py-2">✅ Avanzamento</a>
        <a href="#documenti" className="btn-3d btn-3d-outline text-sm px-4 py-2">📎 Documenti</a>
      </div>
      {/* SCADENZARIO DEL CLIENTE: sempre visibile (Debora 26/11/2026), aperto se c'è da incassare */}
      <ScadenzarioPratica commessaId={c.id} ritorno={`/commesse/${c.id}#scadenzario`} puoRegistrare={puoFinanziamento} puoAggiungere={puoFinanziamento && !finanz} avviso={avvisoRilievo} />

      {/* CONTRATTO E CONFERMA ORDINE */}
      <div className={`mb-4 rounded-xl border-2 px-4 py-3 flex flex-wrap items-center gap-3 ${c.preventivo.confermatoIl ? "border-green-300 bg-green-50" : "border-amber-400 bg-amber-50"}`}>
        {c.preventivo.confermatoIl ? (
          <p className="text-sm text-green-900 flex-1">
            🔒 <strong>Ordine confermato</strong> il {c.preventivo.confermatoIl.toLocaleDateString("it-IT")}{c.preventivo.confermatoDaNome ? ` da ${c.preventivo.confermatoDaNome}` : ""}.
            {nContratto > 0 ? ` Contratto firmato: ${nContratto} file.` : " Contratto firmato non ancora caricato."}
          </p>
        ) : (
          <p className="text-sm text-amber-900 flex-1">
            <strong>⚠ Ordine non ancora confermato.</strong> Carica il contratto firmato e conferma l&apos;ordine dall&apos;offerta: la contabilità riceve il task della fattura d&apos;acconto.
          </p>
        )}
        <a href="#documenti" className="btn-3d btn-3d-blue text-sm px-4 py-2">📎 Carica contratto firmato</a>
        {!c.preventivo.confermatoIl && (
          <Link href={`/preventivi/${c.preventivoId}#conferma`} className="btn-3d btn-3d-green text-sm px-4 py-2">🔒 Vai alla conferma ordine</Link>
        )}
      </div>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-xs text-neutral-600">Brand</p>
          {puo(utente, "amministrazione") || puo(utente, "provvigioni") || puo(utente, "fatturazione") ? (
            <form action={cambiaMarchioCommessa}>
              <input type="hidden" name="id" value={c.id} />
              <SelectAutoInvio key={c.brandId} name="brandId" defaultValue={c.brandId} opzioni={tuttiBrand.map((b) => ({ valore: b.id, etichetta: b.nome }))} className="text-sm font-medium border border-neutral-200 rounded px-1 py-0.5" titolo="Cambia il marchio della pratica" />
            </form>
          ) : <p className="text-sm font-medium">{c.brand.nome}</p>}
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-xs text-neutral-600">Responsabile</p>
          <p className="text-sm font-medium">{c.responsabile?.nome ?? "—"}</p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-xs text-neutral-600">Totale vendita (IVA incl.)</p>
          <p className="text-sm font-bold">{eur(c.totaleVendita)}</p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-xs text-neutral-600">Preventivo</p>
          <Link href={`/preventivi/${c.preventivoId}`} className="text-sm font-medium text-blue-800 hover:underline">apri preventivo →</Link>
        </div>
      </div>

      <ApriDaAncora />
      {/* PASSO IN CORSO */}
      {avviso && !mostra("MATERIALE", "ARRIVO") && (
        <div role="alert" className="mb-3 rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          <p className="font-bold">⚠️ L&apos;ordine non è partito</p>
          <p>{avviso}</p>
          {percorsoProg && percorsoProg.ordiniBloccati && <p className="mt-1 text-xs">Vai al riquadro <a href="#progetto" className="underline font-semibold">📁 Progetto</a> qui sotto e premi «✅ Conferma materiale»: poi «Ordine al fornitore» funziona.</p>}
        </div>
      )}
      {pp && passoSel && <TestataPasso commessaId={c.id} passo={passoSel} precedente={passoPrecedente(pp.passi, passoSel.chiave)} corrente={passoCorr} />}
      {pp && (sel === "FATTURA" || sel === "PROGETTO" || sel === "BENVENUTO") && (
        <PannelloApertura
          passo={sel}
          d={{ commessaId: c.id, cliente: c.cliente.nome, telefono: c.cliente.cellulare ?? c.cliente.telefono ?? null, importoAcconto: c.accontoImporto, legacy: !!percorsoProg?.legacy, fatturaAccontoIl: c.fatturaAccontoIl, fatturaAccontoDaNome: c.fatturaAccontoDaNome, progettoCreatoIl: c.progettoCreatoIl, progettoCreatoDaNome: c.progettoCreatoDaNome, benvenutoIl: c.benvenutoIl, benvenutoDaNome: c.benvenutoDaNome, benvenutoNote: c.benvenutoNote }}
          registraFattura={registraFatturaAcconto} creaProgetto={creaProgetto} registraBenvenuto={registraBenvenuto} ok={pok} avviso={pav}
        />
      )}
      {puoGestireOrdini(utente) && !["CHIUSA", "ANNULLATA"].includes(c.stato) && (materialePratica.length + materialeRimandato.length > 0) && (materialeTutto.length - materialePratica.length - materialeRimandato.length > 0 || materialeRimandato.length > 0) && (
        <AvvisoMaterialeDaOrdinare commessaId={c.id} ordinate={materialeTutto.length - materialePratica.length - materialeRimandato.length} adesso={materialePratica.length} rimandate={materialeRimandato.length} motivi={[...new Set(materialeRimandato.map((r) => r.rimandataMotivo).filter(Boolean) as string[])].slice(0, 3)} />
      )}
      {c.ordineBC && righeBCDisponibili > righeOffertaOra && (
        <form action={ricaricaRigheDaOrdineBC} className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border-2 border-sky-400 bg-sky-50 px-4 py-3">
          <input type="hidden" name="commessaId" value={c.id} />
          <p className="text-sm text-sky-900 flex-1 min-w-[16rem]">🔄 <b>In BConsole questo progetto ha {righeBCDisponibili} righe, qui ne vedo {righeOffertaOra}.</b> Ricarica tutte le righe dall&apos;ordine BConsole (prodotti, quantità e prezzi): sostituiscono quelle di adesso e il materiale non ancora ordinato.</p>
          <button className="btn-3d btn-3d-blue text-sm px-4 py-2">🔄 Ricarica le righe dall&apos;ordine BConsole</button>
        </form>
      )}
      {c.ordineBC && (offerteAgganciabili.length > 0 ? (
          <form id="offerta-one" action={agganciaOffertaONE} className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3">
            <input type="hidden" name="commessaId" value={c.id} />
            <p className="text-sm text-amber-900 flex-1 min-w-[16rem]">🔗 <b>Pratica da BConsole ({c.progettoBC ? `progetto n. ${c.progettoBC}` : `ordine n. ${c.ordineBC}`}).</b> Scegli l&apos;offerta che hai già fatto in ONE: prodotti e prezzi vengono copiati qui e diventano il materiale della pratica (l&apos;offerta di ONE resta com&apos;è).</p>
            <select name="preventivoId" required className={inp}>
              <option value="">Scegli l&apos;offerta…</option>
              {offerteAgganciabili.map((o) => <option key={o.id} value={o.id}>{`${o.numeroOfferta ?? "senza numero"} · ${o.oggetto ?? "offerta"} · ${o.totaleNetto.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}`}</option>)}
            </select>
            <label className="flex items-center gap-1.5 text-xs font-bold text-amber-900"><input type="checkbox" name="eliminaAltra" value="1" defaultChecked /> 🗑 Cancella l&apos;offerta e la pratica di ONE (se la pratica è ancora vuota)</label>
            <button className="btn-3d btn-3d-amber text-sm px-4 py-2">🔗 Inserisci l&apos;offerta di ONE</button>
          </form>
        ) : (
          <p className="mb-4 text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-lg px-4 py-2">🔗 Pratica da BConsole: per questo cliente non ci sono offerte di ONE con prodotti da inserire.</p>
        ))}
      {percorsoProg && percorsoProg.fase !== "DA_CREARE" && !pp?.dati.senzaRilievo && mostra("RILIEVO_APP", "RILIEVO", "MATERIALE", "ARRIVO") && <PercorsoProgetto commessaId={c.id} percorso={percorsoProg} creaProgetto={creaProgetto} confermaMateriale={confermaMaterialeProgetto} ok={pok} avviso={pav} />}

      {/* AVANZAMENTO DELLA PRATICA: flusso fra uffici + costi di manodopera per fase, in un solo riquadro */}
      {(() => {
        // Fatturazione prima di Amministrazione: i passaggi seguono la catena del flusso, non la data di arrivo (Debora 26/11/2026)
        const passaggi = ordinaPassaggi(tieniTask);
        const chiuso = (t: (typeof passaggi)[number]) => !!t.completatoIl || STATI_CHIUSI.includes(t.stato);
        const fatti = passaggi.filter((t) => chiuso(t) && t.stato !== "ANNULLATO").length;
        const attivi = passaggi.filter((t) => !chiuso(t));
        const d = (x: Date) => x.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit" });
        const costoTask = (t: (typeof passaggi)[number]) => (
          <CostoLavoroTask taskId={t.id} minuti={t.minuti} costoOrario={t.costoOrario} costoLavoroSalvato={t.costoLavoro} lavoroDaNome={t.lavoroDaNome}
            proposta={(() => { const v = costoOrarioUtente(t.assegnatoUtenteId ?? utente?.id); return typeof v === "number" ? v : null; })()} azione={salvaCostoTask} />
        );
        return (
      <details id="avanzamento" className="card-fase scroll-mt-4" style={{ "--fase": "#0ea5e9" } as React.CSSProperties} open={attivi.length > 0}>
        <summary className="cursor-pointer list-none">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="mb-1 flex flex-wrap items-center gap-3">✅ Avanzamento e progetto{percorsoProg && percorsoProg.fase !== "DA_CREARE" && <span className="text-xs font-bold px-3 py-1 rounded bg-violet-100 text-violet-900">{percorsoProg.etichetta}</span>}</h2>
            {puoVedereReportEconomico(utente) && <Link href={`/commesse/${c.id}/report`} className="btn-3d btn-3d-teal px-4 py-2 text-sm" title="Venduto, costi e margine di questo progetto">📊 Report economico</Link>}
          </div>
          <p className="text-xs text-neutral-600 mb-2">
            {passaggi.length === 0 ? "Nessun passaggio fra uffici ancora." : <>{fatti} passaggi chiusi{attivi.length > 0 ? <> · <b className="text-sky-800">adesso: {attivi.map((t) => nomeUfficio(t.ufficio)).join(", ")}</b></> : " · tutto chiuso"}</>}
          </p>
        </summary>
        {passaggi.length === 0 && (
          <div className="mb-3">
            <form action={avviaFlussoCommessa} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="commessaId" value={c.id} />
              <p className="text-sm text-neutral-600">Nessun task ancora.</p>
              <select name="fase" className={inp}>
                <option value="ACCETTAZIONE">Parti da: Accettazione (commerciale)</option>
                <option value="FATT_ACCONTO">Parti da: Fattura acconto</option>
                <option value="RILIEVO">Parti da: Rilievo</option>
                <option value="ORDINI">Parti da: Evasione ordini</option>
                <option value="FATT_SALDO">Parti da: Fattura saldo</option>
                <option value="POSA">Parti da: Posa</option>
              </select>
              <button className="btn-3d btn-3d-green text-sm px-4 py-2">Avvia flusso</button>
            </form>
          </div>
        )}
        <ol className="relative ml-3 border-l-2 border-sky-200 space-y-3 pb-1">
          {passaggi.map((t) => {
            const fine = t.completatoIl ?? null;
            const annullato = t.stato === "ANNULLATO";
            const finito = chiuso(t);
            const giorni = Math.max(0, Math.floor(((fine ?? new Date()).getTime() - t.createdAt.getTime()) / 86400000));
            const ritardo = !finito && giorni >= 3;
            const colore = annullato ? "bg-neutral-300" : finito ? "bg-green-600" : ritardo ? "bg-red-600" : "bg-sky-600";
            return (
              <li key={t.id} className="relative pl-6">
                <span className={`absolute -left-[11px] top-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white ring-4 ring-white ${colore}`}>{annullato ? "×" : finito ? "✓" : "●"}</span>
                <p className={`text-xs ${annullato ? "text-neutral-400 line-through" : "text-neutral-700"}`}>
                  <b className="text-neutral-900">{nomeUfficio(t.ufficio)}</b> · arrivata il {d(t.createdAt)}{t.costoLavoro > 0 && <span className="ml-1 rounded bg-teal-100 px-1.5 py-0.5 font-bold text-teal-900">⏱ {t.minuti} min · {t.costoLavoro.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</span>}
                  {fine ? <> · chiusa il {d(fine)} ({giorni === 0 ? "in giornata" : `${giorni} gg`})</> : !annullato && <span className={ritardo ? "font-bold text-red-700" : "font-semibold text-sky-800"}> · ferma da {giorni} gg{ritardo ? " ⚠️ in ritardo" : ""}</span>}
                </p>
                {finito ? (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-sm font-semibold text-neutral-800">{t.titolo} <span className="text-xs font-normal text-neutral-500">(dettagli)</span></summary>
                    <div className="mt-1"><TaskCard task={t} />{costoTask(t)}</div>
                  </details>
                ) : (
                  <div className="mt-1"><TaskCard task={t} />{costoTask(t)}</div>
                )}
              </li>
            );
          })}
        </ol>
        <details className="mt-3 rounded border border-neutral-200 bg-neutral-50 p-2">
          <summary className="cursor-pointer text-sm font-bold text-neutral-800">➕ Invia un task libero a un ufficio</summary>
          <div className="mt-2">
            <form action={creaTaskManuale} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="commessaId" value={c.id} />
          <div><label className="text-[11px] font-bold text-neutral-700 block">Invia task a</label>
            <select name="ufficio" className={inp}>{UFFICI.map((x) => <option key={x.chiave} value={x.chiave}>{x.nome}</option>)}</select></div>
          <div className="flex-1 min-w-[200px]"><label className="text-[11px] font-bold text-neutral-700 block">Cosa deve fare</label>
            <input name="titolo" required className={inp + " w-full"} placeholder="es. Verificare pagamento acconto" /></div>
          <div className="flex-1 min-w-[200px]"><label className="text-[11px] font-bold text-neutral-700 block">Note (opz.)</label>
            <input name="descrizione" className={inp + " w-full"} /></div>
          <button className="btn-3d btn-3d-blue text-sm px-4 py-2">Invia task</button>
        </form>
          </div>
        </details>
        <details className="mt-3 rounded border border-violet-200 bg-violet-50/40 p-2">
          <summary className="cursor-pointer text-sm font-bold text-violet-900">⏱ Costi di manodopera per fase (ore o forfait)</summary>
          <div className="mt-2">
        {c.fasi.length === 0 ? (
          <form action={generaFasiStandard}>
            <input type="hidden" name="id" value={c.id} />
            <button className="btn-3d btn-3d-purple text-sm px-4 py-2">Genera fasi standard</button>
          </form>
        ) : (
          <div className="space-y-2">
            {c.fasi.map((f) => (
              <div key={f.id} className="border border-neutral-200 rounded p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-neutral-900">{f.ordine}. {f.nome}</p>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${f.stato === "CHIUSA" ? "bg-green-100 text-green-900" : f.stato === "IN_CORSO" ? "bg-indigo-100 text-indigo-900" : "bg-neutral-200 text-neutral-800"}`}>
                    {f.stato === "CHIUSA" ? "CHIUSA" : f.stato === "IN_CORSO" ? "IN CORSO" : "DA FARE"}
                  </span>
                </div>
                {f.stato === "CHIUSA" ? (
                  <div className="text-xs text-neutral-800 mt-1">
                    Chiusa da <b>{f.chiusaDaNome}</b> il {f.chiusaIl?.toLocaleDateString("it-IT")} · {f.forfait !== null ? `forfait ${eur(f.forfait)}` : `${f.ore ?? 0} h × ${eur(f.costoOrario ?? 0)}/h`} = <b>{eur(f.costoTotale)}</b>
                    {f.note ? ` · ${f.note}` : ""}
                    {admin && (
                      <form action={riapriFase} className="inline ml-3">
                        <input type="hidden" name="faseId" value={f.id} />
                        <button className="text-red-700 underline">riapri</button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    <form action={assegnaFase} className="flex items-center gap-2">
                      <input type="hidden" name="faseId" value={f.id} />
                      <select name="assegnatario" defaultValue={f.assegnatoUtenteId ? `U:${f.assegnatoUtenteId}` : f.assegnatoSoggettoId ? `S:${f.assegnatoSoggettoId}` : ""} className={inp}>
                        <option value="">Assegna a…</option>
                        <optgroup label="Utenti CRM">
                          {soloAttivi(tecnici, f.assegnatoUtenteId).map((t) => <option key={t.id} value={`U:${t.id}`}>{t.nome}</option>)}
                        </optgroup>
                        {soggettiOperativi.length > 0 && (
                          <optgroup label="Posatori / tecnici in anagrafica">
                            {soggettiOperativi.map((t) => <option key={t.id} value={`S:${t.id}`}>{t.ragioneSociale}</option>)}
                          </optgroup>
                        )}
                      </select>
                      <button className="btn-3d btn-3d-dark text-[11px] px-2 py-1">assegna</button>
                      {f.assegnatoNome && <span className="text-xs font-bold text-neutral-800">Assegnata a <b>{f.assegnatoNome}</b></span>}
                    </form>
                    <form action={chiudiFase} className="flex flex-wrap items-end gap-2 bg-neutral-50 border border-neutral-200 rounded p-2">
                      <input type="hidden" name="faseId" value={f.id} />
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold text-neutral-800">Ore lavorate</label>
                        <input name="ore" className={`${inp} w-20`} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold text-neutral-800">Costo orario €</label>
                        <input name="costoOrario" defaultValue={costoOrarioUtente(utente?.id) as string | number} className={`${inp} w-24`} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold text-neutral-800">oppure forfait €</label>
                        <input name="forfait" className={`${inp} w-24`} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold text-neutral-800">Note</label>
                        <input name="note" className={`${inp} w-48`} />
                      </div>
                      <button className="btn-3d btn-3d-green text-sm px-4 py-2">Chiudi fase</button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <form action={aggiungiFase} className="flex gap-2 mt-3">
          <input type="hidden" name="commessaId" value={c.id} />
          <input name="nome" placeholder="Nuova fase (es. Sopralluogo muratore)" className={`${inp} flex-1`} />
          <button className="btn-3d btn-3d-purple text-sm px-4 py-2">Aggiungi fase</button>
        </form>
          </div>
        </details>
      </details>
        );
      })()}

      {/* ACCONTO */}
      {mostra("INCASSO") && (
      <details id="acconto" className="card-fase scroll-mt-4" style={{ "--fase": "#16a34a" } as React.CSSProperties} open={apre("FATTURA","PROGETTO","BENVENUTO","INCASSO")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">1 · Acconto / finanziamento</h2></summary>
        <p className="text-sm text-neutral-800 mb-3">
          {finanz ? (
            <>Pagamento tramite <b>finanziamento</b>{c.finanziamentoSocieta ? ` (${c.finanziamentoSocieta})` : ""} — stato: <b>{(c.finanziamentoStato ?? "IN_ISTRUTTORIA").replace("_", " ").toLowerCase()}</b></>
          ) : (
            <>Acconto richiesto: <b>{c.accontoPercentuale}%</b> = <b>{eur(c.accontoImporto)}</b></>
          )}
          {viaLibera && <span className="ml-2 text-green-800 font-semibold">✔ via libera al rilievo</span>}
        </p>
        {!finanz && soglia && (
          <div className={`mb-3 rounded border px-3 py-2 text-sm ${viaLibera ? "border-green-200 bg-green-50 text-green-900" : "border-amber-300 bg-amber-50 text-amber-950"}`}>
            <p><b>Incassato finora {eur(soglia.incassato)}</b> su {eur(soglia.totale)} ({soglia.totale > 0 ? Math.round((soglia.incassato / soglia.totale) * 100) : 0}%). Il rilievo parte con il 50% incassato = <b>{eur(soglia.soglia)}</b>{soglia.sbloccato ? <> · <b>sbloccato senza pagamento</b>{c.rilievoSbloccatoDaNome ? ` (${c.rilievoSbloccatoDaNome})` : ""}</> : !viaLibera ? <> · mancano <b>{eur(mancaAllaSoglia(soglia.totale, soglia.incassato))}</b></> : null}.</p>
            {sbloccoRilievo}
          </div>
        )}
        {!finanz && (rateIntermedie.length > 0 || puoFinanziamento) && (
          <div className="mb-3 rounded border border-neutral-200 bg-white px-3 py-2">
            <p className="text-sm font-bold text-neutral-900">📆 Rate intermedie <span className="font-normal text-neutral-600">— fra acconto e saldo; si registrano nello scadenzario come le altre e il saldo cala di tanto</span></p>
            {rateIntermedie.map((r) => {
              const pagato = Math.max(0, r.importo - residuoScadenza(r));
              return (
                <p key={r.id} className="text-sm text-neutral-900 flex flex-wrap items-center gap-2 border-b border-neutral-100 py-1">
                  <span>{r.descrizione} · <b>{eur(r.importo)}</b>{r.dataScadenza ? ` · entro il ${r.dataScadenza.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}` : ""} · {r.stato === "PAGATA" ? "✅ pagata" : pagato > 0 ? `pagata in parte (${eur(pagato)})` : "da pagare"}</span>
                  {puoFinanziamento && pagato === 0 && r.stato !== "PAGATA" && <form action={togliRataIntermedia}><input type="hidden" name="id" value={r.id} /><button className="text-xs text-red-700 underline">togli</button></form>}
                </p>
              );
            })}
            {puoFinanziamento && (
              <form action={aggiungiRataIntermedia} className="mt-2 flex flex-wrap items-end gap-2">
                <input type="hidden" name="commessaId" value={c.id} />
                <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Importo €</label><input name="importo" inputMode="decimal" required className={`${inp} w-28`} /></div>
                <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Entro il</label><input type="date" name="data" className={inp} /></div>
                <div className="flex flex-col gap-1 flex-1 min-w-40"><label className="text-[11px] font-bold text-neutral-800">Descrizione (facoltativa)</label><input name="descrizione" placeholder="es. Seconda rata alla firma del rilievo" className={`${inp} w-full`} /></div>
                <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5">➕ Aggiungi rata</button>
                <Link href="/amministrazione/scadenzario" className="text-xs text-blue-800 underline">registra i pagamenti nello scadenzario</Link>
              </form>
            )}
          </div>
        )}

        {!finanz && c.accontoIncassato && (
          <div className="text-sm text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2 mb-3">
            Incassato {eur(c.accontoImportoIncassato ?? 0)} il {c.accontoIncassatoIl?.toLocaleDateString("it-IT")}
            {c.accontoModalita ? ` · ${c.accontoModalita}` : ""}{c.accontoNote ? ` · ${c.accontoNote}` : ""}
            {admin && (
              <form action={annullaIncassoAcconto} className="inline ml-3">
                <input type="hidden" name="id" value={c.id} />
                <button className="text-xs text-red-700 underline">annulla incasso</button>
              </form>
            )}
          </div>
        )}
        {!finanz && c.accontoIncassato && (c.ringraziamentoInviatoIl ? (
          <p className="text-xs text-neutral-700 mb-3">✉️ Ringraziamento al cliente inviato il {c.ringraziamentoInviatoIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}.</p>
        ) : gestoreIncassi ? (
          <form action={inviaRingraziamentoAcconto} className="flex flex-wrap items-center gap-2 mb-3">
            <input type="hidden" name="id" value={c.id} />
            <span className="text-xs text-amber-800">Ringraziamento al cliente non ancora mandato (non spuntato all&apos;incasso, o manca l&apos;email nella scheda del cliente).</span>
            <button className="btn-3d btn-3d-outline text-xs px-3 py-1.5">✉️ Manda il ringraziamento al cliente</button>
          </form>
        ) : null)}

        {!finanz && !c.accontoIncassato && gestoreIncassi && (
          <form action={registraIncassoAcconto} className="flex flex-wrap items-end gap-2 mb-3">
            <input type="hidden" name="id" value={c.id} />
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Importo incassato €</label>
              <input name="importo" defaultValue={c.accontoImporto} className={`${inp} w-32`} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Modalità</label>
              <select name="modalita" defaultValue="Bonifico" className={inp}>
                {METODI_PAGAMENTO.map((m) => <option key={m.chiave} value={m.nome}>{m.nome}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Causale / riferimento</label>
              <input name="note" defaultValue={causaleIncasso("ACCONTO", fattAcconto?.numero)} className={`${inp} w-56`} />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-green-900 py-2" title="Parte dalla casella della fatturazione, una volta sola">
              <input type="checkbox" name="ringrazia" value="1" /> ✉️ Manda il ringraziamento al cliente
            </label>
            <button className="btn-3d btn-3d-green text-sm px-4 py-2">Registra incasso acconto</button>
            <p className="w-full text-[11px] text-neutral-600">Il task si chiude da solo con l&apos;incasso: non serve premere Fatto. Il ringraziamento parte dalla casella della fatturazione solo se metti la spunta.</p>
          </form>
        )}
        {!finanz && !c.accontoIncassato && !gestoreIncassi && (
          <p className="text-xs text-neutral-600 mb-3">L&apos;incasso dell&apos;acconto viene registrato dall&apos;amministrazione.</p>
        )}

        {finanz && <p className="text-xs text-neutral-600 mb-1">Quando la finanziaria approva, la fatturazione (Giorgia) segna «Approvato»: da lì parte il rilievo.</p>}
        {finanz && puoFinanziamento && (
          <form action={aggiornaFinanziamento} className="flex flex-wrap items-end gap-2 mb-3">
            <input type="hidden" name="id" value={c.id} />
            <select name="finanziamentoStato" defaultValue={c.finanziamentoStato ?? "IN_ISTRUTTORIA"} className={inp}>
              <option value="IN_ISTRUTTORIA">In istruttoria</option>
              <option value="APPROVATO">Approvato</option>
              <option value="RIFIUTATO">Rifiutato</option>
            </select>
            <input name="finanziamentoNote" defaultValue={c.finanziamentoNote ?? ""} placeholder="Note pratica" className={`${inp} w-64`} />
            <button className="btn-3d btn-3d-blue text-sm px-4 py-2">Aggiorna stato</button>
          </form>
        )}

        {admin ? (
          <details className="border-t border-neutral-200 pt-3">
            <summary className="text-xs font-semibold text-neutral-800 cursor-pointer">Modifica condizioni (solo responsabile)</summary>
            <form action={aggiornaCondizioniAcconto} className="flex flex-wrap items-end gap-2 mt-2">
              <input type="hidden" name="id" value={c.id} />
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-neutral-800">Modalità</label>
                <select name="accontoTipo" defaultValue={c.accontoTipo} className={inp}>
                  <option value="ACCONTO">Acconto</option>
                  <option value="FINANZIAMENTO">Finanziamento</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-neutral-800">% acconto</label>
                <input name="accontoPercentuale" defaultValue={c.accontoPercentuale} className={`${inp} w-20`} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-neutral-800">Importo € (opzionale)</label>
                <input name="accontoImporto" placeholder="auto" className={`${inp} w-28`} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-neutral-800">Società finanziaria</label>
                <input name="finanziamentoSocieta" defaultValue={c.finanziamentoSocieta ?? ""} className={`${inp} w-40`} />
              </div>
              <button className="btn-3d btn-3d-amber text-sm px-4 py-2">Salva condizioni</button>
            </form>
          </details>
        ) : (
          <p className="text-[11px] text-neutral-500 border-t border-neutral-200 pt-2">Le condizioni di acconto (50% o finanziamento) possono essere modificate solo dal responsabile.</p>
        )}
      </details>
      )}

      {/* FOTO DELL'AMBIENTE (Purafonte: al posto del rilievo misure) */}
      {mostra("FOTO") && eMarchioPurafonte(c.brand.nome) && (
      <details id="foto-ambiente" className="card-fase scroll-mt-4" style={{ "--fase": "#0891b2" } as React.CSSProperties} open={apre("FOTO")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">📷 Foto dell&apos;ambiente (Purafonte: niente rilievo misure)</h2></summary>
        {fatto && <p className="text-sm text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2 mb-3">✅ {fatto}</p>}
        {avvisoRilievo && <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2 mb-3">{avvisoRilievo}</p>}
        {c.fotoAmbienteIl ? (
          <p className="text-sm text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2 mb-3">✅ Foto confermate{c.fotoAmbienteDaNome ? ` da ${c.fotoAmbienteDaNome}` : ""} il {c.fotoAmbienteIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}: l&apos;ufficio ordini può ordinare il depuratore.</p>
        ) : !viaLibera ? (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">Le foto si caricano dopo l&apos;incasso dell&apos;acconto{finanz ? " (finanziamento approvato)" : ""}. {sbloccoRilievo}</p>
        ) : (
          <>
            <p className="text-sm text-neutral-700 mb-2">Per Purafonte non serve il rilievo delle misure. Carica qui le foto del posto dove va il depuratore (cartella «Foto ambiente»), poi premi «Foto caricate»: l&apos;ufficio ordini ordina il depuratore venduto.</p>
            <Documenti entita="COMMESSA" entitaId={c.id} titolo="Foto dell'ambiente" soloCartelle={["Foto ambiente"]} />
            <form action={confermaFotoAmbiente} className="mt-3">
              <input type="hidden" name="commessaId" value={c.id} />
              <button className="btn-3d btn-3d-teal text-sm px-5 py-2">📷 Foto caricate: passa all&apos;ordine</button>
            </form>
          </>
        )}
      </details>
      )}

      {/* RILIEVO */}
      {mostra("RILIEVO_APP", "RILIEVO") && (
      <details id="rilievo" className="card-fase" style={{ "--fase": "#2563eb" } as React.CSSProperties} open={apre("RILIEVO_APP","RILIEVO")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">2 · Rilievo misure</h2></summary>
        {fatto && <p className="text-sm text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2 mb-3">✅ {fatto}</p>}
        {avvisoRilievo && <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2 mb-3">{avvisoRilievo}</p>}
        {(mostra("RILIEVO_APP") || (apre("RILIEVO") && !c.rilievi.some((r) => r.stato !== "ANNULLATO"))) && (
          <>
          {!viaLibera || (percorsoProg && !percorsoProg.progettoCreatoIl && !percorsoProg.legacy) ? (
          <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2">
            {!viaLibera
              ? <>Il rilievo si sblocca dopo l&apos;incasso dell&apos;acconto{finanz ? " (finanziamento approvato)" : ""}.</>
              : <>Il cliente ha pagato: <a href="#progetto" className="underline font-bold">crea il progetto</a> per fissare il rilievo.</>}
            {sbloccoRilievo}
          </div>
        ) : (
          <form action={programmaRilievo} className="flex flex-wrap items-end gap-2 mb-4">
            <input type="hidden" name="commessaId" value={c.id} />
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Tecnico</label>
              <select name="tecnicoId" required className={inp}>
                <option value="">Seleziona…</option>
                {soloAttivi(tecnici).map((t) => <option key={t.id} value={t.id}>{t.nome}{t.ruolo === "POSATORE" ? " (posatore)" : ""}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Data e ora</label>
              <input type="datetime-local" name="dataOra" required defaultValue={defaultData} className={inp} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Indirizzo (se diverso)</label>
              <input name="indirizzo" placeholder="indirizzo cliente" className={`${inp} w-56`} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-neutral-800">Note per il tecnico</label>
              <input name="note" className={`${inp} w-56`} />
            </div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 self-center"><input type="hidden" name="conSpuntaCliente" value="1" /><input type="checkbox" name="inviaCliente" value="1" /> ✉️ Invia al cliente</label>
            <button className="btn-3d btn-3d-blue text-sm px-4 py-2">Programma rilievo</button>
          </form>
        )}
          </>
        )}

        <div className="space-y-3">
          {c.rilievi.map((r) => (
            <div key={r.id} className="border border-neutral-200 rounded p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-neutral-900">
                  📅 {r.dataOra.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })} · {r.tecnico.nome}
                </p>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${r.stato === "ESEGUITO" ? "bg-green-100 text-green-900" : r.stato === "ANNULLATO" ? "bg-red-100 text-red-900" : "bg-indigo-100 text-indigo-900"}`}>{r.stato}</span>
              </div>
              {r.indirizzo && <p className="text-xs text-neutral-700 mt-0.5">📍 {r.indirizzo}</p>}
              {r.note && <p className="text-xs font-bold text-neutral-800">Note: {r.note}</p>}

              {r.stato === "ESEGUITO" && (
                <div className="mt-2">
                  {r.misure && <pre className="text-xs whitespace-pre-wrap bg-neutral-50 border border-neutral-200 rounded p-2 text-neutral-900">{r.misure}</pre>}
                  {r.allegati.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {r.allegati.map((a) => /\.pdf$/i.test(a.nome ?? "") ? (
                        <a key={a.id} href={`/api/foto/rilievo/${a.id}`} target="_blank" rel="noreferrer" title={a.nome ?? "PDF"} className="h-24 w-24 rounded border border-red-200 bg-red-50 flex flex-col items-center justify-center text-xs text-red-900 px-1 text-center hover:border-red-400">
                          <span className="text-2xl">📄</span><span className="truncate w-full">{a.nome}</span>
                        </a>
                      ) : (
                        <a key={a.id} href={`/api/foto/rilievo/${a.id}`} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/foto/rilievo/${a.id}`} loading="lazy" alt={a.nome ?? "foto rilievo"} className="h-24 w-24 object-cover rounded border border-neutral-300" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {r.stato !== "ANNULLATO" && (
              <>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Link href={`/commesse/${c.id}?passo=RILIEVO&carica=${r.id}`} className="btn-3d btn-3d-blue text-sm px-5 py-2.5">
                    {r.stato === "ESEGUITO" ? "✏️ Rivedi il rilievo e il verbale" : "📋 Carica il rilievo"}
                  </Link>
                  {r.stato === "ESEGUITO" && <Link href={`/commesse/${c.id}/rilievo/${r.id}/stampa`} className="btn-3d btn-3d-outline text-sm px-4 py-2.5">🖨️ Stampa verbale e rilievo</Link>}
                </div>
                <details className="mt-2">
                  <summary className="text-xs font-bold text-neutral-700 cursor-pointer">📂 Altri file della pratica</summary>
                  <div className="mt-3 rounded border border-blue-200 bg-blue-50/40 p-2">
                    <p className="text-xs font-bold text-neutral-800 mb-1">📂 Cartella «Rilievi misura» della pratica ({fileRilievi.length} file)</p>
                    {fileRilievi.length ? (
                      <ul className="mb-2 divide-y divide-neutral-100 text-sm">
                        {fileRilievi.map((d) => (
                          <li key={d.id} className="py-1 flex flex-wrap items-center gap-x-3">
                            <a href={`/api/documenti/${d.id}`} target="_blank" rel="noopener" className="text-blue-800 underline break-all">📄 {d.nome}</a>
                            <span className="text-xs text-neutral-500">{d.createdAt.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}{d.caricatoDaNome ? ` · ${d.caricatoDaNome}` : ""}</span>
                            <a href={`/api/documenti/${d.id}?scarica=1`} className="text-xs text-neutral-700 underline">scarica</a>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="mb-2 text-xs text-neutral-500">Nessun file ancora in questa cartella.</p>}
                    <CaricaDocumenti entita="COMMESSA" entitaId={c.id} cartelle={["Rilievi misura"]} />
                  </div>
                </details>
              </>
              )}
              {r.stato === "PROGRAMMATO" && (
                <form action={annullaRilievo} className="mt-1">
                  <input type="hidden" name="rilievoId" value={r.id} />
                  <button className="text-xs text-red-700 underline">annulla rilievo</button>
                </form>
              )}
            </div>
          ))}
          {c.rilievi.length === 0 && <p className="text-xs text-neutral-600">Nessun rilievo programmato.</p>}
        </div>

      </details>
      )}


      {/* EVASIONE ORDINI */}
      {mostra("MATERIALE", "ARRIVO") && (
      <details id="evasione" className="card-fase scroll-mt-4" style={{ "--fase": "#ea580c" } as React.CSSProperties} open={apre("MATERIALE","ARRIVO")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-1">3 · Evasione ordini e acquisti</h2></summary>
        <p className="text-xs text-neutral-600 mb-3">Tre passi: <b>① da ordinare</b> (spunta le righe e premi «Ordine al fornitore») → <b>② ordinati, aspetto la conferma</b> → <b>③ confermati</b>, un riquadro per fornitore con il costo totale e la merce da segnare come arrivata.</p>
        {c.riordinoIl && (
          <p className="mb-3 rounded border-2 border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">🔁 <b>Posa parziale: serve materiale</b> (dal {c.riordinoIl.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}){c.riordinoNote ? <> — {c.riordinoNote}</> : null}. Aggiungi qui sotto il materiale mancante, rotto o in garanzia e invia gli ordini: quando arriva in magazzino il centralino fissa la data per finire la posa.</p>
        )}
        {/* chiuso di partenza (Ugo 23/11/2026: «chiudila e la apro se mi serve»); si apre da solo dopo un messaggio o dal link #materiale-pratica */}
        <details id="materiale-pratica" open={!!(fattoMateriale || avviso)} className="mb-4 rounded border border-orange-200 bg-white p-3 scroll-mt-4">
          <summary className="cursor-pointer list-none text-base font-bold text-neutral-900">① Da ordinare <span className="text-sm font-normal text-neutral-600">— {materialePratica.length} {materialePratica.length === 1 ? "riga" : "righe"} da ordinare ora{materialeRimandato.length > 0 ? ` · ${materialeRimandato.length} più avanti` : ""} · clicca per aprire</span></summary>
          <p className="text-xs text-neutral-600 mb-2"><b>Spunta le righe</b>: in fondo allo schermo compaiono le azioni (ordine al fornitore, sposta in un altro progetto, task, togli). L&apos;ordine parte da {EMAIL_ORDINI()} con la lista senza prezzi e i PDF del rilievo che scegli.</p>
          {fattoMateriale && <p className="text-xs text-green-900 bg-green-50 border border-green-200 rounded px-2 py-1 mb-2">✅ {fattoMateriale}</p>}
          {avviso && <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded px-2 py-1 mb-2">{avviso}</p>}
          {materialeTutto.length === 0 ? (
            <form action={generaRigheOrdine} className="mb-3"><input type="hidden" name="id" value={c.id} />
              <button className="text-xs text-blue-800 underline">Carica il materiale dell&apos;offerta</button></form>
          ) : (
            <form action={creaOrdineDaRighe} className="mb-3">
              <input type="hidden" name="commessaId" value={c.id} />
              {materialePratica.length === 0 && <p className="text-xs text-green-900 bg-green-50 border border-green-200 rounded px-2 py-1 mb-2">Niente da ordinare: tutto il materiale è già stato ordinato (vedi sotto).</p>}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200"><th className="py-1 w-6"></th><th>Descrizione</th><th className="text-right pr-3">Q.tà</th><th>Fornitore</th><th>Stato</th><th className="text-right">Costo previsto</th><th></th></tr></thead>
                  <tbody>
                    {materialePratica.map((r, i) => {
                      const libera = !r.ordineFornitoreId && !r.ordinato && !r.daMagazzino;
                      // un'intestazione per ogni fornitore: le righe dello stesso fornitore stanno insieme
                      const nuovoGruppo = !r.kitDiId && (i === 0 || (materialePratica[i - 1].fornitoreNome ?? "") !== (r.fornitoreNome ?? ""));
                      return (
                        <Fragment key={r.id}>
                        {nuovoGruppo && <tr className="bg-neutral-100"><td colSpan={7} className="py-1 px-2 text-xs font-bold uppercase tracking-wide text-neutral-700">{r.fornitoreNome ?? "Fornitore da scegliere"}</td></tr>}
                        <tr className="border-b border-neutral-100 align-top">
                          <td className="py-1.5"><input type="checkbox" name="riga" value={r.id} aria-label={`Spunta ${r.descrizione}`} /></td>
                          <td className="py-1.5 pr-2">{r.assistenzaId && <span className="text-[10px] font-bold mr-1.5 px-1 rounded bg-red-100 text-red-900" title="Materiale di un intervento del progetto">🛠️ INTERVENTO n.{c.assistenze.find((x) => x.id === r.assistenzaId)?.numero ?? "?"}</span>}{r.kitDiId ? <span className="text-[10px] font-bold mr-1.5 px-1 rounded bg-indigo-100 text-indigo-900" title="Pezzo della distinta base: solo acquisto">🔗 KIT di {nomeRiga.get(r.kitDiId) ?? "—"}</span> : r.complemento && <span className="text-[10px] font-bold mr-1.5 px-1 rounded bg-teal-100 text-teal-900" title="Aggiunto al rilievo: solo acquisto">🧩 COMPLEMENTO</span>}{r.descrizione}{r.note ? <span className="text-xs text-neutral-600"> ({r.note})</span> : null}</td>
                          <td className="py-1.5 text-right pr-3">{r.quantita}</td>
                          <td className="py-1.5 text-xs">{libera && puoGestireOrdini(utente)
                            ? <FornitoreRiga rigaId={r.id} fornitoreId={r.fornitoreId} fornitori={fornitoriLista} azione={impostaFornitoreRiga} />
                            : (r.fornitoreNome ?? <span className="text-amber-800">da scegliere</span>)}</td>
                          <td className="py-1.5 text-xs">{r.ordineFornitore
                            ? <Link href={`/ordini-fornitori/${r.ordineFornitore.id}?passo=invio`} className="text-purple-800 underline">ordine {r.ordineFornitore.numero}/{r.ordineFornitore.anno} · ✉ invia</Link>
                            : r.daMagazzino ? "dal magazzino" : r.ordinato ? "ordinato" : <span className="text-amber-800">da ordinare</span>}</td>
                          <td className="py-1.5 text-right text-xs">{r.costoPrevisto !== null ? eur(r.costoPrevisto) : ""}</td>
                          <td className="py-1.5 text-right">{r.complemento && libera && <AzioniRigaMateriale rigaId={r.id} descrizione={r.descrizione} quantita={r.quantita} note={r.note} azioni={{ modifica: modificaComplementoRiga.bind(null, r.id), duplica: duplicaComplementoRiga.bind(null, r.id), elimina: eliminaComplementoRiga.bind(null, r.id) }} />}</td>
                        </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <BarraAzioniMateriale fornitori={fornitoriLista} progetti={altriProgetti} uffici={UFFICI} puoOrdinare={puoGestireOrdini(utente)}
                azioni={{ ordine: creaOrdineDaRighe, sposta: spostaRigheProgetto, task: taskDaRighe, elimina: eliminaRigheMateriale, rimanda: rimandaRighe }} />
            </form>
          )}
          {materialeRimandato.length > 0 && (
            <div className="mt-3 rounded-lg border-2 border-orange-300 bg-orange-50 p-3">
              <p className="text-sm font-bold text-orange-950">⏳ Da ordinare più avanti ({materialeRimandato.length})</p>
              <p className="text-xs text-neutral-700 mb-2">Messe da parte: non ti bloccano e il task dell&apos;ufficio ordini resta aperto finché non le ordini.</p>
              <ul className="text-sm divide-y divide-orange-100">
                {materialeRimandato.map((r) => (
                  <li key={r.id} className="py-1.5 flex flex-wrap items-center gap-2">
                    <span className="flex-1 min-w-[14rem]">{r.descrizione}{r.quantita > 1 ? ` × ${r.quantita}` : ""}<span className="block text-xs text-orange-900">⏳ {r.rimandataMotivo ?? "più avanti"}{r.rimandataDaNome ? ` · ${r.rimandataDaNome}` : ""}</span></span>
                    <form action={riprendiRighe}><input type="hidden" name="commessaId" value={c.id} /><input type="hidden" name="riga" value={r.id} /><button className="text-xs text-blue-800 underline">▶ ordina ora</button></form>
                  </li>
                ))}
              </ul>
              <form action={riprendiRighe} className="mt-2"><input type="hidden" name="commessaId" value={c.id} /><input type="hidden" name="tutte" value="1" />
                <button className="btn-3d btn-3d-orange text-sm px-4 py-2">✅ Misure definitive arrivate: ordina tutto ora</button></form>
            </div>
          )}
          {correlatiSuggeriti.length > 0 && (
            <div className="mt-2 rounded border border-indigo-200 bg-indigo-50/50 p-2">
              <p className="text-xs font-bold text-indigo-900 mb-1">🔗 Correlati suggeriti (distinta base, facoltativi)</p>
              <ul className="text-sm divide-y divide-indigo-100">
                {correlatiSuggeriti.map((x) => (
                  <li key={`${x.rigaId}-${x.componenteId}`} className="py-1 flex flex-wrap items-center gap-2">
                    <span>{x.descrizione}</span><span className="text-xs text-neutral-600">per «{x.madre}» · {x.come}</span>
                    <form action={aggiungiCorrelato}><input type="hidden" name="rigaId" value={x.rigaId} /><input type="hidden" name="componenteId" value={x.componenteId} />
                      <button className="btn-3d btn-3d-teal text-[11px] px-2 py-0.5">➕ aggiungi</button></form>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <details open={!!fattoMateriale?.startsWith("Aggiunto")} className="mt-2 rounded border border-blue-200 bg-blue-50/40 p-2">
            <summary className="cursor-pointer text-sm font-bold text-blue-900">📚 Aggiungi materiale dal listino (Indoor / Outdoor, come nell&apos;offerta) — solo acquisto</summary>
            <div className="mt-2">
              <SelettoreProdotto preventivoId={c.id} brandId={c.brandId} brandColor="#1d4ed8" tassonomia={tassonomia} azionePerMisura={complementoDaListinoPerMisura} azionePerProdotto={complementoDaListino} />
            </div>
          </details>
        </details>
        <OrdiniPerFornitore commessaId={c.id} puoGestire={puoGestireOrdini(utente)} conArrivi={!pp || apre("ARRIVO")} />
        {/* controllo merce, prelievi dal magazzino e avvio commessa: servono quando la merce arriva, non mentre si ordina (Ugo 23/11/2026) */}
        {(!pp || apre("ARRIVO")) && (
          <div className="mt-3 rounded-xl border-2 border-blue-300 bg-blue-50/40 p-3">
            <h3 className="text-base font-bold text-blue-950">📦 Arrivo materiale in magazzino e controllo merce</h3>
            <MaterialeCommessa commessaId={c.id} puoGestire={puoGestireOrdini(utente)} />
          </div>
        )}
        <details className="mt-3 rounded border border-amber-200 bg-amber-50 p-2">
          <summary className="cursor-pointer text-sm font-semibold text-amber-950">Modo rapido: totale acquisto materiali{haAcquistiTotali ? ` — registrato ${eur(totaleAcquisti)}` : ""} <span className="text-xs font-normal text-neutral-500">(solo se non usi i totali per fornitore)</span></summary>
          <div className="mt-2">
          <p className="text-xs text-neutral-700 mb-2">Inserisci un solo importo per fornitore/fattura. Se presente, sostituisce i costi per riga nella scheda costi.</p>
          <form action={aggiungiCostoManuale} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="commessaId" value={c.id} />
            <input type="hidden" name="categoria" value="ACQUISTO_MATERIALE" />
            <select name="fornitoreId" className={inp}>
              <option value="">Fornitore…</option>
              {fornitori.map((f) => <option key={f.id} value={f.id}>{f.ragioneSociale}</option>)}
            </select>
            <input name="fatturaNumero" placeholder="N° fattura" className={`${inp} w-28`} />
            <input name="importo" placeholder="Totale acquisto €" required className={`${inp} w-36 border-amber-400`} />
            <button className="btn-3d btn-3d-amber text-sm px-4 py-2">Aggiungi acquisto</button>
          </form>
          {c.costiManuali.filter((m) => m.categoria === "ACQUISTO_MATERIALE").map((m) => (
            <div key={m.id} className="text-xs text-neutral-900 mt-1">• {m.descrizione}: <b>{eur(m.importo)}</b>
              {gestoreIncassi && (
                <form action={eliminaCostoManuale} className="inline ml-2"><input type="hidden" name="id" value={m.id} /><button className="text-red-700 underline">elimina</button></form>
              )}
            </div>
          ))}
          </div>
        </details>
      </details>
      )}

      {/* SCHEDA COSTI A SCALARE */}
      {mostra("MATERIALE", "ARRIVO") && (
      <details id="costi" className="card-fase scroll-mt-4" style={{ "--fase": "#0d9488" } as React.CSSProperties} open={false}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">4 · Scheda costi a scalare</h2></summary>
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="rounded border border-neutral-200 p-3"><p className="text-xs text-neutral-600">Vendita (imponibile)</p><p className="text-sm font-bold">{eur(c.totaleImponibile)}</p></div>
          <div className="rounded border border-neutral-200 p-3"><p className="text-xs text-neutral-600">Costi registrati</p><p className="text-sm font-bold">{eur(totaleCosti)}</p></div>
          <div className={`rounded border p-3 ${margine < 0 ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"}`}><p className="text-xs text-neutral-600">Margine residuo</p><p className="text-sm font-bold">{eur(margine)}</p></div>
          <div className="rounded border border-neutral-200 p-3"><p className="text-xs text-neutral-600">Margine %</p><p className="text-sm font-bold">{marginePerc.toFixed(1)}%</p></div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-neutral-600 border-b border-neutral-200">
              <th className="py-1">Data</th><th>Voce</th><th>Tipo</th><th className="text-right">Costo</th><th className="text-right">Residuo</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-100 bg-neutral-50">
              <td className="py-1.5">{c.createdAt.toLocaleDateString("it-IT")}</td><td className="font-medium">Valore commessa (imponibile)</td><td></td><td></td><td className="text-right font-semibold">{eur(c.totaleImponibile)}</td>
            </tr>
            {movimenti.map((m, i) => {
              residuo -= m.importo;
              return (
                <tr key={i} className="border-b border-neutral-100">
                  <td className="py-1.5">{m.data.toLocaleDateString("it-IT")}</td>
                  <td>{m.voce}</td>
                  <td className="text-xs text-neutral-600">{m.tipo}</td>
                  <td className="text-right text-red-800">− {eur(m.importo)}</td>
                  <td className={`text-right font-semibold ${residuo < 0 ? "text-red-700" : "text-neutral-900"}`}>{eur(residuo)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(righeSenzaCosto > 0 || fasiAperte > 0) && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3">
            Costi ancora da consuntivare: {righeSenzaCosto} righe merce senza costo reale · {fasiAperte} fasi non chiuse. Il margine mostrato si aggiorna man mano.
          </p>
        )}
        <form action={aggiungiCostoManuale} className="flex flex-wrap items-end gap-2 mt-4 border-t border-neutral-200 pt-3">
          <input type="hidden" name="commessaId" value={c.id} />
          <input name="descrizione" placeholder="Altro costo (trasporto, noleggio…)" className={`${inp} w-64`} required />
          <select name="categoria" className={inp}><option value="ALTRO">Altro</option><option value="Trasporto">Trasporto</option><option value="Noleggio">Noleggio</option><option value="Materiale">Materiale</option></select>
          <input name="importo" placeholder="Importo €" className={`${inp} w-28`} required />
          <button className="btn-3d btn-3d-amber text-sm px-4 py-2">Aggiungi costo</button>
        </form>
        {c.costiManuali.length > 0 && gestoreIncassi && (
          <div className="mt-2 flex flex-wrap gap-2">
            {c.costiManuali.map((m) => (
              <form key={m.id} action={eliminaCostoManuale} className="text-[11px] font-bold text-neutral-800">
                <input type="hidden" name="id" value={m.id} />
                {m.descrizione} <button className="text-red-700 underline">elimina</button>
              </form>
            ))}
          </div>
        )}
      </details>
      )}

      {/* SALDO */}
      {mostra("SALDO", "POSA_APP") && (
      <details className="card-fase" style={{ "--fase": "#db2777" } as React.CSSProperties} open={apre("SALDO")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-1">5 · Saldo e conferma posa</h2></summary>
        <p className="text-xs text-neutral-600 mb-3">Fattura di saldo e incasso si possono fare quando vuoi, anche prima che arrivi il materiale, per portarsi avanti con i pagamenti. Con il saldo incassato si conferma il giorno di posa al cliente.</p>
        {c.saldoIncassato ? (
          <div className="text-sm text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2">
            ✔ Saldo incassato {eur(c.saldoImporto ?? 0)} il {c.saldoIncassatoIl?.toLocaleDateString("it-IT")}
            {c.fatturaSaldoNumero ? ` · fattura n. ${c.fatturaSaldoNumero}` : ""}{c.saldoModalita ? ` · ${c.saldoModalita}` : ""}
            {admin && (
              <form action={annullaSaldo} className="inline ml-3"><input type="hidden" name="id" value={c.id} /><button className="text-xs text-red-700 underline">annulla saldo</button></form>
            )}
          </div>
        ) : gestoreIncassi ? (
          <form action={registraSaldo} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={c.id} />
            <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Importo saldo €</label><input name="importo" defaultValue={Math.max(0, Math.round((c.totaleVendita - (c.accontoIncassato ? (c.accontoImportoIncassato ?? c.accontoImporto) : 0)) * 100) / 100)} className={`${inp} w-32`} /></div>
            <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">N° fattura saldo</label><input name="fatturaNumero" defaultValue={c.fatturaSaldoNumero ?? fattSaldo?.numero ?? ""} className={`${inp} w-32`} /></div>
            <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Data fattura</label><input type="date" name="fatturaData" defaultValue={fattSaldo ? fattSaldo.data.toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }) : ""} className={inp} /></div>
            <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Modalità</label><select name="modalita" defaultValue="Bonifico" className={inp}>{METODI_PAGAMENTO.map((m) => <option key={m.chiave} value={m.nome}>{m.nome}</option>)}</select></div>
            <button className="btn-3d btn-3d-green text-sm px-4 py-2">Registra saldo incassato</button>
          </form>
        ) : (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2">In attesa del saldo: lo registra l&apos;amministrazione.</p>
        )}
      </details>
      )}

      {/* POSA E FINE LAVORI */}
      {mostra("POSA_APP", "POSA") && (
      <details id="posa" className="card-fase scroll-mt-4" style={{ "--fase": "#f59e0b" } as React.CSSProperties} open={apre("POSA_APP","POSA")}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">6 · Posa e fine lavori</h2></summary>
        {mostra("POSA_APP") && (
        <form action={programmaPosa} className="flex flex-wrap items-end gap-2 mb-4">
          <input type="hidden" name="commessaId" value={c.id} />
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-neutral-800">Squadra / posatore</label>
            <select name="assegnatario" className={inp}>
              <option value="">Seleziona…</option>
              <optgroup label="Interni (utenti CRM)">
                {soloAttivi(tecnici).map((t) => <option key={t.id} value={`U:${t.id}`}>{t.nome}</option>)}
              </optgroup>
              {soggettiOperativi.length > 0 && (
                <optgroup label="Anagrafica (interni ed esterni)">
                  {soggettiOperativi.map((t) => <option key={t.id} value={`S:${t.id}`}>{t.ragioneSociale}{t.ruoli.includes("POSATORE_ESTERNO") ? " (esterno)" : ""}</option>)}
                </optgroup>
              )}
            </select>
          </div>
          <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Inizio posa</label><input type="datetime-local" name="dataInizio" required defaultValue={defaultData} className={inp} /></div>
          <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Giorni</label><input name="giorniPrevisti" defaultValue="1" className={`${inp} w-16`} /></div>
          <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Altri nella squadra</label><input name="squadra" className={`${inp} w-44`} /></div>
          <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Indirizzo (se diverso)</label><input name="indirizzo" className={`${inp} w-48`} /></div>
          <div className="flex flex-col gap-1"><label className="text-xs font-bold text-neutral-800">Note per la squadra</label><input name="note" className={`${inp} w-48`} /></div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 self-center"><input type="hidden" name="conSpuntaCliente" value="1" /><input type="checkbox" name="inviaCliente" value="1" /> ✉️ Invia al cliente</label>
            <button className="btn-3d btn-3d-blue text-sm px-4 py-2">Programma posa</button>
        </form>
        )}

        <div className="space-y-3">
          {c.pose.map((p) => (
            <div key={p.id} className="border border-neutral-200 rounded p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-neutral-900">
                  🛠️ dal {p.dataInizio.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })} · {p.giorniPrevisti} gg · {p.tipo === "ESTERNA" ? "esterna" : "interna"}{p.assegnatoNome ? ` · ${p.assegnatoNome}` : ""}
                </p>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${p.stato === "COMPLETATA" ? "bg-green-100 text-green-900" : p.stato === "IN_CORSO" ? "bg-indigo-100 text-indigo-900" : p.stato === "ANNULLATA" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>{p.stato.replace("_", " ")}</span>
              </div>
              {p.squadra && <p className="text-xs font-bold text-neutral-800">Squadra: {p.squadra}</p>}
              {p.indirizzo && <p className="text-xs font-bold text-neutral-800">📍 {p.indirizzo}</p>}
              {p.note && <p className="text-xs font-bold text-neutral-800">Note: {p.note}</p>}

              {p.foto.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {p.foto.map((f) => (
                    <a key={f.id} href={`/api/foto/posa/${f.id}`} target="_blank" rel="noreferrer" className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/foto/posa/${f.id}`} loading="lazy" alt={f.nome ?? "foto posa"} className="h-20 w-20 object-cover rounded border border-neutral-300" />
                      <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[9px] text-center">{f.categoria.toLowerCase()}</span>
                    </a>
                  ))}
                </div>
              )}

              {p.stato === "COMPLETATA" && (
                <div className="mt-2 text-xs text-neutral-900 bg-green-50 border border-green-200 rounded p-2">
                  Completata il {p.completataIl?.toLocaleString("it-IT")}{p.noteFine ? ` · ${p.noteFine}` : ""}
                  {p.firmaCliente && (
                    <div className="mt-1">
                      Firmato da <b>{p.nomeFirmatario ?? "cliente"}</b>:
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.firmaCliente} alt="firma cliente" className="h-14 bg-white border border-neutral-300 rounded mt-1" />
                    </div>
                  )}
                </div>
              )}

              {(p.stato === "PROGRAMMATA" || p.stato === "IN_CORSO") && (
                <div className="mt-2 space-y-2">
                  {p.stato === "PROGRAMMATA" && !c.saldoIncassato && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">Saldo non ancora incassato: la conferma del giorno di posa e l&apos;uscita del materiale restano bloccate.</p>
                  )}
                  {p.stato === "PROGRAMMATA" && c.saldoIncassato && !p.confermata && (
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={confermaGiornoPosa} className="inline">
                        <input type="hidden" name="posaId" value={p.id} />
                        <button className="btn-3d btn-3d-purple text-sm px-4 py-2">Conferma giorno di posa</button>
                      </form>
                      {c.cliente.email && (
                        <a
                          className="text-xs text-blue-800 underline"
                          href={`mailto:${c.cliente.email}?subject=${encodeURIComponent("Conferma giorno di posa — commessa " + numeroCommessa(c))}&body=${encodeURIComponent(`Gentile ${c.cliente.nome},\n\nconfermiamo che la posa avrà inizio il ${p.dataInizio.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })} (durata prevista ${p.giorniPrevisti} giorni).\n\nCordiali saluti`)}`}
                        >
                          ✉ scrivi la conferma al cliente
                        </a>
                      )}
                    </div>
                  )}
                  {p.confermata && p.stato === "PROGRAMMATA" && (
                    <p className="text-xs text-green-900">✔ Giorno di posa confermato il {p.confermataIl?.toLocaleDateString("it-IT")}</p>
                  )}
                  {p.stato === "PROGRAMMATA" && c.saldoIncassato && (
                    <form action={avviaPosa} className="inline">
                      <input type="hidden" name="posaId" value={p.id} />
                      <button className="btn-3d btn-3d-teal text-sm px-4 py-2">Avvia posa</button>
                    </form>
                  )}
                  <details>
                    <summary className="text-sm font-bold text-blue-800 cursor-pointer">Carica foto (prima / durante / problemi)</summary>
                    <form action={caricaFotoPosa} className="mt-2 space-y-2">
                      <input type="hidden" name="posaId" value={p.id} />
                      <select name="categoria" className={inp}><option value="PRIMA">Prima</option><option value="DURANTE">Durante</option><option value="PROBLEMA">Problema</option></select>
                      <p className="text-xs text-neutral-600">Scegli la categoria, poi le foto: partono da sole, una alla volta.</p>
                      <FotoRilievo name="foto" invio={{ url: `/api/posa/${p.id}/foto`, leggi: ["categoria"], aggiorna: true }} />
                    </form>
                  </details>
                  <details>
                    <summary className="text-xs font-semibold text-green-800 cursor-pointer">Fine lavori: verbale, firma e costo</summary>
                    <form action={completaPosa} className="mt-2 space-y-2">
                      <input type="hidden" name="posaId" value={p.id} />
                      <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-900 bg-neutral-50 border border-neutral-200 rounded p-2">
                        <span className="font-bold">Come è finita la posa?</span>
                        <label className="flex items-center gap-1"><input type="radio" name="esitoPosa" value="COMPLETA" defaultChecked /> Finita: al cliente la richiesta di recensione, il commerciale porta il kit</label>
                        <label className="flex items-center gap-1"><input type="radio" name="esitoPosa" value="PARZIALE" /> Parziale, si torna solo per finire: al cliente le scuse, si apre un intervento di fine posa che il centralino fissa</label>
                        <label className="flex items-center gap-1"><input type="radio" name="esitoPosa" value="PARZIALE_MATERIALE" /> Parziale, serve materiale (mancante, rotto o in garanzia): intervento di fine posa, prima passa all&apos;ufficio ordini, all&apos;arrivo il centralino lo fissa</label>
                        <input name="materialeServe" placeholder="Se serve materiale: cosa manca o cosa è rotto / in garanzia" className={`${inp} w-full`} />
                        <label className="flex items-center gap-1 font-bold"><input type="hidden" name="conSpuntaCliente" value="1" /><input type="checkbox" name="inviaCliente" value="1" /> ✉️ Invia al cliente</label>
                      </div>
                      {pp?.dati.senzaRilievo && <DateFineLavoriFiltri oggi={chiaveGiorno(new Date())} />}
                      <textarea name="noteFine" rows={3} placeholder="Note di fine lavori, eventuali riserve…" className={`${inp} w-full`} />
                      <FotoRilievo name="foto" invio={{ url: `/api/posa/${p.id}/foto`, campi: { categoria: "DOPO" } }} />
                      <input name="nomeFirmatario" placeholder="Nome di chi firma" className={`${inp} w-64`} />
                      <FirmaCliente name="firmaCliente" />
                      <div className="bg-neutral-50 border border-neutral-200 rounded p-2 space-y-2">
                        <p className="text-xs font-bold text-neutral-800">Costo posa</p>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-900">
                          <label className="flex items-center gap-1"><input type="radio" name="tipoCosto" value="INTERNA" defaultChecked={p.tipo !== "ESTERNA"} /> Posa interna (ore × costo orario)</label>
                          <label className="flex items-center gap-1"><input type="radio" name="tipoCosto" value="ESTERNA" defaultChecked={p.tipo === "ESTERNA"} /> Squadra esterna (fattura)</label>
                        </div>
                        <div className="flex flex-wrap items-end gap-2">
                          <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Ore totali</label><input name="ore" className={`${inp} w-20`} /></div>
                          <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Costo orario €</label><input name="costoOrario" defaultValue={costoOrarioUtente(p.assegnatoUtenteId) as string | number} className={`${inp} w-24`} /></div>
                          <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">oppure forfait interno €</label><input name="forfait" className={`${inp} w-28`} /></div>
                          <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Fattura squadra n°</label><input name="fatturaNumero" className={`${inp} w-28`} /></div>
                          <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Importo fattura €</label><input name="fatturaImporto" className={`${inp} w-28`} /></div>
                        </div>
                      </div>
                      <button className="btn-3d btn-3d-green text-sm px-4 py-2">Chiudi posa e fine lavori</button>
                    </form>
                  </details>
                  <form action={annullaPosa}><input type="hidden" name="posaId" value={p.id} /><button className="text-xs text-red-700 underline">annulla posa</button></form>
                </div>
              )}
            </div>
          ))}
          {c.pose.length === 0 && <p className="text-xs text-neutral-600">Nessuna posa programmata.</p>}
        </div>
      </details>
      )}

      {/* CHIUSURA */}
      {mostra("KIT") && (c.stato === "LAVORI_ESEGUITI" || c.stato === "CHIUSA") && (
        <details className="card-fase" style={{ "--fase": "#16a34a" } as React.CSSProperties} open={apre("KIT")}>
          <summary className="cursor-pointer list-none"><h2 className="mb-3">7 · Chiusura commessa</h2></summary>
          {c.stato === "CHIUSA" ? (
            <div className="text-sm text-neutral-900 space-y-1">
              <p className="text-green-900 bg-green-50 border border-green-200 rounded px-3 py-2">✔ Commessa chiusa il {c.chiusaIl?.toLocaleDateString("it-IT")} · garanzia {c.garanziaMesi} mesi{c.fatturaFinaleNote ? ` · ${c.fatturaFinaleNote}` : ""}</p>
              {admin && <form action={riapriCommessa}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-red-700 underline">riapri commessa</button></form>}
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="text-xs text-neutral-900 space-y-1">
                <li>{c.saldoIncassato ? "✔" : "✖"} Saldo incassato</li>
                <li>{fasiAperte === 0 ? "✔" : "✖"} Fasi chiuse{fasiAperte ? ` (${fasiAperte} aperte)` : ""}</li>
                <li>{righeSenzaCosto === 0 ? "✔" : "✖"} Costi di acquisto inseriti{righeSenzaCosto ? ` (mancano ${righeSenzaCosto} righe)` : ""}</li>
              </ul>
              <p className="text-xs font-bold text-neutral-800">Margine finale: <b>{eur(margine)}</b> ({marginePerc.toFixed(1)}%)</p>
              {gestoreIncassi ? (
                <form action={chiudiCommessa} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="fatturaFinaleNote" placeholder="Note fatturazione finale" className={`${inp} w-64`} />
                  <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Garanzia (mesi)</label><input name="garanziaMesi" defaultValue={24} className={`${inp} w-20`} /></div>
                  <button className="btn-3d btn-3d-green text-sm px-4 py-2">Chiudi commessa</button>
                </form>
              ) : <p className="text-xs text-amber-900">La chiusura la fa l&apos;amministrazione.</p>}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {c.cliente.email && (
                  <a className="text-blue-800 underline" href={`mailto:${c.cliente.email}?subject=${encodeURIComponent("Come è andata la posa?")}&body=${encodeURIComponent(`Gentile ${c.cliente.nome},\n\ngrazie per averci scelto. Se è soddisfatto del lavoro, ci farebbe piacere una sua recensione.\n\nCordiali saluti`)}`}>✉ chiedi recensione al cliente</a>
                )}
                <form action={segnaRecensioneRichiesta}><input type="hidden" name="id" value={c.id} /><button className="text-neutral-700 underline">segna recensione richiesta</button></form>
                {c.recensioneRichiestaIl && <span className="text-green-900">richiesta il {c.recensioneRichiestaIl.toLocaleDateString("it-IT")}</span>}
              </div>
            </div>
          )}
        </details>
      )}

      {/* KIT AL CLIENTE (raccolta punti) */}
      {mostra("POSA", "KIT") && <KitCliente commessaId={c.id} stato={c.stato} commercialeId={c.preventivo.commercialeId} utente={utente} ok={kitOk} errore={kitErrore} />}

      {/* INTERVENTI DEL PROGETTO (Ugo 21/11/2026): fine posa, manutenzione, sopralluogo, secondo rilievo… con riordino del materiale e report */}
      {pp?.dati.senzaRilievo && (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-950">
          💧 <b>Cambio filtri Purafonte</b>:{" "}
          {cambioFiltri
            ? <>prossimo cambio (n.{cambioFiltri.numero}) entro il <b>{cambioFiltri.scadenza.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" })}</b>{cambioFiltri.stato === "FISSATO" ? " — già fissato in calendario" : " — il cliente riceve le email di promemoria"}.</>
            : (c.stato === "LAVORI_ESEGUITI" || c.stato === "CHIUSA")
              ? <>il giro dei filtri non è ancora partito.{" "}
                  <form action={aggiungiCicloFiltriAction} className="inline-flex flex-wrap items-center gap-2 align-middle">
                    <input type="hidden" name="commessaId" value={c.id} />
                    <label className="text-xs">Fine lavori del <input type="date" name="base" defaultValue={new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" })} className="border rounded px-1 py-0.5" /></label>
                    <button className="btn-3d btn-3d-teal text-xs px-2 py-1">💧 Avvia il promemoria filtri</button>
                  </form>{" "}</>
              : <>parte da solo a lavori finiti: il cliente riceve un&apos;email un mese prima di ogni scadenza annuale.</>}{" "}
          <Link href="/assistenza/filtri" className="underline font-bold">Apri l&apos;elenco dei cambi filtri</Link>
        </div>
      )}

      <details id="interventi" className="card-fase scroll-mt-4" style={{ "--fase": "#dc2626" } as React.CSSProperties} open={!!intSel || (c.assistenze.some((a) => eAperto(a.stato)) && apre("POSA", "POSA_APP"))}>
        <summary className="cursor-pointer list-none"><h2 className="mb-1">🛠️ Interventi del progetto ({c.assistenze.filter((a) => eAperto(a.stato)).length} da fare · {c.assistenze.length} in tutto)</h2></summary>
        <p className="text-xs text-neutral-600 mb-3">Per finire una posa parziale, una manutenzione, un sopralluogo o un secondo rilievo. Se serve materiale l&apos;intervento passa prima dall&apos;ufficio ordini; poi si fissa chi va e il giorno (va nel suo calendario) e si chiude con il report.</p>
        <div className="space-y-3">
          {c.assistenze.map((a) => (
            <div key={a.id} id={`intervento-${a.id}`} className={`scroll-mt-4 rounded border px-3 py-2 ${eAperto(a.stato) ? "border-red-200 bg-red-50/40" : "border-neutral-200 bg-white"}`}>
              <p className="text-sm text-neutral-900">
                <b>{nomeIntervento(a.tipo)} n.{a.numero}</b> · <span className="font-semibold">{a.stato === "IN_ATTESA_RICAMBIO" ? "in attesa del materiale" : a.stato === "APERTA" ? "da fissare" : a.stato === "PROGRAMMATA" ? "fissato" : a.stato === "RISOLTA" ? "chiuso" : a.stato.toLowerCase()}</span>
                {a.dataIntervento ? ` · ${a.dataIntervento.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}{a.assegnatoNome ? ` · ${a.assegnatoNome}` : ""}{a.inGaranzia ? "" : " · fuori garanzia"}
              </p>
              <p className="text-sm text-neutral-800">{a.descrizione}{a.ricambioNote ? <> · <span className="text-red-800">materiale: {a.ricambioNote}</span></> : null}</p>
              {intSel === a.id && intOk && <p className="mt-1 rounded border border-green-300 bg-green-50 px-2 py-1 text-sm font-semibold text-green-900">✅ {intOk}</p>}
              {intSel === a.id && intErr && <p className="mt-1 rounded border border-red-300 bg-red-50 px-2 py-1 text-sm font-semibold text-red-800">⚠️ {intErr}</p>}
              {a.esito && <p className="text-sm text-green-900 mt-1">📝 Report: {a.esito}{a.lavoroFinito ? " · lavoro finito" : ""}</p>}
              {/* materiale e foto dell'intervento: restano qui, non nel rilievo del progetto (Ugo 1/12/2026) */}
              {(() => {
                const mat = c.righeOrdine.filter((r) => r.assistenzaId === a.id);
                return (
                  <details className="mt-2 rounded border border-neutral-200 bg-white/70 px-2 py-1.5" open={eAperto(a.stato)}>
                    <summary className="cursor-pointer text-xs font-bold text-neutral-800">📦 Materiale ({mat.length}) e 📷 foto dell&apos;intervento</summary>
                    {mat.length > 0 && (() => {
                      // Strada del materiale dell'intervento (Ugo 1/12/2026: pulsanti colorati e ordini fatti da qui, senza cercare nella pratica)
                      const statoRiga = (r: (typeof mat)[number]) => r.arrivato ? 4 : r.ordinato || (r.ordineFornitore && r.ordineFornitore.stato !== "BOZZA" && r.ordineFornitore.stato !== "ANNULLATO") ? (r.ordineFornitore?.stato === "INVIATO" ? 2 : 3) : 1;
                      const conta = [0, 0, 0, 0, 0];
                      for (const r of mat) conta[statoRiga(r)]++;
                      const [, daOrd, inAttesa, confermati, arrivati] = conta;
                      const adesso = daOrd ? 1 : inAttesa ? 2 : confermati ? 3 : 5;
                      const doppioni = (() => { const v = new Set<string>(); let n = 0; for (const r of mat.filter((x) => statoRiga(x) === 1)) { const k = `${r.descrizione}|${r.fornitoreId ?? ""}|${r.costoPrevisto ?? ""}`; if (v.has(k)) n++; else v.add(k); } return n; })();
                      const prossimo = daOrd ? "Ordina il materiale: un pulsante per ogni fornitore qui sotto." : inAttesa ? "Aspettiamo la conferma del fornitore: quando arriva premi «Conferma»." : confermati ? "Confermato: quando arriva in magazzino premi «Segna arrivato»." : "Tutto arrivato: fissa chi va e il giorno qui sotto, poi chiudi con il report.";
                      const passi: [number, string, number | null, string][] = [
                        [1, "Da ordinare", daOrd, "btn-3d-amber"], [2, "In attesa di conferma", inAttesa, "btn-3d-purple"],
                        [3, "Confermato", confermati, "btn-3d-blue"], [4, "Arrivato", arrivati, "btn-3d-green"], [5, "Fissa il giorno e chiudi con il report", null, "btn-3d-teal"],
                      ];
                      // da ordinare, per fornitore (le righe senza fornitore insieme, con la tendina)
                      const daOrdinare = mat.filter((r) => statoRiga(r) === 1 && !r.ordineFornitore);
                      // ordine già creato ma non ancora inviato al fornitore (bozza): si apre l'invio
                      const bozze = [...new Map(mat.filter((r) => statoRiga(r) === 1 && r.ordineFornitore).map((r) => [r.ordineFornitore!.id, { ...r.ordineFornitore!, fornitore: r.fornitoreNome ?? "", n: mat.filter((x) => x.ordineFornitore?.id === r.ordineFornitore!.id).length }])).values()];
                      const perFornitore = [...new Set(daOrdinare.map((r) => r.fornitoreId ?? ""))].map((fid) => ({ fid, nome: daOrdinare.find((r) => (r.fornitoreId ?? "") === fid)?.fornitoreNome ?? "", righe: daOrdinare.filter((r) => (r.fornitoreId ?? "") === fid) }));
                      const ordini = [...new Map(mat.filter((r) => r.ordineFornitore && statoRiga(r) > 1 && statoRiga(r) < 4).map((r) => [r.ordineFornitore!.id, { ...r.ordineFornitore!, fornitore: r.fornitoreNome ?? "", n: mat.filter((x) => x.ordineFornitore?.id === r.ordineFornitore!.id).length }])).values()];
                      return (
                        <div className="mt-2 space-y-2">
                          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
                            <p className="text-xs font-bold text-neutral-800">🚚 Strada del materiale</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {passi.map(([n, t, q, col], i) => (
                                <span key={n} className="flex items-center gap-1.5">
                                  {i > 0 && <span className="text-neutral-400">→</span>}
                                  <span className={`btn-3d ${n === adesso ? col : n < adesso ? "btn-3d-outline opacity-70" : "btn-3d-outline"} pointer-events-none px-2 py-1 text-[11px]`}>
                                    {n < adesso ? "✓" : `${n}`} · {t}{q !== null ? `: ${q}` : ""}
                                  </span>
                                </span>
                              ))}
                            </div>
                            <p className="mt-1.5 text-xs font-semibold text-neutral-900">👉 Adesso: {prossimo}</p>
                          </div>

                          {bozze.length > 0 && (
                            <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-2">
                              <p className="text-xs font-bold text-orange-900">✉️ Ordini creati, da inviare al fornitore</p>
                              <ul className="mt-1 space-y-1">
                                {bozze.map((o) => (
                                  <li key={o.id} className="flex flex-wrap items-center gap-2 rounded border border-orange-100 bg-white px-2 py-1 text-xs text-neutral-900">
                                    <span className="min-w-0 flex-1"><b>Ordine {o.numero}/{o.anno}</b> · {o.fornitore} · {o.n} {o.n === 1 ? "riga" : "righe"} · <b className="text-orange-800">non ancora inviato</b></span>
                                    <a href={`/ordini-fornitori/${o.id}?passo=invio`} className="btn-3d btn-3d-orange px-2 py-1 text-[11px]">✉️ Invia l&apos;ordine</a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {eAperto(a.stato) && perFornitore.length > 0 && (
                            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2">
                              <p className="text-xs font-bold text-amber-900">① Da ordinare ({daOrdinare.length})</p>
                              {/* stessa tabella con le spunte del materiale della pratica (Ugo 1/12/2026: «come nel progetto, così è tutto uguale») */}
                              <form action={creaOrdineDaRighe} className="mt-2 rounded border border-amber-200 bg-white p-2">
                                <input type="hidden" name="commessaId" value={c.id} />
                                <div className="overflow-x-auto">
                                  <table className="w-full text-sm">
                                    <thead><tr className="text-left text-xs text-neutral-600 border-b border-neutral-200"><th className="py-1 w-6"></th><th>Descrizione</th><th className="text-right pr-3">Q.tà</th><th>Fornitore</th><th className="text-right">Costo previsto</th><th></th></tr></thead>
                                    <tbody>
                                      {perFornitore.flatMap((g) => g.righe.map((r, i) => (
                                        <Fragment key={r.id}>
                                          {i === 0 && <tr className="bg-neutral-100"><td colSpan={6} className="py-1 px-2 text-xs font-bold uppercase tracking-wide text-neutral-700">{g.fid ? g.nome || "Fornitore" : "Fornitore da scegliere"}</td></tr>}
                                          <tr className="border-b border-neutral-100 align-top">
                                            <td className="py-1.5"><input type="checkbox" name="riga" value={r.id} aria-label={`Spunta ${r.descrizione}`} /></td>
                                            <td className="py-1.5 pr-2">{r.descrizione}{r.note ? <span className="text-xs text-neutral-600"> ({r.note})</span> : null}</td>
                                            <td className="py-1.5 text-right pr-3">{r.quantita}</td>
                                            <td className="py-1.5 text-xs">{puoGestireOrdini(utente)
                                              ? <FornitoreRiga rigaId={r.id} fornitoreId={r.fornitoreId} fornitori={fornitoriLista} azione={impostaFornitoreRiga} />
                                              : (r.fornitoreNome ?? <span className="text-amber-800">da scegliere</span>)}</td>
                                            <td className="py-1.5 text-right text-xs">{r.costoPrevisto !== null ? eur(r.costoPrevisto) : ""}</td>
                                            <td className="py-1.5 text-right">{r.complemento && <AzioniRigaMateriale rigaId={r.id} descrizione={r.descrizione} quantita={r.quantita} note={r.note} azioni={{ modifica: modificaComplementoRiga.bind(null, r.id), duplica: duplicaComplementoRiga.bind(null, r.id), elimina: eliminaComplementoRiga.bind(null, r.id) }} />}</td>
                                          </tr>
                                        </Fragment>
                                      )))}
                                    </tbody>
                                  </table>
                                </div>
                                <BarraAzioniMateriale fornitori={fornitoriLista} progetti={altriProgetti} uffici={UFFICI} puoOrdinare={puoGestireOrdini(utente)}
                                  azioni={{ ordine: creaOrdineDaRighe, sposta: spostaRigheProgetto, task: taskDaRighe, elimina: eliminaRigheMateriale, rimanda: rimandaRighe }} />
                              </form>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {doppioni > 0 && <form action={togliMaterialeIntervento}><input type="hidden" name="assistenzaId" value={a.id} /><input type="hidden" name="modo" value="doppioni" /><button className="btn-3d btn-3d-outline px-2 py-1 text-[11px] text-red-700">🧹 Togli i doppioni ({doppioni})</button></form>}
                                <form action={togliMaterialeIntervento}><input type="hidden" name="assistenzaId" value={a.id} /><input type="hidden" name="modo" value="tutto" /><button className="btn-3d btn-3d-outline px-2 py-1 text-[11px] text-red-700">🗑 Togli tutto il materiale da ordinare ({daOrdinare.length})</button></form>
                              </div>
                            </div>
                          )}

                          {ordini.length > 0 && (
                            <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-2">
                              <p className="text-xs font-bold text-purple-900">②③ Ordini di questo intervento</p>
                              <ul className="mt-1 space-y-1">
                                {ordini.map((o) => (
                                  <li key={o.id} className="flex flex-wrap items-center gap-2 rounded border border-purple-100 bg-white px-2 py-1 text-xs text-neutral-900">
                                    <span className="min-w-0 flex-1"><b>Ordine {o.numero}/{o.anno}</b> · {o.fornitore} · {o.n} {o.n === 1 ? "riga" : "righe"} · <b className={o.stato === "INVIATO" ? "text-purple-800" : "text-blue-800"}>{o.stato === "INVIATO" ? "in attesa di conferma" : "confermato, aspettiamo l'arrivo"}</b></span>
                                    {o.stato === "INVIATO"
                                      ? <a href={`/ordini-fornitori/${o.id}?passo=conferma`} className="btn-3d btn-3d-purple px-2 py-1 text-[11px]">✅ Conferma del fornitore</a>
                                      : <a href={`/ordini-fornitori/${o.id}?passo=arrivo`} className="btn-3d btn-3d-blue px-2 py-1 text-[11px]">📦 Segna arrivato</a>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {mat.some((r) => statoRiga(r) === 4) && (
                            <div className="rounded-lg border border-green-200 bg-green-50/50 p-2">
                              <p className="text-xs font-bold text-green-900">④ Arrivato ({arrivati})</p>
                              <ul className="mt-1 text-xs text-neutral-900">{mat.filter((r) => statoRiga(r) === 4).map((r) => <li key={r.id}>✓ {r.descrizione} × {r.quantita}{r.fornitoreNome ? ` · ${r.fornitoreNome}` : ""}</li>)}</ul>
                            </div>
                          )}
                          <a href={`/commesse/${c.id}?passo=MATERIALE#materiale-pratica`} className="inline-block text-[11px] text-blue-800 underline">Vedi tutto il materiale della pratica</a>
                        </div>
                      );
                    })()}
                    {eAperto(a.stato) && <MaterialeIntervento salvato={intSel === a.id && intOk ? intT ?? intOk : null} nonSalvato={intSel === a.id && !!intErr && !intOk} azione={aggiungiMaterialeIntervento} assistenzaId={a.id} brandId={c.brandId} fornitori={fornitoriLista} />}
                    {(fileRilievoProgetto.length > 0 || c.rilievi.some((r) => r.allegati.length)) && (
                      <details className="mt-2 rounded border border-sky-200 bg-sky-50/50 px-2 py-1.5">
                        <summary className="cursor-pointer text-xs font-bold text-sky-900">📏 Rilievo, misure e moduli del progetto (da consultare per ordinare)</summary>
                        <ul className="mt-1 space-y-0.5 text-xs">
                          {c.rilievi.filter((r) => r.misure).map((r) => <li key={r.id} className="whitespace-pre-line text-neutral-800"><b>Misure del rilievo{r.dataOra ? ` del ${r.dataOra.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}` : ""}:</b> {r.misure}</li>)}
                          {c.rilievi.flatMap((r) => r.allegati).map((f) => <li key={f.id}><a href={`/api/foto/rilievo/${f.id}`} target="_blank" rel="noreferrer" className="text-blue-800 underline">📎 {f.nome ?? "file del rilievo"}</a></li>)}
                          {fileRilievoProgetto.map((d) => <li key={d.id}><a href={`/api/documenti/${d.id}`} target="_blank" rel="noreferrer" className="text-blue-800 underline">📁 {d.cartella} · {d.nome}</a></li>)}
                        </ul>
                      </details>
                    )}
                    <p className="mt-1 text-[11px] text-neutral-600">Il materiale va all&apos;ufficio ordini con quello della pratica (ordine, conferma, arrivo in magazzino) e il costo resta sul progetto.</p>
                    <div className="mt-2"><Documenti entita="ASSISTENZA" entitaId={a.id} titolo="Foto e file dell'intervento" /></div>
                  </details>
                );
              })()}
              {eAperto(a.stato) && (
                <div className="mt-2 flex flex-col gap-2">
                  <form action={aggiornaAssistenza} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Chi va</label>
                      <select name="assegnatoUtenteId" defaultValue={a.assegnatoUtenteId ?? ""} className={inp}><option value="">—</option>{soloAttivi(tecnici, a.assegnatoUtenteId).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></div>
                    <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Giorno e ora</label>
                      <input type="datetime-local" name="dataIntervento" defaultValue={a.dataIntervento ? perInput(a.dataIntervento) : ""} className={inp} /></div>
                    <button className="btn-3d btn-3d-blue text-sm px-3 py-1.5">📅 Fissa l&apos;intervento</button>
                    {a.stato === "IN_ATTESA_RICAMBIO" && <span className="text-xs text-amber-800">Il materiale non è ancora arrivato: puoi già fissare il giorno.</span>}
                  </form>
                  <details>
                    <summary className="text-xs font-semibold text-green-800 cursor-pointer">✅ Chiudi con il report</summary>
                    <form action={aggiornaAssistenza} className="mt-2 space-y-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="stato" value="RISOLTA" />
                      <textarea name="esito" required rows={3} placeholder="Report: cosa è stato fatto, cosa resta, note per l'ufficio" className={`${inp} w-full`} />
                      <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-900">
                        {a.tipo === "FINE_POSA" && <label className="flex items-center gap-1 font-semibold"><input type="checkbox" name="lavoroFinito" value="1" defaultChecked /> Lavoro finito: lavori eseguiti, al commerciale il kit</label>}
                        {a.tipo === "FINE_POSA" && <label className="flex items-center gap-1 font-bold"><input type="hidden" name="conSpuntaCliente" value="1" /><input type="checkbox" name="inviaCliente" value="1" /> ✉️ Invia al cliente la richiesta di recensione</label>}
                        <input name="costo" inputMode="decimal" placeholder="Costo €" className={`${inp} w-28`} />
                      </div>
                      <button className="btn-3d btn-3d-green text-sm px-4 py-2">Chiudi l&apos;intervento</button>
                    </form>
                  </details>
                </div>
              )}
            </div>
          ))}
        </div>
        <form action={creaAssistenza} className="mt-3 rounded border border-neutral-200 bg-neutral-50 p-3 space-y-2">
          <input type="hidden" name="commessaId" value={c.id} />
          <p className="text-sm font-bold text-neutral-900">➕ Nuovo intervento</p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Motivo</label>
              <select name="tipo" defaultValue="FINE_POSA" className={inp}>{TIPI_INTERVENTO.map((t) => <option key={t.chiave} value={t.chiave}>{t.emoji} {t.nome}</option>)}</select></div>
            <div className="flex flex-col gap-1 flex-1 min-w-48"><label className="text-[11px] font-bold text-neutral-800">Cosa c&apos;è da fare</label>
              <input name="descrizione" required placeholder="es. montare la zanzariera della cucina, verificare l'infiltrazione" className={`${inp} w-full`} /></div>
            <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Chi va (facoltativo)</label>
              <select name="assegnatoUtenteId" className={inp}><option value="">—</option>{soloAttivi(tecnici).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></div>
            <div className="flex flex-col gap-1"><label className="text-[11px] font-bold text-neutral-800">Giorno (facoltativo)</label>
              <input type="datetime-local" name="dataIntervento" className={inp} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-xs font-semibold text-red-900"><input type="checkbox" name="serveMateriale" value="1" /> Serve materiale (mancante, rotto o in garanzia): passa prima all&apos;ufficio ordini</label>
            <input name="materialeServe" placeholder="cosa serve" className={`${inp} flex-1 min-w-48`} />
            <button className="btn-3d btn-3d-pink text-sm px-4 py-2">Apri l&apos;intervento</button>
          </div>
          <p className="text-[11px] text-neutral-600">Senza giorno, il centralino riceve il task per fissarlo. <Link href="/assistenza" className="underline">Tutti gli interventi</Link></p>
        </form>
      </details>

      {/* TIMELINE */}
      <details id="storico" className="card-fase scroll-mt-4" style={{ "--fase": "#2563eb" } as React.CSSProperties} open={false}>
        <summary className="cursor-pointer list-none"><h2 className="mb-3">Storico</h2></summary>
        <form action={aggiungiNotaCommessa} className="flex gap-2 mb-3">
          <input type="hidden" name="id" value={c.id} />
          <input name="testo" placeholder="Aggiungi una nota…" className={`${inp} flex-1`} />
          <button className="btn-3d btn-3d-dark text-sm px-4 py-2">Aggiungi</button>
        </form>
        <ul className="space-y-1.5">
          {c.eventi.map((e) => (
            <li key={e.id} className="text-sm text-neutral-900">
              <span className="text-xs text-neutral-500">{e.createdAt.toLocaleString("it-IT")}{e.utenteNome ? ` · ${e.utenteNome}` : ""} — </span>
              {e.testo}
            </li>
          ))}
        </ul>
      </details>
      <div className="mb-4"><FotoProgetto commessaId={c.id} preventivoId={c.preventivoId} /></div>
      <div id="documenti" className="scroll-mt-4">
        <Documenti entita="COMMESSA" entitaId={c.id} titolo="Documenti della commessa" />
      </div>
    </div>
  );
}
