// Porte interne ECO (Ugo 17/12/2026): carica da solo varianti, modelli e optional la prima volta dopo una nuova versione (offerta, listino della pratica).
// Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati o i prezzi della maniglia messi a mano), mai cancellazioni.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { TIPOLOGIE_PORTE_ECO, descrizionePortaEco, fotoPortaEco, optionalPorteEco, prodottiPorteEco } from "./porte-eco";

export const VERSIONE_PORTE_ECO = "2026-12-17";
const CHIAVE = "porte_eco_versione";
const GRUPPO = "PORTE INTERNE";

export async function caricaPorteEco() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const chiaveP = (p: { tipologia: string; colore: string }) => `${p.tipologia}|${p.colore}`;
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_PORTE_ECO } }, select: { tipologia: true, colore: true } })).map(chiaveP));
  const nuoviP = prodottiPorteEco().filter((p) => !esistentiP.has(chiaveP(p)));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });

  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: TIPOLOGIE_PORTE_ECO } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = TIPOLOGIE_PORTE_ECO.filter((t) => !esistentiM.has(t));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((t) => ({ brandId: brand.id, tipologia: t, famiglia: "INDOOR", gruppo: GRUPPO, descrizioneTecnica: descrizionePortaEco(t), immagineUrl: fotoPortaEco(t), modalitaCalcolo: "GRIGLIA" })),
      skipDuplicates: true,
    });
  }

  const opt = optionalPorteEco();
  const esistentiO = new Set((await prisma.optional.findMany({ where: { brandId: brand.id, listino: { in: opt.map((o) => o.listino) } }, select: { categoria: true, nome: true, listino: true } })).map((o) => `${o.categoria}|${o.nome}|${o.listino}`));
  const nuoviO = opt.filter((o) => !esistentiO.has(`${o.categoria}|${o.nome}|${o.listino}`));
  if (nuoviO.length) await prisma.optional.createMany({ data: nuoviO.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: [GRUPPO] })) });

  if (nuoviP.length || nuoviM.length || nuoviO.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length, optional: nuoviO.length };
}

export async function assicuraPorteEco() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_PORTE_ECO) return null;
  try {
    const r = await caricaPorteEco();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_PORTE_ECO }, update: { valore: VERSIONE_PORTE_ECO } });
    return r;
  } catch (e) { console.error("assicuraPorteEco", e); return null; }
}
