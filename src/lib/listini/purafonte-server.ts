// Listino Purafonte (depuratori e microfiltrazione, 17 articoli da prisma/seed-data): si carica da solo se manca (Ugo 6/12/2026,
// «per Purafonte si devono aprire i listini di Purafonte, i purificatori d'acqua»). Solo voci mancanti: mai prezzi già presenti.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import prodottiData from "../../../prisma/seed-data/purafonte_prodotti.json";
import modelliData from "../../../prisma/seed-data/purafonte_modelli.json";

export const VERSIONE_PURAFONTE = "2026-12-06";
const CHIAVE = "purafonte_listino_versione";

type P = { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number; prezzoBase: number; descrizione: string };
type M = { tipologia: string; immagineUrl: string; descrizioneTecnica: string; famiglia: string; gruppo: string };

export async function caricaPurafonte() {
  const brand = await prisma.brand.findFirst({ where: { nome: { equals: "Purafonte", mode: "insensitive" } }, select: { id: true } });
  if (!brand) return null;
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id }, select: { tipologia: true, colore: true, altezzaMm: true, larghezzaMm: true } })).map((p) => `${p.tipologia}|${p.colore}|${p.altezzaMm}|${p.larghezzaMm}`));
  const nuoviP = (prodottiData as P[]).filter((p) => !esistentiP.has(`${p.tipologia}|${p.colore}|${p.altezzaMm}|${p.larghezzaMm}`));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = (modelliData as M[]).filter((m) => !esistentiM.has(m.tipologia));
  if (nuoviM.length) await prisma.modelloProdotto.createMany({ data: nuoviM.map((m) => ({ brandId: brand.id, ...m })), skipDuplicates: true });
  if (nuoviP.length || nuoviM.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length };
}

export async function assicuraPurafonte() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_PURAFONTE) return null;
  try {
    const r = await caricaPurafonte();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_PURAFONTE }, update: { valore: VERSIONE_PURAFONTE } });
    return r;
  } catch (e) { console.error("assicuraPurafonte", e); return null; }
}
