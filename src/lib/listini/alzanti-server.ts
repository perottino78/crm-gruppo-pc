// Alzanti scorrevoli (Ugo 9/12/2026): crea da soli le 6 voci «in arrivo» la prima volta dopo una nuova versione (offerta, listino della pratica).
// Ogni voce ha un solo prodotto segnaposto (prezzo 0, senza misura) e un modello col disegno 3D. Solo voci mancanti, mai prezzi esistenti.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { GRUPPO_ALZANTI, TIPOLOGIE_ALZANTI, VERSIONE_ALZANTI, descrizioneAlzante } from "./alzanti";

const CHIAVE = "alzanti_versione";

export async function caricaAlzanti() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const tipologie = Object.keys(TIPOLOGIE_ALZANTI);
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = tipologie.filter((t) => !esistentiP.has(t));
  if (nuoviP.length) {
    await prisma.prodotto.createMany({
      data: nuoviP.map((tipologia) => ({ brandId: brand.id, tipologia, colore: "STANDARD", larghezzaMm: 0, altezzaMm: 0, prezzoBase: 0, coefficienteRicarico: 1 })),
      skipDuplicates: true,
    });
  }
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = tipologie.filter((t) => !esistentiM.has(t));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((t) => ({
        brandId: brand.id, tipologia: t, famiglia: "INDOOR", gruppo: GRUPPO_ALZANTI, descrizioneTecnica: descrizioneAlzante(t),
        immagineUrl: `/immagini/serramenti/${TIPOLOGIE_ALZANTI[t].foto}`, modalitaCalcolo: "GRIGLIA",
      })),
      skipDuplicates: true,
    });
  }
  if (nuoviP.length || nuoviM.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length };
}

export async function assicuraAlzanti() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_ALZANTI) return null;
  try {
    const r = await caricaAlzanti();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_ALZANTI }, update: { valore: VERSIONE_ALZANTI } });
    return r;
  } catch (e) { console.error("assicuraAlzanti", e); return null; }
}
