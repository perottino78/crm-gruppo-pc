// Celini in PVC (Ugo 3/12/2026): carica da solo griglie e modelli la prima volta dopo una nuova versione (offerta, listino della pratica).
// Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { TIPOLOGIE_CELINI, descrizioneCelino, prodottiCelini } from "./celini";

export const VERSIONE_CELINI = "2026-12-03";
const CHIAVE = "celini_pvc_versione";

export async function caricaCelini() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_CELINI } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = prodottiCelini().filter((c) => !esistentiP.has(c.tipologia));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((c) => ({ brandId: brand.id, ...c, coefficienteRicarico: 1 })), skipDuplicates: true });
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_CELINI } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = TIPOLOGIE_CELINI.filter((t) => !esistentiM.has(t));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((t) => ({ brandId: brand.id, tipologia: t, famiglia: "INDOOR", gruppo: "SERRAMENTI", descrizioneTecnica: descrizioneCelino(t), immagineUrl: "/immagini/celini/celino.svg", modalitaCalcolo: "GRIGLIA" })),
      skipDuplicates: true,
    });
  }
  if (nuoviP.length || nuoviM.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length };
}

export async function assicuraCelini() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_CELINI) return null;
  try {
    const r = await caricaCelini();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_CELINI }, update: { valore: VERSIONE_CELINI } });
    return r;
  } catch (e) { console.error("assicuraCelini", e); return null; }
}
