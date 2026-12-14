// Pergola Cielo = RETRA (Ugo 14/12/2026): carica da solo griglie, modelli e optional la prima volta dopo una nuova versione
// (apertura di un'offerta, listino della pratica). Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { TIPOLOGIE_RETRA, SCONTO_MODELLO_RETRA, descrizioneRetra, optionalRetra, prodottiRetra } from "./retra";

export const VERSIONE_RETRA = "2026-12-14";
const CHIAVE = "retra_versione";

export async function caricaRetra() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_RETRA } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = prodottiRetra().filter((c) => !esistentiP.has(c.tipologia));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((c) => ({ brandId: brand.id, ...c, coefficienteRicarico: 1 })), skipDuplicates: true });
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_RETRA } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = TIPOLOGIE_RETRA.filter((t) => !esistentiM.has(t));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((t) => ({ brandId: brand.id, tipologia: t, famiglia: "OUTDOOR", gruppo: "BIOCLIMATICA", descrizioneTecnica: descrizioneRetra(t), immagineUrl: "/cataloghi/cielo/foto.jpg", modalitaCalcolo: "GRIGLIA", scontoAcquisto: SCONTO_MODELLO_RETRA })),
      skipDuplicates: true,
    });
  }
  const chiave = (o: { listino: string | null; categoria: string; nome: string }) => `${o.listino}|${o.categoria}|${o.nome}`;
  const tutti = optionalRetra();
  const esistentiO = new Set((await prisma.optional.findMany({ where: { brandId: brand.id, listino: { in: TIPOLOGIE_RETRA } }, select: { listino: true, categoria: true, nome: true } })).map(chiave));
  const nuoviO = tutti.filter((o) => !esistentiO.has(chiave(o)));
  if (nuoviO.length) await prisma.optional.createMany({ data: nuoviO.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: [] })) });
  if (nuoviP.length || nuoviM.length || nuoviO.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length, optional: nuoviO.length };
}

export async function assicuraRetra() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_RETRA) return null;
  try {
    const r = await caricaRetra();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_RETRA }, update: { valore: VERSIONE_RETRA } });
    return r;
  } catch (e) { console.error("assicuraRetra", e); return null; }
}
