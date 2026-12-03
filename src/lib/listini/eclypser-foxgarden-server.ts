// Plissé Eclypser e Fox Garden (Ugo 3/12/2026): carica da solo griglie, modelli e optional la prima volta dopo una nuova versione,
// all'apertura di un'offerta o del listino della pratica. Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import griglieData from "../../../prisma/seed-data/eclypser_foxgarden_prodotti.json";
import { GRUPPO_TENDE_INTERNE, SCONTO_ACQUISTO_ECLYPSER_FOXGARDEN, aVendita, VERSIONI, coloriTessutoEclypserFoxGarden, optionalEclypserFoxGarden } from "./eclypser-foxgarden";

export const VERSIONE_ECLYPSER_FOXGARDEN = "2026-12-03b";
const CHIAVE = "eclypser_foxgarden_versione";

type Cella = { tipologia: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };

const griglie = () => griglieData as Cella[];

/** Crea le voci mancanti per il marchio P&C; ritorna quante. */
export async function caricaEclypserFoxGarden() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const tipologie = VERSIONI.map((v) => v.tipologia);
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = griglie().filter((c) => !esistentiP.has(c.tipologia));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((c) => ({ brandId: brand.id, ...c, prezzoBase: aVendita(c.prezzoBase), colore: "STANDARD", coefficienteRicarico: 1 })), skipDuplicates: true });
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = VERSIONI.filter((v) => !esistentiM.has(v.tipologia));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((v) => ({
        brandId: brand.id, tipologia: v.tipologia, famiglia: "INDOOR", gruppo: GRUPPO_TENDE_INTERNE, descrizioneTecnica: v.descrizione,
        immagineUrl: v.tipologia.startsWith("ECLYPSER_") ? "/cataloghi/eclypser/foto.jpg" : "/cataloghi/fox-garden/foto.jpg",
        modalitaCalcolo: "GRIGLIA", scontoAcquisto: SCONTO_ACQUISTO_ECLYPSER_FOXGARDEN,
      })),
      skipDuplicates: true,
    });
  }
  const chiave = (o: { listino: string | null; categoria: string; nome: string }) => `${o.listino}|${o.categoria}|${o.nome}`;
  const tutti = [...optionalEclypserFoxGarden(), ...coloriTessutoEclypserFoxGarden()];
  const listini = [...new Set(tutti.map((o) => o.listino))];
  const esistentiO = new Set((await prisma.optional.findMany({ where: { brandId: brand.id, listino: { in: listini } }, select: { listino: true, categoria: true, nome: true } })).map(chiave));
  const nuoviO = tutti.filter((o) => !esistentiO.has(chiave(o)));
  if (nuoviO.length) await prisma.optional.createMany({ data: nuoviO.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: [] })) });
  if (nuoviP.length || nuoviM.length || nuoviO.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length, optional: nuoviO.length };
}

/** Una volta per versione (offerta, listino della pratica). */
export async function assicuraEclypserFoxGarden() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_ECLYPSER_FOXGARDEN) return null;
  try {
    const r = await caricaEclypserFoxGarden();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_ECLYPSER_FOXGARDEN }, update: { valore: VERSIONE_ECLYPSER_FOXGARDEN } });
    return r;
  } catch (e) { console.error("assicuraEclypserFoxGarden", e); return null; }
}
